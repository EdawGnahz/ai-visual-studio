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
    scripts = ["layout", "inventory", "dispatch", "routes", "ledger", "dashboard", "viewer"]
    code = "\n".join((folder / f"{name}.js").read_text(encoding="utf8") for name in scripts)
    body = f"<script>/*{license_text}*/\n{engine}\n</script><script>\n{code}\n</script>"
    return (folder / "page.html").read_text(encoding="utf8").replace("<!--APP-->", body)
