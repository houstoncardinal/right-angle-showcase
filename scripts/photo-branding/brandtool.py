#!/usr/bin/env python3
"""Print the website's RAS logo onto a vest or shirt in a photo, photographically.

    python3 brandtool.py grid  <photo> <x0> <y0> <x1> <y1> <out.png>
        Crop with a labelled pixel grid, for picking corner points.

    python3 brandtool.py apply <spec.json>
        Apply every placement in the spec and write the output, plus a
        before/after close-up of each placement next to the output.

Spec:
  {"src": "/abs/photo.jpg", "out": "/abs/out.jpg",
   "cast": [1.05, 1.0, 0.93],             # optional; default measured from the photo's whites
   "placements": [{
      "quad": [[x,y],[x,y],[x,y],[x,y]],   # print area corners TL, TR, BR, BL (photo px)
      "art": "back" | "chest",               # where it sits; both print the complete logo
      "fabric": "hivis" | "navy" | "shirt" | "any",
      "logo": "color" | "white",             # optional; navy garments get the white logo
      "ink_gain": 1.0,                       # optional; >1 lightens, <1 darkens the inks
      "opacity": 0.96, "wrap": 0.3,          # wrap: 0 flat .. 0.7 strongly curved back
      "soft": 0.9                            # px of blur to match the photo's focus
   }]}

The artwork is exactly the website logo in its own colours (ras-logo.png /
ras-logo-white.png); nothing is redrawn, recoloured or added to it.

How it looks real: the ink takes the brightness of the fabric under it, pixel
by pixel (shade = fabric luminance / lit-fabric luminance), so folds, mesh
texture, shadows, highlights and sensor grain carry through the print. Ink is
only laid where the pixel is vest fabric, so arms, straps, harnesses and
reflective tape stay on top of the print instead of under it.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
# The website's own logo files, rendered at 2400px with transparent backgrounds:
#   ras-logo.png       <- public/brand/ras-logo.svg        (navy #334a76, wordmark #1b2540, puddle #b9c0d8)
#   ras-logo-white.png <- public/brand/ras-logo-white.svg  (white, puddle #b9c0d8) for dark garments
# Re-render them if the SVGs ever change (see README.md next to this file).
LOGOS = {"color": HERE / "ras-logo.png", "white": HERE / "ras-logo-white.png"}
LOGO_FOR_FABRIC = {"hivis": "color", "shirt": "color", "any": "color", "navy": "white"}


def art_rgba(variant: str) -> Image.Image:
    """The complete website logo (mark, puddle and RIGHT ANGLE SOLUTIONS), nothing added."""
    logo = Image.open(LOGOS[variant]).convert("RGBA")
    return logo.crop(logo.getchannel("A").getbbox())


def cylinder(mask: Image.Image, wrap: float) -> Image.Image:
    """Compress the art toward its left/right edges, like print on a rounded back."""
    if wrap <= 0:
        return mask
    a = np.asarray(mask, dtype=np.float32)
    h, w = a.shape[:2]
    theta = wrap * np.pi / 2
    u_out = np.linspace(-1, 1, w)
    # Output column u_out shows source column u_src where sin(u_src*theta)/sin(theta) = u_out.
    u_src = np.arcsin(np.clip(u_out * np.sin(theta), -1, 1)) / theta
    cols = (u_src + 1) / 2 * (w - 1)
    lo = np.floor(cols).astype(int)
    hi = np.minimum(lo + 1, w - 1)
    t = cols - lo
    if a.ndim == 3:
        t = t[:, None]
    out = a[:, lo] * (1 - t) + a[:, hi] * t
    out = np.ascontiguousarray(np.clip(out + 0.5, 0, 255).astype(np.uint8))
    return Image.frombytes(mask.mode, (w, h), out.tobytes())


def perspective_coeffs(dst_quad, src_size):
    """Coefficients mapping output (photo) px -> art px, for Image.transform."""
    w, h = src_size
    src = [(0, 0), (w, 0), (w, h), (0, h)]
    rows, rhs = [], []
    for (x, y), (u, v) in zip(dst_quad, src):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); rhs.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y]); rhs.append(v)
    return np.linalg.solve(np.array(rows, float), np.array(rhs, float)).tolist()


def fit_quad_to_art(quad, art_size):
    """Shrink the quad so the art keeps its aspect ratio, centred in the box."""
    q = np.array(quad, float)
    top_w = np.linalg.norm(q[1] - q[0]); bot_w = np.linalg.norm(q[2] - q[3])
    left_h = np.linalg.norm(q[3] - q[0]); right_h = np.linalg.norm(q[2] - q[1])
    box_w, box_h = (top_w + bot_w) / 2, (left_h + right_h) / 2
    aw, ah = art_size
    if box_w / box_h > aw / ah:  # box too wide: inset left/right
        k = (box_w - box_h * aw / ah) / box_w / 2
        def lerp(a, b, t): return a + (b - a) * t
        return [lerp(q[0], q[1], k), lerp(q[1], q[0], k), lerp(q[2], q[3], k), lerp(q[3], q[2], k)]
    k = (box_h - box_w * ah / aw) / box_h / 2
    def lerp(a, b, t): return a + (b - a) * t
    return [lerp(q[0], q[3], k), lerp(q[1], q[2], k), lerp(q[2], q[1], k), lerp(q[3], q[0], k)]


def fabric_mask(rgb: np.ndarray, fabric: str) -> np.ndarray:
    """1 where the pixel is vest/shirt fabric, 0 elsewhere (float)."""
    if fabric == "any":
        return np.ones(rgb.shape[:2], np.float32)
    hsv = np.asarray(Image.fromarray(rgb).convert("HSV"), np.float32) / 255
    hdeg, s, v = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
    if fabric == "hivis":  # fluorescent yellow-green, incl. warm golden-hour casts
        m = (hdeg > 38) & (hdeg < 105) & (s > 0.28) & (v > 0.22)
    elif fabric == "navy":
        m = (v < 0.45) & (((hdeg > 190) & (hdeg < 260)) | (s < 0.35))
    else:  # "shirt": light-blue work shirt
        m = (hdeg > 180) & (hdeg < 235) & (s > 0.08) & (s < 0.55) & (v > 0.35)
    mk = Image.fromarray((m * 255).astype(np.uint8))
    mk = mk.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    return np.asarray(mk, np.float32) / 255


def color_cast(img: np.ndarray) -> np.ndarray:
    """The photo's light colour, from its near-white highlights (hard hats, shirts).

    The logo's printed colours are multiplied by this so a golden-hour photo
    tints the navy ink the same way it tints everything else in the frame."""
    hsv = np.asarray(Image.fromarray(img).convert("HSV"), np.float32) / 255
    rgb = img.astype(np.float32)
    m = (hsv[..., 1] < 0.2) & (hsv[..., 2] > 0.55) & (rgb.max(-1) < 250)
    if m.sum() < 200:
        return np.ones(3, np.float32)
    mean = rgb[m].mean(0)
    return np.clip(mean / mean.mean(), 0.85, 1.15).astype(np.float32)


def apply_one(img: np.ndarray, p: dict, cast: np.ndarray) -> np.ndarray:
    fabric = p.get("fabric", "hivis")
    art = art_rgba(p.get("logo") or LOGO_FOR_FABRIC.get(fabric, "color"))
    quad = fit_quad_to_art(p["quad"], art.size) if p.get("keep_aspect", True) else p["quad"]
    # Shrink the art smoothly to ~2x its size in the photo first; a single
    # perspective resample from 2400px would alias thin strokes into fragments.
    # Premultiplied alpha ("RGBa") keeps edges from picking up a dark fringe.
    q = np.array(quad, float)
    target_w = (np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2
    art = art.convert("RGBa")
    if art.width > target_w * 2:
        k = max(target_w * 2, 8) / art.width
        art = art.resize((max(8, int(art.width * k)), max(4, int(art.height * k))), Image.LANCZOS)
    art = cylinder(art, float(p.get("wrap", 0.3)))
    H, W = img.shape[:2]
    coeffs = perspective_coeffs([tuple(map(float, c)) for c in quad], art.size)
    big = art.transform((W, H), Image.PERSPECTIVE, coeffs, resample=Image.BICUBIC)
    soft = float(p.get("soft", 0.9))
    if soft > 0:
        big = big.filter(ImageFilter.GaussianBlur(soft))
    clip = Image.new("L", (W, H), 0)
    ImageDraw.Draw(clip).polygon([tuple(map(float, c)) for c in quad], fill=255)
    clip = clip.filter(ImageFilter.GaussianBlur(soft)) if soft > 0 else clip
    pm = np.asarray(big, np.float32)  # premultiplied colour + alpha
    a = pm[..., 3] / 255 * np.asarray(clip, np.float32) / 255
    art_rgb = pm[..., :3] / np.maximum(pm[..., 3:4], 1) * 255

    ys, xs = np.nonzero(a > 0.01)
    if not len(xs):
        return img
    x0, x1 = max(0, xs.min() - 8), min(W, xs.max() + 9)
    y0, y1 = max(0, ys.min() - 8), min(H, ys.max() + 9)
    region = img[y0:y1, x0:x1].astype(np.float32)
    fm = fabric_mask(img[y0:y1, x0:x1], fabric)
    lum = region @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    fab = lum[fm > 0.5]
    if fab.size < 20:
        return img
    ref = np.percentile(fab, 80)  # brightness of lit fabric
    shade = np.clip(lum / max(ref, 1), 0.12, 1.25)
    if fabric == "navy":  # light ink on dark cloth: keep the shading but lift it
        shade = np.clip(0.55 + 0.45 * shade, 0.3, 1.1)
    # Each pixel of the logo keeps its own website colour, lit by the photo.
    ink = art_rgb[y0:y1, x0:x1] * cast[None, None, :] * float(p.get("ink_gain", 1.0))
    printed = ink * shade[..., None]
    # Keep the fabric's fine texture (mesh, grain) visible through the ink.
    detail = region - np.asarray(
        Image.fromarray(np.clip(region, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)),
        np.float32,
    )
    printed = printed + detail * 0.55
    k = a[y0:y1, x0:x1, None] * fm[..., None] * float(p.get("opacity", 0.96))
    out = img.astype(np.float32).copy()
    out[y0:y1, x0:x1] = region * (1 - k) + printed * k
    return np.clip(out, 0, 255).astype(np.uint8)


def closeup(before: np.ndarray, after: np.ndarray, quad, path: Path):
    q = np.array(quad, float)
    cx, cy = q.mean(0); r = max(np.ptp(q[:, 0]), np.ptp(q[:, 1])) * 1.1 + 20
    H, W = before.shape[:2]
    box = (int(max(0, cx - r)), int(max(0, cy - r)), int(min(W, cx + r)), int(min(H, cy + r)))
    b = Image.fromarray(before).crop(box); a = Image.fromarray(after).crop(box)
    scale = 700 / max(b.size)
    size = (int(b.width * scale), int(b.height * scale))
    sheet = Image.new("RGB", (size[0] * 2 + 10, size[1]), "white")
    sheet.paste(b.resize(size, Image.LANCZOS), (0, 0)); sheet.paste(a.resize(size, Image.LANCZOS), (size[0] + 10, 0))
    sheet.save(path, quality=92)


def grid(photo, x0, y0, x1, y1, out):
    im = Image.open(photo).convert("RGB").crop((x0, y0, x1, y1))
    scale = 1100 / max(im.size); im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    d = ImageDraw.Draw(im); font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 15)
    span = max(x1 - x0, y1 - y0); step = next(s for s in (10, 20, 25, 50, 100, 200) if span / s <= 16)
    for gx in range((x0 // step + 1) * step, x1, step):
        X = (gx - x0) * scale; d.line((X, 0, X, im.height), fill=(255, 0, 255), width=1)
        d.text((X + 2, 2), str(gx), fill=(255, 0, 255), font=font, stroke_width=2, stroke_fill="white")
    for gy in range((y0 // step + 1) * step, y1, step):
        Y = (gy - y0) * scale; d.line((0, Y, im.width, Y), fill=(0, 200, 255), width=1)
        d.text((2, Y + 2), str(gy), fill=(0, 120, 255), font=font, stroke_width=2, stroke_fill="white")
    im.save(out)


def main():
    if sys.argv[1] == "grid":
        photo, x0, y0, x1, y1, out = sys.argv[2:8]
        grid(photo, int(x0), int(y0), int(x1), int(y1), out); return
    spec = json.loads(Path(sys.argv[2]).read_text())
    src = np.asarray(Image.open(spec["src"]).convert("RGB"))
    img = src.copy()
    cast = np.array(spec["cast"], np.float32) if spec.get("cast") else color_cast(src)
    for p in spec["placements"]:
        img = apply_one(img, p, cast)
    out = Path(spec["out"]); out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img).save(out, quality=93, subsampling=0)
    for i, p in enumerate(spec["placements"]):
        closeup(src, img, p["quad"], out.with_name(out.stem + f".closeup{i + 1}.jpg"))
    print("wrote", out)


if __name__ == "__main__":
    main()
