"""Smoke-test the rendered storefront and the Mini App checkout in Chrome."""
import os
import shutil
import subprocess
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


class Catalog(HTMLParser):
    def __init__(self):
        super().__init__()
        self.contacts = []
        self.finder = False
        self.cards = set()

    def handle_starttag(self, tag, items):
        attrs = dict(items)
        if tag == "h3" and attrs.get("id", "").startswith("tile-"):
            self.cards.add(attrs["id"][5:])
        if tag == "a" and "catalog-apply" in attrs.get("class", "").split():
            self.contacts.append(urlsplit(attrs["href"]))
        if attrs.get("id") == "finder-launch":
            self.finder = "hidden" not in attrs


class CheckoutResult(HTMLParser):
    def __init__(self):
        super().__init__()
        self.outcome = ""

    def handle_starttag(self, tag, items):
        attrs = dict(items)
        if tag == "html":
            self.outcome = attrs.get("data-checkout-check", "")


def rendered_html(url, *flags):
    chrome = os.environ.get("CHROME_BIN") or shutil.which("google-chrome")
    if not chrome:
        raise RuntimeError("Set CHROME_BIN to the Chrome executable")
    with tempfile.TemporaryDirectory() as profile:
        result = subprocess.run([
            chrome, "--headless", "--disable-gpu", "--disable-background-networking",
            "--no-first-run", f"--user-data-dir={profile}", "--window-size=390,844",
            "--virtual-time-budget=3500", *flags, "--dump-dom", url,
        ], capture_output=True, timeout=60, check=True)
    return result.stdout.decode("utf-8")


def check(url):
    catalog = Catalog()
    catalog.feed(rendered_html(url))
    expected_routes = {f"packages/{card}" for card in ("onyx", "travel", "gold", "ocean", "uk", "ruby")}
    if not catalog.finder or catalog.cards != {"onyx", "orange", "gold", "ocean", "green", "ruby"} or len(catalog.contacts) != len(expected_routes) or {link.fragment for link in catalog.contacts} != expected_routes or not all(
        not link.netloc and not link.scheme and link.path == "app.html"
        for link in catalog.contacts
    ):
        raise ValueError(f"Catalog actions or card finder did not render at {url}")
    print(f"Chrome rendered six cards, six application links and the card finder at {url}")


def check_checkout(viewport):
    app = Path("app.html").resolve()
    probe = Path(__file__).with_name("checkout-smoke.js").resolve().as_uri()
    with tempfile.NamedTemporaryFile(dir=app.parent, suffix=".html", delete=False) as file:
        page = Path(file.name)
    try:
        template = app.read_text(encoding="utf-8")
        page.write_text(template.replace("</head>", f'<script defer src="{probe}"></script></head>'), encoding="utf-8")
        checkout = CheckoutResult()
        checkout.feed(rendered_html(page.as_uri(), f"--window-size={viewport}", "--no-proxy-server", "--host-resolver-rules=MAP telegram.org ~NOTFOUND"))
        if checkout.outcome != "passed":
            raise ValueError(f"Mini App checkout: {checkout.outcome or 'browser check did not run'}")
    finally:
        page.unlink()
    print(f"Chrome verified website checkout, discounted and invalid codes, guest receipt and Mini App retries at {viewport}.")


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else Path("index.html").resolve().as_uri())
    if len(sys.argv) == 1:
        for viewport in ("390,844", "1440,900"):
            check_checkout(viewport)
