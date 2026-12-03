"""Smoke-test the rendered storefront and the Mini App checkout in Chrome."""
import os
import shutil
import subprocess
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


class Catalog(HTMLParser):
    def __init__(self):
        super().__init__()
        self.contacts = []
        self.finder = False

    def handle_starttag(self, tag, items):
        attrs = dict(items)
        if tag == "a" and "catalog-apply" in attrs.get("class", "").split():
            self.contacts.append(urlsplit(attrs["href"]))
        if attrs.get("id") == "finder-launch":
            self.finder = "hidden" not in attrs


class Checkout(HTMLParser):
    def __init__(self):
        super().__init__()
        self.promo = False
        self.handoff = ""

    def handle_starttag(self, tag, items):
        attrs = dict(items)
        if tag == "input" and attrs.get("name") == "promo" and attrs.get("type") == "text":
            self.promo = "disabled" not in attrs and "readonly" not in attrs
        if tag == "a" and "checkout-send" in attrs.get("class", "").split():
            self.handoff = attrs.get("href", "")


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
    if not catalog.finder or len(catalog.contacts) != 4 or not all(
        link.scheme == "https" and link.hostname == "t.me" and len(link.path) > 1 and link.query
        for link in catalog.contacts
    ):
        raise ValueError(f"Catalog actions or card finder did not render at {url}")
    print(f"Chrome rendered four card application links and the card finder at {url}")


def check_checkout(url):
    checkout = Checkout()
    checkout.feed(rendered_html(url, "--no-proxy-server", "--host-resolver-rules=MAP telegram.org ~NOTFOUND"))
    link = urlsplit(checkout.handoff)
    message = parse_qs(link.query).get("text", [""])[0]
    if not (checkout.promo and link.scheme == "https" and link.netloc == "t.me"
            and link.path == "/vladethlemon" and "Карта: Gold Card" in message
            and "Формат: Виртуальная" in message and "Сопровождение: Base" in message):
        raise ValueError(f"Mini App did not render the Gold order, promo input and Telegram handoff at {url}")
    print("Chrome verified the Gold Base checkout and promo input without contacting telegram.org.")


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else Path("index.html").resolve().as_uri())
    if len(sys.argv) == 1:
        check_checkout(Path("app.html").resolve().as_uri() + "#order/gold")
