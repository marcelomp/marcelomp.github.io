#!/usr/bin/env python3
"""Generate assets/globe.svg: a static orthographic wireframe Earth.

Reads data/globe.json (coastline rings as [lon, lat] pairs) and writes a
single inline-friendly SVG with limb, graticule and land paths. No runtime
JS or canvas: the backdrop animation-free globe is pure SVG + CSS.
Run: python3 scripts/gen-globe-svg.py
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CX = CY = 450.0
R = 427.5
ROT = math.radians(105)  # same initial pose as before (South America centred)
D2R = math.pi / 180


def project(lat, lon):
    l = lon + ROT
    cp = math.cos(lat)
    x = cp * math.sin(l)
    y = math.sin(lat)
    z = cp * math.cos(l)
    return x, y, z


def fmt(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def xy(x, y):
    return f"{fmt(CX + R * x)} {fmt(CY - R * y)}"


def graticule_path():
    out = []
    for lat in range(-75, 76, 15):
        la = lat * D2R
        open_ = False
        for lon in range(0, 361, 4):
            x, y, z = project(la, lon * D2R)
            if z > 0:
                out.append(("L" if open_ else "M") + xy(x, y))
                open_ = True
            else:
                open_ = False
    for lon in range(0, 360, 15):
        lo = lon * D2R
        open_ = False
        for lat in range(-90, 91, 4):
            x, y, z = project(lat * D2R, lo)
            if z > 0:
                out.append(("L" if open_ else "M") + xy(x, y))
                open_ = True
            else:
                open_ = False
    return "".join(out)


def land_path(rings):
    out = []
    for ring in rings:
        pts = [project(p[1] * D2R, p[0] * D2R) for p in ring]
        n = len(pts)
        clip = []
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]
            ain, bin_ = a[2] >= 0, b[2] >= 0
            if ain:
                clip.append(a)
            if ain != bin_:
                t = a[2] / (a[2] - b[2])
                ix = a[0] + (b[0] - a[0]) * t
                iy = a[1] + (b[1] - a[1]) * t
                ln = math.hypot(ix, iy) or 1.0
                clip.append((ix / ln, iy / ln, 0.0))
        if len(clip) < 3:
            continue
        out.append("M" + xy(clip[0][0], clip[0][1]))
        out.extend("L" + xy(p[0], p[1]) for p in clip[1:])
        out.append("Z")
    return "".join(out)


def main():
    data = json.load(open(os.path.join(ROOT, "data", "globe.json")))
    svg = (
        '<svg class="sph" viewBox="0 0 900 900" aria-hidden="true">'
        '<circle class="limb" cx="450" cy="450" r="427.5"/>'
        f'<path class="g" d="{graticule_path()}"/>'
        f'<path class="l" d="{land_path(data["rings"])}"/>'
        "</svg>"
    )
    dst = os.path.join(ROOT, "assets", "globe.svg")
    open(dst, "w").write(svg)
    print(f"wrote {dst} ({len(svg)} bytes)")


if __name__ == "__main__":
    main()
