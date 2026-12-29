"""Exercise the release allowlist and crawler-facing metadata offline."""
import contextlib
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

import build


class SEOChecks(unittest.TestCase):
    def setUp(self):
        self.enterContext(contextlib.chdir(self.enterContext(tempfile.TemporaryDirectory())))
        Path("journal").mkdir()
        Path("assets").mkdir()
        Path("assets/card.webp").write_bytes(b"card")
        Path("app-products.js").write_text("id: 'demo', name: 'Demo', face: 'assets/card.webp'")
        self.urls = ["https://evrocards.ru/" + path for path in ("", "info.html", "journal/demo.html")]
        for page, url in zip(("index.html", "info.html", "journal/demo.html"), self.urls):
            Path(page).write_text(f'<link rel="canonical" href="{url}"><a href="/#cards">Cards</a>')
        for page in ("app.html", "checkout.html"):
            Path(page).write_text('<meta name="robots" content="noindex, follow">')
        Path("robots.txt").write_text("User-agent: *\nSitemap: https://evrocards.ru/sitemap.xml\n")
        self.sitemap(self.urls)

    def sitemap(self, urls):
        entries = "".join(f"<url><loc>{url}</loc></url>" for url in urls)
        Path("sitemap.xml").write_text(
            f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{entries}</urlset>'
        )

    def package(self, omit=()):
        paths = {p.as_posix() for p in Path(".").rglob("*") if p.is_file()} - set(omit)
        with patch.object(build.subprocess, "check_output", return_value="\0".join(paths).encode()):
            build.build("release.tar.gz")
        with tarfile.open("release.tar.gz") as archive:
            return set(archive.getnames())

    def test_scoped_files_are_required(self):
        self.assertEqual(build.resolve("journal/demo.html", "/"), "index.html")
        Path("other.xml").write_text("unrelated")
        self.assertEqual(self.package() & {"other.xml", "robots.txt", "sitemap.xml"}, build.SEO_FILES)
        with self.assertRaisesRegex(ValueError, "untracked"):
            self.package(omit=build.SEO_FILES)
        for name in build.SEO_FILES:
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "untracked"):
                self.package(omit=[name])

    def test_unpublished_link_preview(self):
        page = Path("journal/demo.html")
        page.write_text(page.read_text() +
                        '<meta property="og:image" content="https://evrocards.ru/assets/preview.webp">')
        Path("assets/preview.webp").write_bytes(b"preview")
        with self.assertRaisesRegex(ValueError, "outside the release"):
            self.package(omit=["assets/preview.webp"])
        self.assertIn("assets/preview.webp", self.package())

    def test_journal_links_and_nested_previews(self):
        Path("assets/seo").mkdir()
        articles = ("virtual-cards", "travel", "open-card", "topup", "online-shopping", "hotel")
        for i, slug in enumerate(articles):
            page = f"journal/{slug}.html"
            image = f"assets/seo/{slug}.jpg"
            self.urls.append(build.BASE_URL + page)
            Path(image).write_bytes(b"preview")
            Path(page).write_text(
                f'<link rel="canonical" href="{build.BASE_URL}{page}">'
                f'<meta property="og:image" content="{build.BASE_URL}{image}">'
                f'<a href="{articles[i - 1]}.html">Related article</a>'
            )
        self.sitemap(self.urls)
        packaged = self.package()
        for slug in articles:
            self.assertIn(f"journal/{slug}.html", packaged)
            self.assertIn(f"assets/seo/{slug}.jpg", packaged)
        with self.assertRaisesRegex(ValueError, "outside the release"):
            self.package(omit=["assets/seo/open-card.jpg"])

    def test_incorrect_page_directives(self):
        for name, tag in (("app.html", ""), ("checkout.html", ""),
                          ("index.html", '<link rel="canonical" href="https://evrocards.ru/index.html">'),
                          ("info.html", '<link rel="canonical" href="https://evrocards.ru/info.html">' * 2),
                          ("journal/demo.html", '<meta name="robots" content="noindex">')):
            path = Path(name)
            original = path.read_text()
            path.write_text(tag)
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, name):
                self.package()
            path.write_text(original)

    def test_incorrect_sitemap_or_robots(self):
        for urls in (self.urls[:-1], self.urls + self.urls[:1], self.urls + [build.BASE_URL + "app.html"]):
            self.sitemap(urls)
            with self.subTest(urls=urls), self.assertRaisesRegex(ValueError, "sitemap.xml"):
                self.package()
        self.sitemap(self.urls)
        Path("robots.txt").write_text("User-agent: *")
        with self.assertRaisesRegex(ValueError, "robots.txt"):
            self.package()

    def test_robots_must_allow_crawling(self):
        for bot, path in (("*", "/"), ("YandexBot", "/journal/"), ("Googlebot", "/checkout.html")):
            Path("robots.txt").write_text(f"User-agent: {bot}\nDisallow: {path}\n"
                                          "Sitemap: https://evrocards.ru/sitemap.xml\n")
            with self.subTest(bot=bot), self.assertRaisesRegex(ValueError, "robots.txt blocks"):
                self.package()
