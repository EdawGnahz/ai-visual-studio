"""Assemble one offline-capable warehouse page from maintained sources."""
from functools import lru_cache
from pathlib import Path

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"


LAB_TOOLS = ("model", "geometry")
LAB_INTERIOR = ("scene", "machines", "products", "inspection")


def _scripts(folder: str, names) -> str:
    return "\n".join((FRONTEND / folder / f"{name}.js").read_text("utf8") for name in names)


@lru_cache(maxsize=1)
def warehouse_html() -> str:
    folder = FRONTEND / "warehouse"
    vendor = FRONTEND / "vendor/three"
    license_text = (vendor / "LICENSE").read_text(encoding="utf8")
    engine = (vendor / "three.min.js").read_text(encoding="utf8")
    ola = FRONTEND / "vendor/ola"
    engine += "\n;/*" + (ola / "LICENSE").read_text("utf8") + "*/\n" + (ola / "ola.min.js").read_text("utf8")
    gif = FRONTEND / "vendor/gifenc"
    library = (gif / "gifenc.esm.js").read_text("utf8")
    engine += "\n;/*" + (gif / "LICENSE").read_text("utf8") + "*/\n"
    engine += "(function(){" + library[:library.rindex("export{")] + "window.GIF={GIFEncoder:ct,applyPalette:nt,quantize:H};})();"
    for name, script, license_name in [
        ("hyperframes", "frame.js", "LICENSE"),
        ("anime", "anime.umd.min.js", "LICENSE.md"),
    ]:
        source = FRONTEND / "vendor" / name
        notice = (source / license_name).read_text("utf8").replace("*/", "* /")
        engine += "\n;/*" + notice + "*/\n" + (source / script).read_text("utf8")
    scripts = ["layout", "fulfillment", "sorter", "yard", "fleet-art", "shipping", "outbound", "inventory", "dispatch", "routes", "ledger", "dashboard", "story", "activity", "shipping-panel", "mezzanine", "outbound-panel", "east", "tower", "sku", "sources", "automation", "network", "asrs", "fashion", "campus", "sku-panel", "robot-floor", "source-panel", "network-panel", "control", "dispatch-board", "video", "film", "room", "verse-layout", "omni-flow", "omni-racks", "omni-scene", "omni-view", "verse-automation", "verse-apparel", "verse-picking", "verse-footwear", "verse-plans", "verse-model", "verse", "viewer"]
    code = _scripts("warehouse", scripts)
    # The lab runs in its own scope. Its detailed equipment is built on first entry.
    code = code.replace("/*LAB_TOOLS*/", _scripts("lab", LAB_TOOLS))
    code = code.replace("/*LAB_INTERIOR*/", _scripts("lab", LAB_INTERIOR))
    body = f"<script>/*{license_text}*/\n{engine}\n</script><script>\n{code}\n</script>"
    page = (folder / "page.html").read_text("utf8")
    page = page.replace("/*SKU_CSS*/", (folder / "sku-panel.css").read_text("utf8"))
    page = page.replace("<!--SKU_PANEL-->", (folder / "sku-panel.html").read_text("utf8"))
    page = page.replace("/*SOURCE_CSS*/", (folder / "source-panel.css").read_text("utf8"))
    page = page.replace("<!--SOURCE_PANEL-->", (folder / "source-panel.html").read_text("utf8"))
    page = page.replace("/*VERSE_CSS*/", (folder / "verse.css").read_text("utf8") + "\n" + (folder / "omni.css").read_text("utf8"))
    page = page.replace("<!--VERSE_UI-->", (folder / "verse.html").read_text("utf8"))
    return page.replace("<!--APP-->", body)

@lru_cache(maxsize=1)
def lab_html() -> str:
    folder = FRONTEND / "lab"
    vendor = FRONTEND / "vendor/three"
    license_text = (vendor / "LICENSE").read_text("utf8")
    engine = (vendor / "three.min.js").read_text("utf8")
    code = _scripts("lab", ("setup", *LAB_TOOLS, *LAB_INTERIOR, "viewer"))
    page = (folder / "page.html").read_text("utf8")
    return page.replace("<!--APP-->", f"<script>/*{license_text}*/\n{engine}</script><script>\n{code}\n</script>")
