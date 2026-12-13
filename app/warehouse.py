"""Assemble one offline-capable warehouse page from maintained sources."""
from functools import lru_cache
from pathlib import Path

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"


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
    scripts = ["layout", "fulfillment", "sorter", "yard", "fleet-art", "shipping", "outbound", "inventory", "dispatch", "routes", "ledger", "dashboard", "story", "activity", "shipping-panel", "mezzanine", "outbound-panel", "east", "tower", "automation", "network", "asrs", "fashion", "campus", "robot-floor", "network-panel", "control", "dispatch-board", "video", "film", "viewer"]
    code = "\n".join((folder / f"{name}.js").read_text(encoding="utf8") for name in scripts)
    body = f"<script>/*{license_text}*/\n{engine}\n</script><script>\n{code}\n</script>"
    return (folder / "page.html").read_text(encoding="utf8").replace("<!--APP-->", body)

@lru_cache(maxsize=1)
def lab_html() -> str:
    folder = FRONTEND / "lab"
    vendor = FRONTEND / "vendor/three"
    license_text = (vendor / "LICENSE").read_text("utf8")
    engine = (vendor / "three.min.js").read_text("utf8")
    scripts = ["model", "scene", "machines", "viewer"]
    code = "\n".join((folder / f"{n}.js").read_text("utf8") for n in scripts)
    page = (folder / "page.html").read_text("utf8")
    return page.replace("<!--APP-->", f"<script>/*{license_text}*/\n{engine}</script><script>\n{code}\n</script>")
