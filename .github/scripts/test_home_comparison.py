"""Check the homepage comparison against the catalog before deploying."""
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
import unittest

from render_cards import CATALOG, rub


class Comparison(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.in_section = False
        self.row = self.plan = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "section":
            self.in_section = attrs.get("id") == "comparison"
        elif tag == "tr" and self.in_section and "data-card" in attrs:
            self.row = {"card": attrs["data-card"], "links": [], "plan-base": "", "plan-plus": ""}
            self.rows.append(self.row)
        elif self.row and tag == "a":
            self.row["links"].append(attrs.get("href"))
        elif self.row and tag == "span" and attrs.get("class") in ("plan-base", "plan-plus"):
            self.plan = attrs["class"]

    def handle_data(self, data):
        if self.plan:
            self.row[self.plan] += data

    def handle_endtag(self, tag):
        if tag == "span":
            self.plan = None
        elif tag == "tr":
            self.row = None
        elif tag == "section":
            self.in_section = False


class HomeComparison(unittest.TestCase):
    def test_links_and_prices(self):
        root = Path(__file__).resolve().parents[2]
        catalog = json.loads(subprocess.check_output(["node", "-e", CATALOG], cwd=root))
        prices = {card["id"]: card["basePrice"] for card in catalog["cards"]}
        table = Comparison()
        table.feed((root / "index.html").read_text(encoding="utf-8"))
        self.assertCountEqual([row["card"] for row in table.rows], prices.keys())
        for row in table.rows:
            slug = row["card"]
            with self.subTest(card=slug):
                self.assertEqual(row["links"], [f"/cards/{slug}"])
                self.assertEqual(row["plan-base"].split(), rub(prices[slug]).split())
                self.assertEqual(row["plan-plus"].split(), rub(prices[slug] + catalog["pricing"]["plusFee"]).split())
