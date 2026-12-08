# Renders the StellarTimeLock bright space art (Theme design, Dec 2026) to PNG.
# Run: python3 assets/source/render-stl-art.py   (needs cairosvg)
import os, cairosvg
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "..", "images", "stl")
os.makedirs(out, exist_ok=True)
for name, w, h in [("bg-home", 824, 1830), ("bg-detail", 824, 1830), ("stl-banner", 824, 160)]:
    cairosvg.svg2png(url=os.path.join(here, name + ".svg"), write_to=os.path.join(out, name + ".png"), output_width=w, output_height=h)
    print(name, os.path.getsize(os.path.join(out, name + ".png")))
