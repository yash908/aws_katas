#!/usr/bin/env python3
"""Static checks for the AWS Field Guide.

No dependencies, no network. Verifies the four things that break silently in a
hand-maintained static site:

  1. every relative href/src resolves to a file that exists
  2. every #anchor points at an id that exists in the target page
  3. no duplicate element ids on a page
  4. every .quiz[data-answer] index is inside the range of its buttons
  5. every page is listed in assets/nav.js PAGES, and every PAGES entry exists
  6. the generated corpus (search-data.js) and manifest (index.json) match the pages

Usage: python3 tools/check.py [--quiet]
Exit code 0 = clean, 1 = problems found.
"""

import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

HREF = re.compile(r'(?:href|src)="([^"]+)"')
ID = re.compile(r'\bid="([^"]+)"')
QUIZ = re.compile(r'<div class="card quiz" data-answer="(\d+)"(.*?)</div>', re.S)
BUTTON = re.compile(r"<button\b", re.I)
HEADING = re.compile(r"<h([1-4])([^>]*)>(.*?)</h\1>", re.S)


SKIP_DIRS = {".git", ".github", "tools", "_site", "node_modules"}


def pages():
    """Every page as a repository-relative POSIX path."""
    found = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS and not d.startswith("."))
        for name in sorted(filenames):
            if name.endswith(".html"):
                found.append(
                    os.path.relpath(os.path.join(dirpath, name), ROOT).replace(os.sep, "/")
                )
    return sorted(found)


def resolve(page, target):
    """Repo-relative path for a link, resolved against the page's own directory."""
    return os.path.normpath(os.path.join(os.path.dirname(page), target)).replace(os.sep, "/")


def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as fh:
        return fh.read()


def nav_pages():
    """Every page the nav links to: the primary row (PAGES) and the Reference menu (MORE)."""
    src = read("assets/nav.js")
    found = []
    for var in ("PAGES", "MORE"):
        block = re.search(r"var %s = \[(.*?)\];" % var, src, re.S)
        if block:
            found += re.findall(r'href:\s*"([^"]+)"', block.group(1))
    return found


def generated_problems(ids_by_page, heads_by_page):
    """The two generated files must agree with the pages, or search and deep links rot."""
    problems = []

    corpus_path = os.path.join(ROOT, "assets", "search-data.js")
    if not os.path.exists(corpus_path):
        return ["assets/search-data.js missing — run tools/build_search_index.py"]
    raw = open(corpus_path, encoding="utf-8").read()
    start, end = raw.find("["), raw.rfind("]")
    try:
        records = json.loads(raw[start:end + 1])
    except Exception as exc:  # noqa: BLE001 - report, never raise
        return [f"assets/search-data.js is not parseable: {exc}"]

    seen = set()
    for rec in records:
        page, hid = rec.get("p"), rec.get("id")
        if page not in ids_by_page:
            problems.append(f"search-data.js: unknown page {page}")
        elif hid not in ids_by_page[page]:
            problems.append(f"search-data.js: {page}#{hid} no longer exists — rebuild the corpus")
        else:
            seen.add((page, hid))
    for page, heads in heads_by_page.items():
        for hid in heads:
            if (page, hid) not in seen:
                problems.append(f"search-data.js: missing section {page}#{hid} — rebuild the corpus")

    man_path = os.path.join(ROOT, "index.json")
    if not os.path.exists(man_path):
        return problems + ["index.json missing — run tools/build_search_index.py"]
    try:
        data = json.load(open(man_path, encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        return problems + [f"index.json is not parseable: {exc}"]

    listed = {p.get("file") for p in data.get("pages", [])}
    for page in ids_by_page:
        if page not in listed:
            problems.append(f"index.json: missing page {page}")
    for entry in data.get("pages", []):
        page = entry.get("file")
        if page not in ids_by_page:
            problems.append(f"index.json: lists {page} which does not exist")
            continue
        for head in entry.get("headings", []):
            if head.get("id") not in ids_by_page[page]:
                problems.append(f"index.json: {page}#{head.get('id')} does not exist")
    return problems


def main(quiet=False):
    problems = []
    all_pages = pages()
    if not all_pages:
        print("no html files found")
        return 1

    ids_by_page = {}
    heads_by_page = {}
    for page in all_pages:
        html = read(page)
        found = ID.findall(html)
        dupes = {i for i in found if found.count(i) > 1}
        if dupes:
            problems.append(f"{page}: duplicate id(s) {sorted(dupes)}")
        ids_by_page[page] = set(found)
        heads_by_page[page] = set(re.findall(r'<h[1-4][^>]*\bid="([^"]+)"', html))

    for page in all_pages:
        html = read(page)
        for ref in HREF.findall(html):
            if ref.startswith(("http://", "https://", "mailto:", "data:", "javascript:")):
                continue
            target, _, anchor = ref.partition("#")
            target = target.split("?")[0]
            if not target:            # same-page anchor
                if anchor and anchor not in ids_by_page[page]:
                    problems.append(f"{page}: anchor #{anchor} has no target on this page")
                continue
            resolved = resolve(page, target)
            if not os.path.exists(os.path.join(ROOT, resolved)):
                problems.append(f"{page}: broken reference {ref}")
                continue
            if anchor and resolved.endswith(".html"):
                if anchor not in ids_by_page.get(resolved, set()):
                    problems.append(f"{page}: {ref} points at a missing id")

        # quiz answer range
        for m in QUIZ.finditer(html):
            idx, body = int(m.group(1)), m.group(2)
            n = len(BUTTON.findall(body))
            if n and idx >= n:
                problems.append(
                    f"{page}: data-answer={idx} but only {n} buttons in quiz '{body[:40]}...'"
                )
            if not n:
                problems.append(f"{page}: quiz card with no buttons")

        # headings must carry an id (deep links depend on it)
        for m in HEADING.finditer(html):
            if 'id="' not in m.group(2):
                text = re.sub(r"<[^>]+>", "", m.group(3)).strip()[:50]
                problems.append(f"{page}: <h{m.group(1)}> without id: {text}")

    problems += generated_problems(ids_by_page, heads_by_page)

    nav = nav_pages()
    if not nav:
        problems.append("assets/nav.js: could not parse PAGES/MORE")
    else:
        for n in nav:
            if n not in all_pages:
                problems.append(f"assets/nav.js: nav lists {n} which does not exist")
        for p in all_pages:
            if p not in nav:
                problems.append(f"{p}: exists but is not linked from assets/nav.js (unreachable)")

    if problems:
        for p in problems:
            print("FAIL", p)
        print(f"\n{len(problems)} problem(s)")
        return 1

    if not quiet:
        print(f"ok — {len(all_pages)} pages, {sum(len(v) for v in ids_by_page.values())} ids,"
              f" {len(nav)} nav entries")
    return 0


if __name__ == "__main__":
    sys.exit(main(quiet="--quiet" in sys.argv))
