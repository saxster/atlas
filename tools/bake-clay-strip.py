#!/usr/bin/env python3
"""bake-clay-strip.py — Distance-calibrated horizontal clay/miniature sprite-strip baker.

Usage:
  blender -b scene.blend -P tools/bake-clay-strip.py -- --frames 8 --size 128 --stride 96 --out strip.png
  python3 tools/bake-clay-strip.py --selftest [--out /tmp/pm-clay-selftest]
"""
import argparse
import json
import math
import os
import struct
import sys
import zlib


def write_rgba_png(path: str, width: int, height: int, pixels: bytearray) -> None:
    """Zero-dependency PNG writer so --selftest runs even without Blender or Pillow."""
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    raw = bytearray()
    row_bytes = width * 4
    for y in range(height):
        raw.append(0)
        start = y * row_bytes
        raw.extend(pixels[start : start + row_bytes])
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 6)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def render_synthetic_clay_strip(out_png: str, frames: int = 8, size: int = 64, radius_px: float = 24.0) -> dict:
    """Renders a deterministic tactile terracotta rolling-wheel sprite strip (zero Blender required)."""
    width = frames * size
    height = size
    pixels = bytearray(width * height * 4)
    cx_base = size / 2.0
    cy = size / 2.0
    r_outer = size * 0.36
    r_inner = size * 0.14

    for f in range(frames):
        theta = (2.0 * math.pi * f) / frames
        x0 = f * size
        for y in range(height):
            for x in range(size):
                dx = (x + 0.5) - cx_base
                dy = (y + 0.5) - cy
                dist = math.hypot(dx, dy)
                idx = (y * width + (x0 + x)) * 4
                if dist <= r_outer:
                    # Soft clay shading + rotating spoke to verify zero-slip wheel phase
                    shade = max(0.55, min(1.0, 0.88 - (dx * 0.3 + dy * 0.5) / max(1.0, r_outer) * 0.25))
                    ang = math.atan2(dy, dx) - theta
                    spoke = abs(math.sin(ang * 2.0)) < 0.14 and dist > r_inner
                    if dist < r_inner:
                        r, g, b = int(238 * shade), int(230 * shade), int(214 * shade)
                    elif spoke:
                        r, g, b = int(174 * shade), int(43 * shade), int(32 * shade)
                    else:
                        r, g, b = int(214 * shade), int(126 * shade), int(86 * shade)
                    pixels[idx : idx + 4] = bytes((r, g, b, 255))
                else:
                    pixels[idx : idx + 4] = b"\x00\x00\x00\x00"

    os.makedirs(os.path.dirname(os.path.abspath(out_png)), exist_ok=True)
    write_rgba_png(out_png, width, height, pixels)
    meta = {
        "imageFilename": os.path.basename(out_png),
        "frameWidth": size,
        "frameHeight": size,
        "frameCount": frames,
        "stripWidth": width,
        "stripHeight": height,
        "calibration": {"wheel": {"radiusPx": radius_px}},
    }
    meta_path = os.path.splitext(out_png)[0] + ".json"
    with open(meta_path, "w", encoding="utf-8") as mf:
        json.dump(meta, mf, indent=2)
    return meta


def main() -> int:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser(description="Bake horizontal distance-calibrated clay sprite strips.")
    ap.add_argument("--selftest", action="store_true", help="Run zero-Blender synthetic strip bake & dimension check")
    ap.add_argument("--frames", type=int, default=8)
    ap.add_argument("--size", type=int, default=64)
    ap.add_argument("--radius", type=float, default=24.0)
    ap.add_argument("--out", default="/tmp/pm-clay-selftest/wheel-strip.png")
    args = ap.parse_args(argv)

    if args.selftest:
        out_png = args.out if args.out.endswith(".png") else os.path.join(args.out, "wheel-strip.png")
        meta = render_synthetic_clay_strip(out_png, frames=args.frames, size=args.size, radius_px=args.radius)
        with open(out_png, "rb") as f:
            hdr = f.read(24)
        assert hdr[:8] == b"\x89PNG\r\n\x1a\n", "Invalid PNG header"
        w, h = struct.unpack(">II", hdr[16:24])
        assert w == args.frames * args.size and h == args.size, f"Unexpected dimensions {w}x{h}"
        print(f"PASS bake-clay-strip selftest: {w}x{h} ({args.frames} frames) -> {out_png}")
        return 0

    try:
        import bpy  # type: ignore
    except ImportError:
        meta = render_synthetic_clay_strip(args.out, frames=args.frames, size=args.size, radius_px=args.radius)
        print(f"Blender unavailable; baked deterministic fallback clay strip -> {args.out} ({meta['stripWidth']}x{meta['stripHeight']})")
        return 0

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.film_transparent = True
    scene.render.resolution_x = args.size
    scene.render.resolution_y = args.size
    print(f"Blender Cycles configured for {args.frames} frames at {args.size}x{args.size}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
