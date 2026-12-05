"""Smoke-test the rendered storefront and both checkout experiences in Chrome."""
import os
import shutil
import subprocess
import sys
import tempfile
from contextlib import contextmanager
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs, urlsplit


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


def check(url, *, legacy_checkout=False):
    catalog = Catalog()
    catalog.feed(rendered_html(url))
    products = {"onyx", "travel", "gold", "ocean", "uk", "ruby"}
    expected_page = "app.html" if legacy_checkout else "checkout.html"
    if legacy_checkout:
        routes_ok = {link.fragment for link in catalog.contacts} == {f"packages/{card}" for card in products}
    else:
        routes_ok = {tuple(parse_qs(link.query).get("card", [])) for link in catalog.contacts} == {
            (card,) for card in products
        }
    valid_links = all(not link.netloc and not link.scheme and link.path == expected_page for link in catalog.contacts)
    if (not catalog.finder or catalog.cards != {"onyx", "orange", "gold", "ocean", "green", "ruby"}
            or len(catalog.contacts) != len(products) or not valid_links or not routes_ok):
        raise ValueError(f"Catalog actions or card finder did not render at {url}")
    print(f"Chrome rendered six cards, six application links and the card finder at {url}")


@contextmanager
def checkout_url(page, website):
    if not website:
        yield page.as_uri()
        return
    # Website checkout updates its query string in place; file: forbids that History API operation.
    class QuietHandler(SimpleHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

    with ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/{page.name}?card=gold&promo=CLIENT10"
        finally:
            server.shutdown()
            thread.join()


def check_checkout(viewport, *, website=False):
    app = Path("checkout.html" if website else "app.html").resolve()
    probe = Path(__file__).with_name("site-checkout-smoke.js" if website else "checkout-smoke.js").resolve()
    with tempfile.NamedTemporaryFile(dir=app.parent, suffix=".html", delete=False) as file:
        page = Path(file.name)
    try:
        template = app.read_text(encoding="utf-8")
        # Install the website fixture before the controller so no request can reach a live API.
        if website:
            template = template.replace("<head>", f"<head><script>{probe.read_text(encoding='utf-8')}</script>", 1)
        else:
            template = template.replace("</head>", f'<script defer src="{probe.as_uri()}"></script></head>', 1)
        page.write_text(template, encoding="utf-8")
        checkout = CheckoutResult()
        with checkout_url(page, website) as url:
            checkout.feed(rendered_html(url, f"--window-size={viewport}", "--no-proxy-server",
                                        "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"))
        if checkout.outcome != "passed":
            raise ValueError(f"{app.name} at {viewport}: {checkout.outcome or 'browser check did not run'}")
    finally:
        page.unlink()
    print(f"Chrome verified {app.name} checkout at {viewport}.")


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else Path("index.html").resolve().as_uri())
    if len(sys.argv) == 1:
        for viewport in ("390,844", "1440,900"):
            check_checkout(viewport)
        for viewport in ("390,844", "1440,900", "2560,1440"):
            check_checkout(viewport, website=True)
