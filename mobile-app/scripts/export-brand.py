# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow==12.3.0", "resvg-py==0.5.0"]
# ///
"""Regenerate Expo's PNG frames from the editable mark with uv run scripts/export-brand.py."""
from io import BytesIO
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image
from resvg_py import svg_to_bytes


IMAGES = Path(__file__).resolve().parents[1] / "assets" / "images"
ET.register_namespace("", "http://www.w3.org/2000/svg")


def export(name, *, background=None, marker="#FFF5DC", rim="#EFBE7B", adaptive=False, rounded=False, size=1024):
    svg = ET.parse(IMAGES / "benchmark-mark.svg").getroot()
    layers = {item.get("id"): item for item in svg.iter()}
    if background:
        layers["background"].set("fill", background)
        if rounded:
            layers["background"].set("rx", "28")
    else:
        svg.remove(layers["background"])

    layers["marker"].set("fill", marker)
    if rim:
        layers["rim"].set("fill", rim)
    else:
        layers["foreground"].remove(layers["rim"])

    if adaptive:
        # Keep all foreground ink within Android's central 66/108 diameter safe circle.
        layers["foreground"].set("transform", "translate(64 64) scale(0.74) translate(-64 -62)")
    png = svg_to_bytes(svg_string=ET.tostring(svg, encoding="unicode"), width=size, height=size)
    with Image.open(BytesIO(png)) as image:
        image.convert("RGB" if background and not rounded else "RGBA").save(IMAGES / name, optimize=True)


if __name__ == "__main__":
    export("icon.png", background="#234638")
    export("ios-icon-dark.png", background="#132B22", marker="#DCE6CF", rim="#DBA969")
    export("ios-icon-tinted.png", background="#232323", marker="#F5F5F5", rim=None)
    export("android-icon-foreground.png", adaptive=True)
    export("android-icon-monochrome.png", marker="#FFFFFF", rim=None, adaptive=True)
    export("splash-icon.png", background="#234638", rounded=True)
    export("splash-icon-dark.png", background="#355B48", marker="#FFF5DC", rounded=True)
    export("favicon.png", background="#234638", rim=None, size=64)
