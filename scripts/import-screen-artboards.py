"""Import the trusted Handoff 2 canvas: python3 scripts/import-screen-artboards.py <screen-mocks-source>."""
import json
import re
import sys
from pathlib import Path

source = Path(sys.argv[1])
output = Path(__file__).resolve().parents[1] / "public/screens"
(output / "boards").mkdir(parents=True, exist_ok=True)
canvas = json.loads((source / "canvas.json").read_text())
boards = []


def literal(text):
    return "`" + text.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${") + "`"


if "artboards" in canvas:
    entries = [(meta["file"], meta) for meta in canvas["artboards"]]
else:
    entries = [(filename, canvas["boards"][filename]) for filename in canvas["order"]]

for filename, meta in entries:
    slug = filename.removesuffix(".dc.html")
    doc = (source / filename).read_text()
    board = dict(id=slug, title=meta["title"], width=meta["w"], height=meta["h"])
    boards.append(board)
    imported = re.search(r'<dc-import name="(\w+)" layout="(\w+)"', doc)
    if imported:
        board["module"], board["layout"] = imported.groups()
        continue

    markup = re.search(r"</helmet>(.*?)</x-dc>", doc, re.S)[1].strip()
    markup = re.sub(r'href="(\w+)\.dc\.html"', r'href="?screen=\1"', markup)
    if slug == "Main":
        markup = markup.replace(" · by Nimbus", "")
    # Store handlers as ordinary attributes; the renderer only binds named functions.
    markup = markup.replace('onClick="{{', 'data-action="{{')
    style = re.search(r"<style>(.*?)</style>", doc, re.S)[1].replace("body{margin:0}", "").strip()
    logic = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', doc, re.S)[1].strip()
    logic = logic.replace("class Component extends DCLogic", "export default class extends Sample")
    (output / "boards" / (slug + ".js")).write_text(
        "import { Sample } from '../sample.js';\n\n"
        + "export const css = " + literal(style) + ";\n\n"
        + "export const markup = " + literal(markup) + ";\n\n"
        + logic + "\n"
    )

expected = {row["id"] for row in boards}
assert len(expected) == len(list(source.glob("*.dc.html")))
assert all(row.get("module", row["id"]) in expected for row in boards)
(output / "registry.js").write_text("export const screens = " + json.dumps(boards, indent=2, ensure_ascii=False) + ";\n")
