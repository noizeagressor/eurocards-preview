"""Validate and package the browser-facing files tracked by Git."""
import hashlib
import posixpath
import re
import subprocess
import sys
import tarfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
from urllib.robotparser import RobotFileParser

ROOT_PAGES = {"index.html", "info.html", "app.html", "checkout.html"}
CARD_PATHS = {f"{slug}.html": f"cards/{slug}" for slug in ("green", "ruby", "orange", "onyx", "ocean", "gold")}
CARD_ROUTES = {"/" + path: name for name, path in CARD_PATHS.items()}
NOINDEX = {"app.html", "checkout.html"}
SEO_FILES = {"robots.txt", "sitemap.xml"}
BASE_URL = "https://evrocards.ru/"
ASSET = re.compile(r"assets/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\.(?:webp|png|jpg|svg|woff2)")
LICENSE = re.compile(r"assets/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+-LICENSE\.txt")
ARTICLE = re.compile(r"journal/[a-z0-9-]+\.html")


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.canonicals = []
        self.noindex = set()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "link" and "canonical" in (attrs.get("rel") or "").lower().split():
            self.canonicals.append(attrs.get("href"))
        if tag == "meta" and attrs.get("property") == "og:image":
            image = attrs.get("content") or ""
            if not image.startswith(BASE_URL + "assets/"):
                raise ValueError(f"Expected a public EuroCards preview image: {image}")
            self.urls.append(urlsplit(image).path)
        if tag == "meta" and re.search(r"\b(noindex|none)\b", attrs.get("content") or "", re.I):
            name = (attrs.get("name") or "").lower()
            if name in {"robots", "googlebot", "yandex"}:
                self.noindex.add(name)
        for key in ("href", "src", "action"):
            if attrs.get(key):
                self.urls.append(attrs[key])
        self.urls.extend(part.strip().split()[0] for part in attrs.get("srcset", "").split(",") if part.strip())


def resolve(source, reference):
    url = urlsplit(reference)
    if not url.path or ((url.scheme or url.netloc) and not reference.startswith(BASE_URL)):
        return None
    if url.path == "/":
        return "index.html"
    if url.path in CARD_ROUTES:
        return CARD_ROUTES[url.path]
    if source in CARD_PATHS and not url.path.startswith("/"):
        raise ValueError(f"{source} requires root-relative links and resources: {reference}")
    path = unquote(url.path)
    target = posixpath.normpath(posixpath.join(posixpath.dirname(source), path)).lstrip("/")
    if target in CARD_PATHS:
        raise ValueError(f"{source} must link to /{CARD_PATHS[target]} instead of {reference}")
    return target


def check_seo(pages):
    expected = set()
    for name, page in pages.items():
        if name in NOINDEX:
            if "robots" not in page.noindex:
                raise ValueError(f"{name} requires robots noindex")
            continue
        url = BASE_URL if name == "index.html" else BASE_URL + CARD_PATHS.get(name, name)
        if page.noindex or page.canonicals != [url]:
            raise ValueError(f"{name} must be indexable with a single canonical pointing to {url}")
        expected.add(url)

    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    root = ET.parse("sitemap.xml").getroot()
    if root.tag != ns + "urlset" or any(
        entry.tag != ns + "url" or len(entry.findall(ns + "loc")) != 1 for entry in root
    ):
        raise ValueError("Invalid sitemap.xml structure or namespace")
    locations = [entry.findtext(ns + "loc") for entry in root]
    if len(locations) != len(expected) or set(locations) != expected:
        raise ValueError("sitemap.xml must list every public canonical URL exactly once")
    lines = Path("robots.txt").read_text(encoding="utf-8").splitlines()
    if f"Sitemap: {BASE_URL}sitemap.xml" not in lines:
        raise ValueError("robots.txt must reference the public sitemap.xml")
    rules = RobotFileParser()
    rules.parse(lines)
    # Crawlers also need to read the noindex tags on the two service pages.
    for bot in ("Googlebot", "YandexBot"):
        for url in expected | {BASE_URL + name for name in NOINDEX | {"sitemap.xml"}}:
            if not rules.can_fetch(bot, url):
                raise ValueError(f"robots.txt blocks {bot} from {url}")


def build(destination):
    tracked = set(subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0"))
    pages = ROOT_PAGES | {name for name in tracked if ARTICLE.fullmatch(name)}
    # Older revisions predate card pages. New ones must include the complete set.
    if tracked.intersection(CARD_PATHS):
        missing = CARD_PATHS.keys() - tracked
        if missing:
            raise ValueError(f"Missing card pages: {sorted(missing)}")
        pages.update(CARD_PATHS)
    files = pages | {name for name in tracked if ASSET.fullmatch(name) or LICENSE.fullmatch(name)}
    files.update(SEO_FILES)
    parsed = {}
    references = []
    for name in sorted(pages):
        parser = Links()
        parser.feed(Path(name).read_text(encoding="utf-8"))
        parsed[name] = parser
        for url in parser.urls:
            target = resolve(name, url)
            if target is None:
                continue
            references.append((name, url, target))
            if re.fullmatch(r"[a-z0-9-]+\.(?:css|js)", target):
                files.add(target)

    for name in sorted(files):
        path = Path(name)
        if name not in tracked or not path.is_file() or any(p.is_symlink() for p in (path, *path.parents)):
            raise ValueError(f"Missing, untracked or symbolic public file: {name}")
        if name.endswith(".js"):
            subprocess.run(["node", "--check", name], check=True)
        if name.endswith(".css"):
            for url in re.findall(r"""url\(\s*['"]?([^'")\s]+)""", path.read_text(encoding="utf-8")):
                if target := resolve(name, url):
                    references.append((name, url, target))

    check_seo(parsed)

    for name, url, target in references:
        if target not in files:
            raise ValueError(f"{name} references a file outside the release: {url}")
        versions = parse_qs(urlsplit(url).query).get("v", [])
        if versions and hashlib.sha256(Path(target).read_bytes()).hexdigest()[:10] != versions[0]:
            raise ValueError(f"Stale asset version in {name}: {url}")

    catalog = Path("app-products.js").read_text(encoding="utf-8")
    products = re.findall(r"id: '([a-z0-9-]+)', name:", catalog)
    if not products:
        raise ValueError("Product catalog is empty")
    for product in products:
        custom_face = re.search(rf"id: '{product}', name:[^}}]*?face: '([^']+)'", catalog)
        photos = [custom_face.group(1)] if custom_face else [f"assets/card-{product}.webp", f"assets/catalog-{product}-face.webp"]
        for name in photos:
            if name not in files:
                raise ValueError(f"Missing catalog photo: {name}")

    with tarfile.open(destination, "w:gz") as archive:
        for name in sorted(files):
            archive.add(name, arcname=name, recursive=False)
    print(f"Packaged {len(files)} public files, {len(pages)} HTML pages, {len(products)} products.")


if __name__ == "__main__":
    build(sys.argv[1])
