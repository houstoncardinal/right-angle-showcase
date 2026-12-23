#!/usr/bin/env python3
"""Make the phone- and tablet-sized WebP copies of every site photo.

    python3 scripts/responsive-images.py

For each JPEG under public/images (outside public/images/r) this writes
public/images/r/<folder>/<name>-<width>.webp at the widths in WIDTHS, skipping
any copy that is already newer than its source. Pages list these copies in
`srcset` (see `srcSetFor` in src/data/image-catalog.ts) so a phone downloads a
~60 KB WebP instead of the full 1600px JPEG. Run it after adding or replacing a
photo; it also rewrites src/data/responsive-images.json (photo -> widths), and
the image-catalog test fails if a photo or a copy is missing from it.

Needs Pillow (pip install pillow).
"""

import json
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent / "public" / "images"
OUT = ROOT / "r"
MANIFEST = ROOT.parent.parent / "src" / "data" / "responsive-images.json"
WIDTHS = (480, 800, 1200, 1600)
QUALITY = 74


def main() -> None:
    made = 0
    manifest: dict[str, list[int]] = {}
    for source in sorted(ROOT.rglob("*.jpg")):
        if OUT in source.parents:
            continue
        relative = source.relative_to(ROOT).with_suffix("")
        with Image.open(source) as image:
            image = ImageOps.exif_transpose(image).convert("RGB")
            manifest["/images/" + source.relative_to(ROOT).as_posix()] = [
                *(width for width in WIDTHS if width < image.width),
                image.width,
            ]
            for width in WIDTHS:
                if width >= image.width:
                    continue
                target = OUT / f"{relative}-{width}.webp"
                if target.exists() and target.stat().st_mtime >= source.stat().st_mtime:
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                height = round(image.height * width / image.width)
                image.resize((width, height), Image.LANCZOS).save(
                    target, "WEBP", quality=QUALITY, method=6
                )
                made += 1
    # One line per photo, the way Prettier formats it.
    lines = [f"  {json.dumps(key)}: {json.dumps(manifest[key])}" for key in sorted(manifest)]
    MANIFEST.write_text("{\n" + ",\n".join(lines) + "\n}\n")
    print(f"{made} WebP copies written to {OUT}; {len(manifest)} photos in {MANIFEST.name}")


if __name__ == "__main__":
    main()
