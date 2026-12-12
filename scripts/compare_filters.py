"""Scores our filters against CamScanner's and draws side-by-side sheets."""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

FILTERS = ["original", "enhance", "magic", "noshadow", "bw", "eco", "gray"]


def measure(image):
    rgb = np.asarray(image, dtype=np.float32)
    luma = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    return {
        "bright": luma.mean(),
        "contrast": luma.std(),
        "paper": np.percentile(luma, 90),
        "ink": np.percentile(luma, 3),
        "colour": (rgb.max(axis=2) - rgb.min(axis=2)).mean(),
        "sharp": np.abs(np.diff(luma, axis=1)).mean(),
    }


for page in sorted(p for p in Path(sys.argv[1]).iterdir() if p.is_dir()):
    rows = []
    print(f"\n{page.name}  (ours minus CamScanner)")
    for name in FILTERS:
        reference, ours = page / f"{name}.jpg", page / f"ours_{name}.jpg"
        if not reference.exists() or not ours.exists():
            continue
        theirs = Image.open(reference).convert("RGB")
        theirs.thumbnail((900, 900))
        mine = Image.open(ours).convert("RGB").resize(theirs.size)
        a, b = measure(theirs), measure(mine)
        deltas = "  ".join(f"{key} {b[key] - a[key]:+6.1f}" for key in a)
        error = np.abs(np.asarray(theirs, np.float32) - np.asarray(mine, np.float32)).mean()
        print(f"  {name:9} error {error:5.1f}  {deltas}")

        row = Image.new("RGB", (theirs.width * 2 + 10, theirs.height + 24), "#202020")
        draw = ImageDraw.Draw(row)
        draw.text((6, 6), f"{name}: CamScanner", fill="white")
        draw.text((theirs.width + 16, 6), f"{name}: Nyx", fill="white")
        row.paste(theirs, (0, 24))
        row.paste(mine, (theirs.width + 10, 24))
        rows.append(row)
    if not rows:
        continue
    sheet = Image.new("RGB", (max(r.width for r in rows), sum(r.height for r in rows)), "black")
    top = 0
    for row in rows:
        sheet.paste(row, (0, top))
        top += row.height
    sheet.save(page / "sheet.jpg", quality=90)
    print(f"  sheet: {page / 'sheet.jpg'}")
