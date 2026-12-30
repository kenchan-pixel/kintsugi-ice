#!/usr/bin/env python3
"""
Procedural offline asset baker for KINTSUGI ICE.
Generates all textures purely from math + Pillow (zero external downloads):
  - game/assets/ice-surface.webp   (1216x620 celadon frost pebbled ice)
  - game/assets/rink-frame.webp    (1280x800 shou sugi ban frame + lantern glow + inner bevel)
  - game/assets/stone-shadow.png   (128x128 fixed directional contact shadow)
  - game/assets/stone-base.png     (128x128 granite base with fixed top-left specular + AO)
  - game/assets/handle-vermilion.png (128x128 rotatable vermilion #D93829 cap + gooseneck handle)
  - game/assets/handle-indigo.png    (128x128 rotatable ink-indigo #1E4E8C cap + gooseneck handle)
  - game/assets/layout.json        (exact pixel/world layout metrics)
"""

from __future__ import annotations

import json
import math
import os
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "game" / "assets"

CANVAS_W = 1280
CANVAS_H = 800
ICE_X = 32
ICE_Y = 110
ICE_W = 1216
ICE_H = 620


def clamp(v: float, lo: float = 0.0, hi: float = 255.0) -> int:
    if v < lo:
        return int(lo)
    if v > hi:
        return int(hi)
    return int(v)


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def hash2d(ix: int, iy: int, seed: int = 0) -> float:
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF) / 16777215.0


def value_noise(x: float, y: float, seed: int = 0) -> float:
    ix = math.floor(x)
    iy = math.floor(y)
    fx = x - ix
    fy = y - iy
    u = fx * fx * (3.0 - 2.0 * fx)
    v = fy * fy * (3.0 - 2.0 * fy)
    a = hash2d(ix, iy, seed)
    b = hash2d(ix + 1, iy, seed)
    c = hash2d(ix, iy + 1, seed)
    d = hash2d(ix + 1, iy + 1, seed)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def bake_ice_surface() -> Path:
    """Bright celadon-frost ice (#E6F1ED) with subtle pebbled specular sheen."""
    # Generate at half resolution for smooth organic mottling, then upscale + crisp micro pebble
    hw, hh = ICE_W // 2, ICE_H // 2
    base = Image.new("RGB", (hw, hh))
    px = base.load()
    for y in range(hh):
        ny = (y / hh) * 2.0 - 1.0  # -1..1 across sheet width
        edge_cool = ny * ny  # slightly cooler near rails
        for x in range(hw):
            nx = x / hw
            # Subtle rink ceiling lantern reflection softly brightening the center-right house zone
            house_dx = (nx - 0.70) * 1.4
            house_dy = ny * 0.9
            house_glow = math.exp(-(house_dx * house_dx + house_dy * house_dy) * 2.2) * 7.5
            # Longitudinal subtle ice grain
            grain = (
                value_noise(x * 0.045, y * 0.24, 11) * 0.65
                + value_noise(x * 0.14, y * 0.55, 29) * 0.35
            )
            pebble = (grain - 0.5) * 8.0
            r = 232.0 - edge_cool * 12.0 + house_glow + pebble
            g = 242.0 - edge_cool * 9.0 + house_glow + pebble * 0.95
            b = 239.0 - edge_cool * 6.0 + house_glow * 0.85 + pebble * 0.9
            px[x, y] = (clamp(r), clamp(g), clamp(b))

    img = base.resize((ICE_W, ICE_H), Image.Resampling.BICUBIC)
    # Add crisp fine frost pebble speckles and ultra-faint longitudinal sheen lines
    overlay = Image.new("RGBA", (ICE_W, ICE_H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    rng = random.Random(20261228)
    for _ in range(2800):
        x = rng.randint(0, ICE_W - 1)
        y = rng.randint(0, ICE_H - 1)
        rad = rng.choice((1, 1, 2))
        if rng.random() < 0.65:
            draw.ellipse((x, y, x + rad, y + rad), fill=(255, 255, 255, rng.randint(16, 36)))
        else:
            draw.ellipse((x, y, x + rad, y + rad), fill=(180, 206, 200, rng.randint(14, 30)))

    for _ in range(38):
        y = rng.randint(24, ICE_H - 24)
        x0 = rng.randint(0, ICE_W // 2)
        x1 = min(ICE_W - 1, x0 + rng.randint(180, 520))
        draw.line((x0, y, x1, y), fill=(255, 255, 255, rng.randint(10, 22)), width=1)

    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    out = ASSETS_DIR / "ice-surface.webp"
    img.save(out, "WEBP", quality=88, method=6)
    return out


def bake_rink_frame() -> Path:
    """Shou sugi ban charred cedar frame with warm lantern corner glow & recessed ice bevel."""
    # Render wood grain at half res for rich silky charcoal-wood grain, then upscale
    hw, hh = CANVAS_W // 2, CANVAS_H // 2
    wood = Image.new("RGBA", (hw, hh), (24, 19, 17, 255))
    px = wood.load()

    ix0, iy0 = ICE_X // 2, ICE_Y // 2
    ix1, iy1 = (ICE_X + ICE_W) // 2, (ICE_Y + ICE_H) // 2

    corners = [
        (0.0, 0.0),
        (hw - 1.0, 0.0),
        (0.0, hh - 1.0),
        (hw - 1.0, hh - 1.0),
    ]

    for y in range(hh):
        plank_seam = 1.0 if (y % 22 == 0) else 0.0
        for x in range(hw):
            if ix0 <= x < ix1 and iy0 <= y < iy1:
                px[x, y] = (0, 0, 0, 0)
                continue
            # Charred wood longitudinal fibers
            g1 = value_noise(x * 0.035, y * 0.38, 101)
            g2 = value_noise(x * 0.14, y * 0.95, 211)
            grain = (g1 * 0.7 + g2 * 0.3) - 0.5
            # Warm lantern corner glow
            lantern = 0.0
            for cx, cy in corners:
                dx = (x - cx) / 145.0
                dy = (y - cy) / 110.0
                d2 = dx * dx + dy * dy
                lantern += math.exp(-d2 * 1.65)
            # Also gentle warm lamp wash along top scoreboard bar
            top_glow = math.exp(-(((x - hw * 0.5) / 260.0) ** 2 + ((y - 22.0) / 38.0) ** 2)) * 0.45
            warm = min(1.3, lantern * 0.65 + top_glow)

            base_r = 28.0 + grain * 18.0 - plank_seam * 9.0 + warm * 46.0
            base_g = 23.0 + grain * 15.0 - plank_seam * 8.0 + warm * 28.0
            base_b = 20.0 + grain * 12.0 - plank_seam * 7.0 + warm * 12.0
            px[x, y] = (clamp(base_r), clamp(base_g), clamp(base_b), 255)

    frame = wood.resize((CANVAS_W, CANVAS_H), Image.Resampling.BICUBIC)
    # Crisp cutout for the ice sheet
    cut_mask = Image.new("L", (CANVAS_W, CANVAS_H), 255)
    cd = ImageDraw.Draw(cut_mask)
    cd.rectangle((ICE_X, ICE_Y, ICE_X + ICE_W - 1, ICE_Y + ICE_H - 1), fill=0)
    frame.putalpha(cut_mask)

    # Inner recessed shadow cast onto the ice edges + gilded kintsugi brass trim around ice well
    shadow_layer = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow_layer)
    # Draw dark inner border just inside the ice well, blur it, then clip to ice well
    sd.rectangle((ICE_X - 4, ICE_Y - 4, ICE_X + ICE_W + 3, ICE_Y + ICE_H + 3), outline=(10, 14, 16, 175), width=12)
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(radius=7))
    # Zero alpha outside the ice well
    ice_only_mask = Image.new("L", (CANVAS_W, CANVAS_H), 0)
    ImageDraw.Draw(ice_only_mask).rectangle((ICE_X, ICE_Y, ICE_X + ICE_W - 1, ICE_Y + ICE_H - 1), fill=255)
    r, g, b, a = shadow_layer.split()
    a = Image.composite(a, Image.new("L", (CANVAS_W, CANVAS_H), 0), ice_only_mask)
    shadow_layer = Image.merge("RGBA", (r, g, b, a))

    composed = Image.alpha_composite(shadow_layer, frame)

    # Crisp brass/gold inlay trim & scoreboard divider line
    td = ImageDraw.Draw(composed)
    # Outer brass rim around the ice well
    td.rectangle((ICE_X - 2, ICE_Y - 2, ICE_X + ICE_W + 1, ICE_Y + ICE_H + 1), outline=(196, 156, 86, 215), width=2)
    td.rectangle((ICE_X - 5, ICE_Y - 5, ICE_X + ICE_W + 4, ICE_Y + ICE_H + 4), outline=(74, 56, 36, 180), width=1)
    # Top plaque bottom hairline
    td.line((20, 88, CANVAS_W - 20, 88), fill=(196, 156, 86, 130), width=1)
    # Bottom bar top hairline
    td.line((20, 752, CANVAS_W - 20, 752), fill=(196, 156, 86, 110), width=1)

    out = ASSETS_DIR / "rink-frame.webp"
    composed.save(out, "WEBP", quality=90, method=6)
    return out


def bake_stone_shadow() -> Path:
    """Fixed directional contact shadow (offset down-right), never rotated."""
    size = 128
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    cx, cy = 69, 71
    # Ambient soft spread
    draw.ellipse((cx - 50, cy - 50, cx + 50, cy + 50), fill=(18, 28, 34, 88))
    img = img.filter(ImageFilter.GaussianBlur(radius=6))
    # Tighter dark contact shadow directly under base
    tight = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    td = ImageDraw.Draw(tight)
    td.ellipse((66 - 46, 67 - 46, 66 + 46, 67 + 46), fill=(14, 22, 28, 128))
    tight = tight.filter(ImageFilter.GaussianBlur(radius=2.5))
    img = Image.alpha_composite(img, tight)
    out = ASSETS_DIR / "stone-shadow.png"
    img.save(out, "PNG", optimize=True)
    return out


def bake_stone_base() -> Path:
    """
    256x256 supersampled granite curling stone base -> 128x128 PNG.
    Fixed top-left directional light + granite mineral speckles + polished striking band + AO.
    """
    S = 256
    cx = cy = (S - 1) / 2.0
    R = 114.0
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()

    # Fixed top-left key light vector (normalized)
    lx, ly, lz = -0.52, -0.58, 0.63

    for y in range(S):
        for x in range(S):
            dx = (x - cx) / R
            dy = (y - cy) / R
            r2 = dx * dx + dy * dy
            dist = math.sqrt(r2)
            if dist > 1.03:
                continue

            alpha = 255
            if dist > 0.985:
                alpha = clamp((1.02 - dist) / 0.035 * 255.0)
                if alpha <= 0:
                    continue

            # Height profile: domed shoulder + subtle striking band chamfer
            clamped_r = min(0.999, dist)
            # Dome normal
            nz = math.sqrt(max(0.04, 1.0 - clamped_r * clamped_r * 0.88))
            nx = dx * 0.94
            ny = dy * 0.94
            inv_len = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            nx *= inv_len
            ny *= inv_len
            nz *= inv_len

            ndotl = max(0.0, nx * lx + ny * ly + nz * lz)
            # Half-vector specular (view = (0,0,1))
            hx, hy, hz = lx, ly, lz + 1.0
            hlen = math.sqrt(hx * hx + hy * hy + hz * hz)
            ndoth = max(0.0, (nx * hx + ny * hy + nz * hz) / hlen)

            # Granite mineral texture (warm grey Ailsa Craig granite speckles)
            n_coarse = value_noise(x * 0.16, y * 0.16, 401)
            n_fine = value_noise(x * 0.48, y * 0.48, 509)
            speck = (n_coarse * 0.55 + n_fine * 0.45) - 0.5

            # Radial zones:
            # 0.92..1.00 dark crisp outer rim for thumbnail readability
            # 0.78..0.92 lighter matte striking band
            # 0.55..0.78 polished dark-warm granite shoulder
            # 0.00..0.55 recessed collar seat (covered by colored cap, with AO ring at 0.56..0.63)
            if dist >= 0.935:
                base_r, base_g, base_b = 58.0, 62.0, 66.0
                spec_pow, spec_str = 24.0, 0.20
            elif dist >= 0.78:
                # Striking band: brighter warm grey granite
                base_r, base_g, base_b = 178.0 + speck * 54.0, 176.0 + speck * 52.0, 172.0 + speck * 48.0
                spec_pow, spec_str = 16.0, 0.18
            else:
                # Polished granite body
                base_r, base_g, base_b = 114.0 + speck * 46.0, 118.0 + speck * 44.0, 122.0 + speck * 42.0
                spec_pow, spec_str = 42.0, 0.52

            # Subtle AO ring around the colored cap border (radius ~0.58)
            cap_ao = 1.0 - 0.34 * math.exp(-(((dist - 0.58) / 0.055) ** 2))
            # Subtle ring highlight at striking band transition (radius ~0.78)
            band_lip = 1.0 + 0.10 * math.exp(-(((dist - 0.78) / 0.025) ** 2))

            diffuse = (0.42 + 0.68 * ndotl) * cap_ao * band_lip
            spec = (ndoth ** spec_pow) * spec_str * 255.0

            # Subtle cool rim bounce on bottom-right
            rim_bounce = max(0.0, (dx * 0.6 + dy * 0.6)) * smoothstep(0.65, 0.96, dist) * 26.0

            rr = base_r * diffuse + spec + rim_bounce * 0.75
            gg = base_g * diffuse + spec + rim_bounce * 0.92
            bb = base_b * diffuse + spec + rim_bounce * 1.05
            px[x, y] = (clamp(rr), clamp(gg), clamp(bb), alpha)

    out_img = img.resize((128, 128), Image.Resampling.LANCZOS)
    out = ASSETS_DIR / "stone-base.png"
    out_img.save(out, "PNG", optimize=True)
    return out


def bake_handle(name: str, cap_rgb: tuple[int, int, int], rim_rgb: tuple[int, int, int], hi_rgb: tuple[int, int, int]) -> Path:
    """
    256x256 supersampled rotatable colored cap (~56% diameter) + gooseneck handle -> 128x128 PNG.
    """
    S = 256
    cx = cy = (S - 1) / 2.0
    cap_r = 114.0 * 0.565  # ~56.5% of stone diameter -> ultra legible at 768x480!
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()

    # Soft axial shading (kept mostly symmetric + gentle sheen so rotation looks natural)
    cr, cg, cb = cap_rgb
    rr, rg, rb = rim_rgb
    hr, hg, hb = hi_rgb

    for y in range(S):
        for x in range(S):
            dx = (x - cx) / cap_r
            dy = (y - cy) / cap_r
            dist = math.sqrt(dx * dx + dy * dy)
            if dist > 1.04:
                continue
            alpha = 255
            if dist > 0.97:
                alpha = clamp((1.03 - dist) / 0.06 * 255.0)
                if alpha <= 0:
                    continue

            if dist > 0.87:
                # Crisp dark outline rim around colored cap
                t = smoothstep(0.87, 0.94, dist)
                r = cr * (1.0 - t) + rr * t
                g = cg * (1.0 - t) + rg * t
                b = cb * (1.0 - t) + rb * t
            else:
                # Domed high-saturation team color cap
                dome = math.sqrt(max(0.05, 1.0 - dist * dist * 0.65))
                sheen = max(0.0, (1.0 - dist * 1.15)) ** 2 * 0.28
                # Subtle inner concentric groove
                groove = 1.0 - 0.14 * math.exp(-(((dist - 0.72) / 0.055) ** 2))
                r = (cr * (0.76 + 0.30 * dome) + (hr - cr) * sheen) * groove
                g = (cg * (0.76 + 0.30 * dome) + (hg - cg) * sheen) * groove
                b = (cb * (0.76 + 0.30 * dome) + (hb - cb) * sheen) * groove
            px[x, y] = (clamp(r), clamp(g), clamp(b), alpha)

    # Draw gooseneck handle pointing right (+X) in local coordinates so spin angle is unmistakably readable
    handle_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    hd = ImageDraw.Draw(handle_layer)
    # Shadow under handle grip
    hd.rounded_rectangle((cx - 16, cy - 13 + 6, cx + 66, cy + 13 + 6), radius=12, fill=(10, 12, 16, 130))
    handle_layer = handle_layer.filter(ImageFilter.GaussianBlur(radius=3.5))

    hd2 = ImageDraw.Draw(handle_layer)
    # Center bolt ring
    hd2.ellipse((cx - 21, cy - 21, cx + 21, cy + 21), fill=(*rim_rgb, 255))
    hd2.ellipse((cx - 16, cy - 16, cx + 16, cy + 16), fill=(235, 228, 214, 255))
    hd2.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=(*cap_rgb, 255))
    # Gooseneck bar extending from center to +x (with dark edge + bright top highlight)
    hd2.rounded_rectangle((cx - 12, cy - 12, cx + 64, cy + 12), radius=11, fill=(*rim_rgb, 255))
    hd2.rounded_rectangle((cx - 8, cy - 8.5, cx + 60, cy + 8.5), radius=8, fill=(*cap_rgb, 255))
    # Top ivory-gold glossy ridge on the handle grip for high contrast rotation tracking
    hd2.rounded_rectangle((cx + 2, cy - 4, cx + 52, cy + 1), radius=2, fill=(255, 248, 232, 225))
    # Tip cap dot
    hd2.ellipse((cx + 49, cy - 5, cx + 59, cy + 5), fill=(255, 244, 214, 235))

    composed = Image.alpha_composite(img, handle_layer)
    out_img = composed.resize((128, 128), Image.Resampling.LANCZOS)
    out = ASSETS_DIR / f"handle-{name}.png"
    out_img.save(out, "PNG", optimize=True)
    return out


def write_layout_json() -> Path:
    layout = {
        "canvas": {"width": CANVAS_W, "height": CANVAS_H},
        "ice": {"x": ICE_X, "y": ICE_Y, "width": ICE_W, "height": ICE_H},
        "world": {
            "pxPerMeter": 120,
            "deliveryX": 0.0,
            "hogX": 0.6,
            "teeX": 6.5,
            "backX": 8.3,
            "halfWidth": 2.4,
            "originCanvasX": 96,
            "originCanvasY": 420,
            "houseRadiiM": {"r12": 1.8, "r8": 1.2, "r4": 0.6, "button": 0.17},
            "stoneRadiusM": 0.175,
        },
        "hud": {
            "plaqueHeight": 88,
            "bottomBarY": 752,
            "houseCam": {"x": 1060, "y": 546, "width": 182, "height": 178},
            "deliveryCard": {"x": 42, "y": 608, "width": 244, "height": 114},
            "seamLegend": {"x": 1062, "y": 118, "width": 180, "height": 58},
        },
    }
    out = ASSETS_DIR / "layout.json"
    out.write_text(json.dumps(layout, indent=2) + "\n", encoding="utf-8")
    return out


def main() -> None:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    outputs = [
        bake_ice_surface(),
        bake_rink_frame(),
        bake_stone_shadow(),
        bake_stone_base(),
        bake_handle("vermilion", (217, 56, 41), (104, 20, 14), (255, 134, 114)),
        bake_handle("indigo", (30, 78, 140), (13, 35, 68), (112, 168, 240)),
        write_layout_json(),
    ]
    total = 0
    for p in outputs:
        sz = os.path.getsize(p)
        total += sz
        print(f"Baked {p.relative_to(ROOT)} ({sz:,} bytes)")
    print(f"Total baked assets: {total:,} bytes ({total / 1024:.1f} KiB)")


if __name__ == "__main__":
    main()
