"""Render Mega List icons from one SVG glyph. Run: python3 assets/source/make-icons.py
Needs cairosvg + Pillow. Writes true PNGs (RGBA/RGB), not JPEG bytes."""
from pathlib import Path
import io
import cairosvg
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BG = "#07060F"
GOLD = "#E8C56A"
TEAL = "#7EC8E3"
PLUM = "#4B4366"

# Glyph drawn in a 1000x1000 box centred at 500,500.
GLYPH = f"""
  <rect x="330" y="150" width="440" height="520" rx="56" fill="{PLUM}"/>
  <rect x="280" y="210" width="440" height="520" rx="56" fill="{TEAL}"/>
  <rect x="230" y="280" width="440" height="560" rx="60" fill="{GOLD}"/>
  <g fill="none" stroke="{BG}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M318 470 L382 534 L500 400" stroke-width="56"/>
    <line x1="318" y1="650" x2="582" y2="650" stroke-width="44"/>
    <line x1="318" y1="748" x2="510" y2="748" stroke-width="44"/>
  </g>
"""

def svg(scale: float, bg: str | None, rounded: bool = False) -> str:
    off = 500 * (1 - scale)
    back = ""
    if bg:
        rx = ' rx="224"' if rounded else ""
        back = f'<rect width="1000" height="1000"{rx} fill="{bg}"/>'
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">'
        f"{back}<g transform=\"translate({off} {off}) scale({scale})\">{GLYPH}</g></svg>"
    )

def render(svg_text: str, size: int, out: Path, mode: str) -> None:
    png = cairosvg.svg2png(bytestring=svg_text.encode(), output_width=size, output_height=size)
    img = Image.open(io.BytesIO(png)).convert(mode)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, format="PNG", optimize=True)
    print(out.relative_to(ROOT) if out.is_relative_to(ROOT) else out, img.size, img.mode)

full = svg(0.86, BG)
(ROOT / "assets/source/mega-list-icon.svg").write_text(full)
(ROOT / "assets/source/mega-list-adaptive-foreground.svg").write_text(svg(0.68, None))

render(full, 1024, ROOT / "assets/images/icon.png", "RGB")
# Adaptive foreground: transparent, glyph inside the 66% safe zone. Background colour is in app.json.
render(svg(0.68, None), 1024, ROOT / "assets/images/adaptive-icon.png", "RGBA")
render(svg(0.86, BG), 196, ROOT / "assets/images/favicon.png", "RGB")
# Splash: glyph only on transparent; splash backgroundColor is #07060F.
render(svg(0.86, None), 1024, ROOT / "assets/images/splash-icon.png", "RGBA")
render(full, 512, ROOT / "website/icon.png", "RGB")

import sys
extra = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if extra:
    render(full, 1024, extra / "icon-1024.png", "RGB")
    render(svg(0.72, BG, rounded=True), 512, extra / "avatar-512.png", "RGBA")
    (extra / "mega-list-icon.svg").write_text(full)
