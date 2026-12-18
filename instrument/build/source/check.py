"""Cross-check gear flanks at assembled centres and annual slide travel."""

import math as m
import numpy as np
from shapely.affinity import rotate, translate
from parts import gear, P, profile, ax

lines = []


def note(t):
    print(t)
    lines.append(t)


for a, b in [(20, 100), (20, 146), (18, 180)]:
    A, B = gear(a), gear(b)
    sep = (a + b) / 2 + 0.15
    gap = m.inf
    for angle in np.linspace(0, 360 / a, 181):
        p = rotate(A, angle, origin=(0, 0))
        q = translate(rotate(B, (180 - angle * a) / b, origin=(0, 0)), sep)
        gap = min(gap, p.distance(q))
        assert not p.intersects(q)
    note(f"{a} to {b} at {sep:.2f} mm, minimum sampled flank gap {gap:.4f} mm, 181 positions")
assert 100 * 146 * 180 == 365 * 20 * 20 * 18
note("Gear reduction exactly 365 to 1, three external meshes reverse direction.")


# Mechanical clearances in the direction of slide travel. This does not
# model shaft flex, real hook shapes, the donor movement or printing errors.
d, e = profile(np.linspace(0, 2 * m.pi, 365 * 12, endpoint=False))
lift = -100 * np.sin(d / 2)
east = -80 * m.cos(m.radians(32)) * np.sin(np.radians(e / 4))
assert max(np.abs(east)) < 5
assert max(np.abs(lift)) < 20.4
# Each guide must support the strip over its full length. The moving cross
# tie on the Y strip must pass between both covers with its own width.
assert (265 + lift - 6 < 308 - 4).all() and (265 + lift + 129 > 366 + 4).all()
assert (336.5 + lift - 3 > 308 + 4).all() and (336.5 + lift + 3 < 366 - 4).all()
assert (ax - 55 + east - 88 < -6 - 7).all() and (ax - 55 + east + 6 > 18 + 7).all()
assert np.abs(100 * (1 - np.cos(d / 2))).max() < 4
assert 104 - (ax - 71 + east.max()) > 48 and 104 - (ax - 71 + east.min()) < 59
assert 84 + lift.min() > 63 and 84 + lift.max() < 105
note("4380 annual samples. Both guide spans, lower tie, spring travel and fork rise checked.")
note(
    f"X shift {east.min():.2f} to {east.max():.2f}, Y shift {lift.min():.2f} to {lift.max():.2f} mm."
)
(P / "checks.txt").write_text("\n".join(lines) + "\n")
