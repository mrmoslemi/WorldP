"""Rebuild Vara 02 in millimetres. Run from build/ after installing requirements."""

from pathlib import Path
import math as m, numpy as np, trimesh as tr, csv, json
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
from shapely.affinity import translate
import ezdxf

P = Path(__file__).resolve().parents[1]


def disc(radius, x=0, y=0):
    return Point(x, y).buffer(radius, quad_segs=48)


def slab(profile, h, z=0):
    assert profile.is_valid
    return tr.creation.extrude_polygon(profile, height=h, engine="earcut").apply_translation(
        [0, 0, z]
    )


def cut(name, profile):
    doc = ezdxf.new("R2010")
    doc.units = 4
    space = doc.modelspace()
    for ring in [profile.exterior, *profile.interiors]:
        space.add_lwpolyline(list(ring.coords)[:-1], close=True)
    doc.saveas(P / "cut" / (name + ".dxf"))


# Involute teeth, module 1, 20 degree, with straight clearance to the root.
def gear(n):
    r = n / 2
    base = r * m.cos(m.radians(20))
    root = r - 1.25

    def inv(q):
        t = m.acos(min(1, base / q))
        return m.tan(t) - t

    pts = []
    for i in range(n):
        for side in (-1, 1):
            steps = [root] + list(np.linspace(max(root, base) + 0.0001, r + 1, 8))
            for q in steps[::-side]:
                alpha = 2 * m.pi * i / n + side * ((m.pi / 4 - 0.045) / r + inv(r) - inv(q))
                pts.append((q * m.cos(alpha), q * m.sin(alpha)))
    return Polygon(pts)


manifest = []


def part(name, mesh, num=1):
    mesh.process(validate=True)
    path = P / "stl" / (name + ".stl")
    mesh.export(path)
    check = tr.load(path)
    assert check.is_volume and check.is_watertight and len(check.split()) == 1, name
    manifest.append(
        [
            name,
            num,
            *map(lambda x: round(float(x), 3), check.extents),
            round(check.volume / 1000, 2),
        ]
    )


def ring(r, d, h):
    return slab(disc(r) - disc(d / 2), h)


def compound(name, n, upper, h, bore):
    wheel = gear(n)
    if n > 60 and n != 180:
        for i in range(6):
            a = m.pi * i / 3
            wheel = wheel - disc(0.145 * n, 0.30 * n * m.sin(a), 0.30 * n * m.cos(a))
    low = slab(wheel, 5)
    body = low
    if upper:
        above = slab(gear(upper), 8.1, 4.9)
        body = tr.boolean.union([low, above])
    elif h > 5:
        body = tr.boolean.union([low, slab(disc(6), h - 4.8, 4.8)])
    body = tr.boolean.difference([body, slab(disc(bore / 2), h + 2, -1)])
    part(name, body)


compound("A20", 20, 0, 30, 6.15)
compound("B100-20", 100, 20, 13, 6.35)
compound("C146-18", 146, 18, 13, 6.35)
compound("D180", 180, 0, 5, 6.35)
part("B-foot", ring(6, 6.6, 1.5))
part("C-foot", ring(6, 6.6, 9.5))
part("D-foot", ring(6, 6.6, 17.5))
part("noon-ring", ring(103, 6.2, 2))
part("thrust", ring(4.5, 6.35, 2))
part("hub", ring(12, 6.3, 6))
part("bridge", ring(12, 6.3, 14))
part("seat", ring(9, 6.2, 27))
part("north-cup", tr.boolean.union([slab(disc(26), 2), slab(disc(26) - disc(22.8), 5, 1)]))
part("level-cup", tr.boolean.union([slab(disc(14), 2), slab(disc(14) - disc(10.3), 4, 1)]))
# Bore gauge to be printed before committing a large gear.
test = box(0, 0, 64, 16)
for j, d in enumerate([6.15, 6.25, 6.35, 6.45, 6.6]):
    test = test - disc(d / 2, 8 + 12 * j, 8)
part("bore-test", slab(test - disc(1.5, 0, 0), 5))
# The slot is 12.35 wide and 3.35 high. Attach the lid after dry fitting.
# Local X across the guide. Local Y along the strip.
for which, depth, height in [("Y", 8, 35.325), ("X", 14, 55.325)]:
    frame = box(-9.5, -depth / 2, 9.5, depth / 2)
    bottom = slab(frame, height)
    ribs = [
        slab(box(a, -depth / 2, b, depth / 2), 3.45, height - 0.1)
        for a, b in [(-9.5, -6.175), (6.175, 9.5)]
    ]
    part("guide-" + which, tr.boolean.union([bottom] + ribs), 2)
    part("lid-" + which, slab(frame, 3), 2)

# Mechanical coupler. Radial through slot clears Ø3 peg at R15.
part("dog", slab((disc(22) - disc(3.1)) - box(9, -2.25, 19, 2.25), 4))
# North is up. Upper cap and lower cap print rim down, with removable support.
t = np.linspace(0, m.pi / 2, 80)
outer = [(80 * m.cos(a), 80 * m.sin(a)) for a in t]
outer[-1] = (0, 80)
inner = [(78.4 * m.cos(a), 78.4 * m.sin(a)) for a in t]
inner[-1] = (0, 78.4)
shell = tr.creation.revolve(outer + inner[::-1] + [outer[0]], sections=192)
part("north-cap", shell.copy())
socket = tr.boolean.union([shell, slab(disc(9), 50, 30)])
socket = tr.boolean.difference([socket, slab(disc(3.12), 83), slab(box(-90, -90, 90, 90), 3, 79)])
part("south-cap", socket)


# Follower centres in cam coordinates, offset inward along the curve normal
# by the 5 mm radius of a 623 bearing. The cam rotates CCW from 1 January (Vara day 287).
def profile(u):
    c, s = np.cos, np.sin
    e = 229.18 * (
        0.000075 + 0.001868 * c(u) - 0.032077 * s(u) - 0.014615 * c(2 * u) - 0.040849 * s(2 * u)
    )
    d = (
        0.006918
        - 0.399912 * c(u)
        + 0.070257 * s(u)
        - 0.006758 * c(2 * u)
        + 0.000907 * s(2 * u)
        - 0.002697 * c(3 * u)
        + 0.00148 * s(3 * u)
    )
    return d, e


circ = 2 * m.pi
for j, name in enumerate(["declination", "equation"]):
    u = np.arange(1460) * circ / 1460
    dec, e = profile(u)
    pitch = (
        55 - 100 * np.sin(dec / 2)
        if j == 0
        else 55 + 80 * m.cos(m.radians(32)) * np.sin(np.radians(e / 4))
    )
    theta = [m.pi / 2, m.pi][j] - u
    x = pitch * np.cos(theta)
    y = pitch * np.sin(theta)
    dx = np.roll(x, -1) - np.roll(x, 1)
    dy = np.roll(y, -1) - np.roll(y, 1)
    f = 5 / np.hypot(dx, dy)
    path = Polygon(np.stack([x + dy * f, y - dx * f], axis=1))
    # One registration hole on the positive X line for both cams
    face = path - disc(3.18) - disc(1.55, 9, 0)
    part(name, slab(face, 6))
    cut(name, face)
    assert path.is_valid and path.exterior.is_simple
    assert min(path.exterior.distance(Point(a, b)) for a, b in zip(x, y)) > 4.999
    assert max(path.exterior.distance(Point(a, b)) for a, b in zip(x, y)) < 5.001
# 3mm studs on trunnions, polished Ø6 main pin, one-sided 100 arm
part("lever", slab(box(-7, -8, 7, 107) - disc(3.1) - disc(1.55, 0, 100), 6))
part("fork", slab(box(-9, -12, 9, 12) - box(-5.12, -9, 5.12, 9), 5))
# Mirror backing. Datum face at 0 in optical coordinates, backing starts
# behind the 2 mm mirror. Axle ears drilled across their 8mm width.
back = slab(box(-28, -40, 28, 40), 4)
for i in [-1, 1]:
    lug = slab(box(i * 20, -8, i * 28, 8), 12)
    bore = (
        tr.creation.cylinder(3.07, 12, sections=64)
        .apply_transform(tr.transformations.rotation_matrix(m.pi / 2, [0, 1, 0]))
        .apply_translation([i * 24, 0, 6])
    )
    back = tr.boolean.union([back, tr.boolean.difference([lug, bore])])
part("silver-cradle", back)
part(
    "bearing-block",
    slab(
        box(-14, -18, 14, 18)
        - disc(9.5)
        - disc(1.7, -8, -14)
        - disc(1.7, 8, -14)
        - disc(1.7, -8, 14)
        - disc(1.7, 8, 14),
        6,
    ),
)


def stock(name, x, y, holes=[], slots=[]):
    profile = box(0, 0, x, y)
    for u, v, d in holes:
        profile = profile - disc(d / 2, u, v)
    for a, b, c, d in slots:
        profile = profile - box(a, b, a + c, b + d)
    cut(name, profile)


ax = m.sqrt(242.45**2 - 210**2)


def post(r, d):
    return [150 + ax * r / 242.45, 130 + 210 * r / 242.45, d]


stock("deck", 400, 540, [post(0, 19), post(60.15, 6.1), post(143.3, 6.1), post(242.45, 6.1)])
stock("floor", 400, 540, [(22, 22, 7), (378, 22, 7), (200, 518, 7)])
stock("hood-top", 196, 230, [(166, 30, 2)])
stock("hood-bottom", 196, 230, [(98, 95, 24)])
stock("hood-south", 190, 177)
stock("hood-side-x2", 230, 177)
stock("hood-north", 190, 177, [], [(25, 56, 140, 96), (80, 164, 30, 12), (114, 167, 17, 7)])
stock("foil", 54, 16, [(27, 8, 0.60)])
stock(
    "trunnion-x2",
    32,
    220,
    [(16, 196, 8), (8, 182, 3.4), (24, 182, 3.4), (8, 210, 3.4), (24, 210, 3.4)],
)
stock("slider-y", 12, 135, [(6, 6, 3.2)])
stock("slider-x", 12, 94, [(6, 6, 3.2)])
with open(P / "print-list.csv", "w") as f:
    w = csv.writer(f)
    w.writerow(["part", "quantity", "X_mm", "Y_mm", "Z_mm", "solid_cm3"])
    for row in manifest:
        if row[0] == "bearing-block":
            row[1] = 2
        w.writerow(row)
print(len(manifest), "watertight volumes")
