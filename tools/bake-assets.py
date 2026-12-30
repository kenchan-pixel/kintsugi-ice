#!/usr/bin/env python3
"""
Procedural offline asset baker for KINTSUGI ICE (High-craft edition).
Generates all textures purely from math + Pillow (zero external downloads):
  - game/assets/ice-surface.webp     (1216x620 luminous deep celadon-glacier ice with overhead rink light bands)
  - game/assets/rink-frame.webp      (1280x800 shou sugi ban cedar frame, brass corner hardware, warm paper lanterns)
  - game/assets/stone-shadow.png     (128x128 directional contact shadow + soft cool ice reflection)
  - game/assets/stone-base.png       (128x128 glossy Ailsa Craig granite with specular rim & gold inlay collar)
  - game/assets/handle-vermilion.png (128x128 lacquer vermilion #D93829 cap + sculpted gooseneck handle)
  - game/assets/handle-indigo.png    (128x128 lacquer ink-indigo #1E4E8C cap + sculpted gooseneck handle)
  - game/assets/layout.json          (exact pixel/world layout metrics)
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
    """
    Deep, translucent celadon-glacier curling ice with:
      - Cool glacier edge vignette giving spatial depth
      - Soft overhead arena skylight / paper-lantern specular bands reflected in the polished ice
      - Subtle sub-surface frozen crystal clouds and fine pebbled sparkle
    """
    hw, hh = ICE_W // 2, ICE_H // 2
    base = Image.new("RGB", (hw, hh))
    px = base.load()

    # Overhead warm-white arena fixture reflections (x normalized along sheet)
    lamps = [(0.16, 0.0, 0.09, 0.55), (0.44, 0.0, 0.11, 0.72), (0.71, 0.0, 0.16, 1.0)]

    for y in range(hh):
        ny = (y / hh) * 2.0 - 1.0  # -1..1 across sheet width
        rail_depth = ny * ny
        # Subtle warm lantern spill from the four wooden corners onto the ice edges
        corner_y = math.exp(-((abs(ny) - 1.0) ** 2) * 14.0)
        for x in range(hw):
            nx = x / hw
            # Sub-surface deep glacial clouding (gives ice depth instead of flat paper white)
            cloud1 = value_noise(x * 0.018, y * 0.032, 17)
            cloud2 = value_noise(x * 0.055, y * 0.11, 43)
            grain = value_noise(x * 0.09, y * 0.36, 89)
            depth_tex = (cloud1 * 0.55 + cloud2 * 0.30 + grain * 0.15) - 0.5

            # Overhead arena light reflection strips + main spotlight on house
            spec_light = 0.0
            for lx, ly, sx, amp in lamps:
                dx = (nx - lx) / sx
                dy = (ny - ly) / 0.82
                spec_light += amp * math.exp(-(dx * dx + dy * dy) * 1.9)

            # Diagonal silky ice sheen sweep
            diag = math.exp(-(((nx * 1.3 - ny * 0.45 - 0.72) / 0.28) ** 2)) * 0.45

            # Warm corner lantern reflection kissing the ice border
            corner_x = math.exp(-((nx - 0.02) ** 2) * 24.0) + math.exp(-((nx - 0.98) ** 2) * 24.0)
            warm_kiss = corner_x * corner_y * 16.0

            # Rich glacier celadon palette: bright center (#ECF6F5), cool aqua-slate rails (#BFD5D7)
            r = 216.0 - rail_depth * 28.0 + spec_light * 21.0 + diag * 12.0 + depth_tex * 15.0 + warm_kiss * 1.15
            g = 232.0 - rail_depth * 21.0 + spec_light * 18.0 + diag * 12.0 + depth_tex * 14.0 + warm_kiss * 0.65
            b = 234.0 - rail_depth * 14.0 + spec_light * 15.0 + diag * 10.0 + depth_tex * 12.0 - warm_kiss * 0.2
            px[x, y] = (clamp(r), clamp(g), clamp(b))

    img = base.resize((ICE_W, ICE_H), Image.Resampling.BICUBIC)
    overlay = Image.new("RGBA", (ICE_W, ICE_H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    rng = random.Random(20261230)

    # Subtle curved old stone sweep arcs & ice scratches embedded deep under the gloss
    for _ in range(28):
        y0 = rng.randint(55, ICE_H - 55)
        x0 = rng.randint(20, ICE_W - 360)
        span = rng.randint(180, 420)
        bend = rng.randint(-28, 28)
        pts = [
            (x0, y0),
            (x0 + span * 0.5, y0 + bend * 0.4),
            (x0 + span, y0 + bend),
        ]
        draw.line(pts, fill=(255, 255, 255, rng.randint(14, 28)), width=1)

    # Crisp frozen pebble highlights + deep micro-glint crystals
    for _ in range(4200):
        x = rng.randint(0, ICE_W - 1)
        y = rng.randint(0, ICE_H - 1)
        rad = rng.choice((1, 1, 1, 2))
        roll = rng.random()
        if roll < 0.62:
            draw.ellipse((x, y, x + rad, y + rad), fill=(255, 255, 255, rng.randint(20, 48)))
        elif roll < 0.92:
            draw.ellipse((x, y, x + rad, y + rad), fill=(150, 192, 198, rng.randint(16, 36)))
        else:
            # Tiny diamond ice sparkle
            draw.ellipse((x, y, x + 2, y + 2), fill=(240, 252, 255, rng.randint(55, 95)))

    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    out = ASSETS_DIR / "ice-surface.webp"
    img.save(out, "WEBP", quality=90, method=6)
    return out


def bake_rink_frame() -> Path:
    """
    Crafted Shou Sugi Ban charred-cedar club rink frame:
      - Rich charred cedar planks with brass inlay molding
      - Recessed dark ice well shadow + subtle inner frost lip
      - Four glowing warm Japanese paper-lantern sconces at the rink corners with soft amber light wash
      - Brass corner brackets & scoreboard timber beam detailing
    """
    hw, hh = CANVAS_W // 2, CANVAS_H // 2
    wood = Image.new("RGBA", (hw, hh), (24, 19, 17, 255))
    px = wood.load()

    ix0, iy0 = ICE_X // 2, ICE_Y // 2
    ix1, iy1 = (ICE_X + ICE_W) // 2, (ICE_Y + ICE_H) // 2

    lantern_pts = [
        (10.0, 48.0),
        (hw - 10.0, 48.0),
        (10.0, hh - 28.0),
        (hw - 10.0, hh - 28.0),
    ]

    for y in range(hh):
        plank_seam = 1.0 if (y % 18 == 0) else 0.0
        for x in range(hw):
            if ix0 <= x < ix1 and iy0 <= y < iy1:
                px[x, y] = (0, 0, 0, 0)
                continue
            g1 = value_noise(x * 0.032, y * 0.36, 101)
            g2 = value_noise(x * 0.14, y * 0.92, 211)
            knot = value_noise(x * 0.06, y * 0.08, 307)
            grain = (g1 * 0.62 + g2 * 0.28 + knot * 0.10) - 0.5

            lantern = 0.0
            for cx, cy in lantern_pts:
                dx = (x - cx) / 135.0
                dy = (y - cy) / 96.0
                lantern += math.exp(-(dx * dx + dy * dy) * 1.4)

            top_wash = math.exp(-(((x - hw * 0.5) / 290.0) ** 2 + ((y - 22.0) / 36.0) ** 2)) * 0.58
            warm = min(1.5, lantern * 0.85 + top_wash)

            base_r = 30.0 + grain * 22.0 - plank_seam * 10.0 + warm * 62.0
            base_g = 23.0 + grain * 17.0 - plank_seam * 8.0 + warm * 38.0
            base_b = 19.0 + grain * 13.0 - plank_seam * 7.0 + warm * 14.0
            px[x, y] = (clamp(base_r), clamp(base_g), clamp(base_b), 255)

    frame = wood.resize((CANVAS_W, CANVAS_H), Image.Resampling.BICUBIC)
    cut_mask = Image.new("L", (CANVAS_W, CANVAS_H), 255)
    ImageDraw.Draw(cut_mask).rectangle((ICE_X, ICE_Y, ICE_X + ICE_W - 1, ICE_Y + ICE_H - 1), fill=0)
    frame.putalpha(cut_mask)

    # Deep recessed rail shadow cast onto the ice edges
    shadow_layer = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow_layer)
    sd.rectangle((ICE_X - 6, ICE_Y - 6, ICE_X + ICE_W + 5, ICE_Y + ICE_H + 5), outline=(8, 16, 22, 200), width=16)
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(radius=9))
    ice_only_mask = Image.new("L", (CANVAS_W, CANVAS_H), 0)
    ImageDraw.Draw(ice_only_mask).rectangle((ICE_X, ICE_Y, ICE_X + ICE_W - 1, ICE_Y + ICE_H - 1), fill=255)
    r, g, b, a = shadow_layer.split()
    a = Image.composite(a, Image.new("L", (CANVAS_W, CANVAS_H), 0), ice_only_mask)
    shadow_layer = Image.merge("RGBA", (r, g, b, a))

    # Warm corner lantern glow spilling softly across both the timber rails and the ice corners
    glow_layer = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow_layer)
    sconces = [
        (ICE_X - 10, ICE_Y - 4),
        (ICE_X + ICE_W + 10, ICE_Y - 4),
        (ICE_X - 10, ICE_Y + ICE_H + 4),
        (ICE_X + ICE_W + 10, ICE_Y + ICE_H + 4),
    ]
    for sx, sy in sconces:
        gd.ellipse((sx - 84, sy - 68, sx + 84, sy + 68), fill=(255, 192, 92, 56))
        gd.ellipse((sx - 36, sy - 30, sx + 36, sy + 30), fill=(255, 224, 148, 92))
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=22))

    composed = Image.alpha_composite(shadow_layer, frame)
    composed = Image.alpha_composite(composed, glow_layer)

    # Crisp brass inlay trim, beveled wood molding, and lantern jewel caps
    td = ImageDraw.Draw(composed)
    # Double gilded molding around the ice sheet
    td.rectangle((ICE_X - 2, ICE_Y - 2, ICE_X + ICE_W + 1, ICE_Y + ICE_H + 1), outline=(228, 184, 96, 235), width=2)
    td.rectangle((ICE_X - 6, ICE_Y - 6, ICE_X + ICE_W + 5, ICE_Y + ICE_H + 5), outline=(122, 90, 42, 200), width=2)
    td.rectangle((ICE_X - 9, ICE_Y - 9, ICE_X + ICE_W + 8, ICE_Y + ICE_H + 8), outline=(18, 13, 10, 220), width=1)

    # Corner brass brackets + glowing warm lantern bulbs
    for sx, sy in sconces:
        td.ellipse((sx - 7, sy - 7, sx + 7, sy + 7), fill=(118, 76, 24, 255), outline=(244, 204, 114, 255), width=2)
        td.ellipse((sx - 4, sy - 4, sx + 4, sy + 4), fill=(255, 242, 196, 255))

    # Top scoreboard brass rail divider & bottom rail divider
    td.line((18, 88, CANVAS_W - 18, 88), fill=(224, 178, 92, 180), width=2)
    td.line((18, 90, CANVAS_W - 18, 90), fill=(14, 10, 8, 220), width=1)
    td.line((18, 751, CANVAS_W - 18, 751), fill=(224, 178, 92, 150), width=1)

    # Decorative subtle brass studs along scoreboard header
    for rx in (14, CANVAS_W - 14):
        for ry in (14, 74):
            td.ellipse((rx - 3, ry - 3, rx + 3, ry + 3), fill=(224, 180, 92, 220), outline=(66, 46, 18, 255))

    out = ASSETS_DIR / "rink-frame.webp"
    composed.save(out, "WEBP", quality=92, method=6)
    return out


def bake_stone_shadow() -> Path:
    """Fixed directional contact shadow + soft cool specular under-reflection on glossy ice."""
    size = 128
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    # Soft elongated ambient shadow to bottom-right
    draw.ellipse((70 - 50, 73 - 50, 70 + 50, 73 + 50), fill=(12, 26, 36, 98))
    img = img.filter(ImageFilter.GaussianBlur(radius=6.5))

    # Tight grounded contact occlusion directly beneath running band
    tight = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    td = ImageDraw.Draw(tight)
    td.ellipse((66 - 47, 68 - 47, 66 + 47, 68 + 47), fill=(8, 18, 26, 152))
    tight = tight.filter(ImageFilter.GaussianBlur(radius=2.2))

    img = Image.alpha_composite(img, tight)
    out = ASSETS_DIR / "stone-shadow.png"
    img.save(out, "PNG", optimize=True)
    return out


def bake_stone_base() -> Path:
    """
    256x256 supersampled glossy Ailsa Craig granite curling stone -> 128x128 PNG.
    Fixed top-left arena key light + bright ice rim bounce + subtle Kintsugi brass collar ring.
    """
    S = 256
    cx = cy = (S - 1) / 2.0
    R = 114.0
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()

    lx, ly, lz = -0.54, -0.60, 0.59

    for y in range(S):
        for x in range(S):
            dx = (x - cx) / R
            dy = (y - cy) / R
            dist = math.sqrt(dx * dx + dy * dy)
            if dist > 1.03:
                continue

            alpha = 255
            if dist > 0.985:
                alpha = clamp((1.02 - dist) / 0.035 * 255.0)
                if alpha <= 0:
                    continue

            clamped_r = min(0.999, dist)
            nz = math.sqrt(max(0.04, 1.0 - clamped_r * clamped_r * 0.90))
            nx = dx * 0.95
            ny = dy * 0.95
            inv_len = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            nx *= inv_len
            ny *= inv_len
            nz *= inv_len

            ndotl = max(0.0, nx * lx + ny * ly + nz * lz)
            hx, hy, hz = lx, ly, lz + 1.0
            hlen = math.sqrt(hx * hx + hy * hy + hz * hz)
            ndoth = max(0.0, (nx * hx + ny * hy + nz * hz) / hlen)

            n_coarse = value_noise(x * 0.16, y * 0.16, 401)
            n_fine = value_noise(x * 0.52, y * 0.52, 509)
            mica = 1.0 if value_noise(x * 0.85, y * 0.85, 733) > 0.84 else 0.0
            speck = (n_coarse * 0.52 + n_fine * 0.48) - 0.5

            if dist >= 0.935:
                # Crisp dark obsidian bevel edge for sharp contrast on bright ice
                base_r, base_g, base_b = 42.0, 48.0, 54.0
                spec_pow, spec_str = 28.0, 0.25
            elif dist >= 0.775:
                # Bright honed granite striking band
                base_r = 188.0 + speck * 58.0 + mica * 26.0
                base_g = 186.0 + speck * 54.0 + mica * 26.0
                base_b = 182.0 + speck * 50.0 + mica * 24.0
                spec_pow, spec_str = 22.0, 0.24
            elif 0.575 <= dist <= 0.615:
                # Signature subtle Kintsugi gilded brass collar inlay framing the team cap
                base_r, base_g, base_b = 224.0, 184.0, 92.0
                spec_pow, spec_str = 48.0, 0.75
            else:
                # High-gloss polished dark slate-granite shoulder
                base_r = 104.0 + speck * 48.0 + mica * 22.0
                base_g = 110.0 + speck * 46.0 + mica * 22.0
                base_b = 116.0 + speck * 44.0 + mica * 20.0
                spec_pow, spec_str = 56.0, 0.78

            cap_ao = 1.0 - 0.36 * math.exp(-(((dist - 0.56) / 0.045) ** 2))
            band_lip = 1.0 + 0.14 * math.exp(-(((dist - 0.775) / 0.022) ** 2))

            diffuse = (0.38 + 0.74 * ndotl) * cap_ao * band_lip
            spec = (ndoth ** spec_pow) * spec_str * 255.0

            # Cool cyan-white reflected ice bounce light on bottom-right flank
            rim_bounce = max(0.0, (dx * 0.62 + dy * 0.62)) * smoothstep(0.62, 0.95, dist) * 38.0

            rr = base_r * diffuse + spec + rim_bounce * 0.72
            gg = base_g * diffuse + spec + rim_bounce * 0.94
            bb = base_b * diffuse + spec + rim_bounce * 1.08
            px[x, y] = (clamp(rr), clamp(gg), clamp(bb), alpha)

    out_img = img.resize((128, 128), Image.Resampling.LANCZOS)
    out = ASSETS_DIR / "stone-base.png"
    out_img.save(out, "PNG", optimize=True)
    return out


def bake_handle(name: str, cap_rgb: tuple[int, int, int], rim_rgb: tuple[int, int, int], hi_rgb: tuple[int, int, int]) -> Path:
    """
    256x256 supersampled Japanese lacquer cap (~56% stone diameter) + sculpted gooseneck handle -> 128x128 PNG.
    """
    S = 256
    cx = cy = (S - 1) / 2.0
    cap_r = 114.0 * 0.56
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()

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

            if dist > 0.875:
                t = smoothstep(0.875, 0.945, dist)
                r = cr * (1.0 - t) + rr * t
                g = cg * (1.0 - t) + rg * t
                b = cb * (1.0 - t) + rb * t
            else:
                dome = math.sqrt(max(0.05, 1.0 - dist * dist * 0.68))
                gloss = max(0.0, (1.0 - dist * 1.12)) ** 2.4 * 0.40
                groove = 1.0 - 0.16 * math.exp(-(((dist - 0.72) / 0.05) ** 2))
                r = (cr * (0.72 + 0.34 * dome) + (hr - cr) * gloss) * groove
                g = (cg * (0.72 + 0.34 * dome) + (hg - cg) * gloss) * groove
                b = (cb * (0.72 + 0.34 * dome) + (hb - cb) * gloss) * groove
            px[x, y] = (clamp(r), clamp(g), clamp(b), alpha)

    handle_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    hd = ImageDraw.Draw(handle_layer)
    hd.rounded_rectangle((cx - 16, cy - 13 + 7, cx + 68, cy + 13 + 7), radius=12, fill=(8, 10, 14, 145))
    handle_layer = handle_layer.filter(ImageFilter.GaussianBlur(radius=3.8))

    hd2 = ImageDraw.Draw(handle_layer)
    # Gold-trimmed center bolt
    hd2.ellipse((cx - 22, cy - 22, cx + 22, cy + 22), fill=(*rim_rgb, 255))
    hd2.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=(242, 206, 118, 255))
    hd2.ellipse((cx - 10, cy - 10, cx + 10, cy + 10), fill=(*cap_rgb, 255))
    # Sculpted gooseneck grip
    hd2.rounded_rectangle((cx - 12, cy - 13, cx + 66, cy + 13), radius=12, fill=(*rim_rgb, 255))
    hd2.rounded_rectangle((cx - 8, cy - 9, cx + 62, cy + 9), radius=8, fill=(*cap_rgb, 255))
    # High-gloss ivory-gold spine highlight
    hd2.rounded_rectangle((cx + 2, cy - 4.5, cx + 54, cy + 0.5), radius=2, fill=(255, 250, 236, 240))
    hd2.ellipse((cx + 50, cy - 5.5, cx + 61, cy + 5.5), fill=(255, 245, 212, 245))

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
            "deliveryCard": {"x": 42, "y": 608, "width": 268, "height": 114},
            "seamLegend": {"x": 1020, "y": 118, "width": 222, "height": 58},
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
        bake_handle("vermilion", (222, 54, 38), (96, 16, 10), (255, 148, 128)),
        bake_handle("indigo", (28, 82, 152), (10, 30, 62), (124, 184, 252)),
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
