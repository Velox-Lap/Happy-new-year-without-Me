"""Static contract checks for the dedicated Python Lab page."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[3]


class PythonLabMarkup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.stylesheets = []
        self.module_scripts = []
        self.api_bases = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if "id" in attributes:
            self.ids.append(attributes["id"])
        if tag == "link" and attributes.get("rel") == "stylesheet":
            self.stylesheets.append(attributes.get("href", ""))
        if tag == "script" and attributes.get("type") == "module":
            self.module_scripts.append(attributes.get("src", ""))
        if "data-api-base" in attributes:
            self.api_bases.append(attributes["data-api-base"])


def _page_contract():
    parser = PythonLabMarkup()
    parser.feed((ROOT / "python-lab.html").read_text(encoding="utf-8"))
    return parser


def test_python_lab_html_has_unique_ids_and_resolvable_js_selectors():
    parser = _page_contract()
    duplicates = [
        element_id
        for element_id, count in Counter(parser.ids).items()
        if count > 1
    ]
    assert not duplicates, f"Duplicate HTML IDs: {duplicates}"

    javascript = (ROOT / "python-lab.js").read_text(encoding="utf-8")
    selectors = set(re.findall(
        r"""document\.querySelector\(\s*["']#([A-Za-z][\w-]*)["']\s*\)""",
        javascript,
    ))
    missing = sorted(selectors - set(parser.ids))
    assert selectors, "Expected ID-based DOM selectors in python-lab.js"
    assert not missing, f"JavaScript selectors missing from HTML: {missing}"


def test_python_lab_page_loads_its_assets_and_uses_https_backend():
    parser = _page_contract()
    assert "./python-lab.css" in parser.stylesheets
    assert "./python-lab.js" in parser.module_scripts
    assert (ROOT / "python-lab.css").is_file()
    assert (ROOT / "python-lab.js").is_file()
    assert len(parser.api_bases) == 1

    backend = urlparse(parser.api_bases[0])
    assert backend.scheme == "https"
    assert backend.netloc
