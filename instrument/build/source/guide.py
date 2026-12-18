"""Generate the Vara II shop book and permanent skins. Dimensions are millimetres."""

from layout import *
from pathlib import Path
import math

X = sqrt(242.45**2 - 210**2)


def caption(x, y, s):
    txt(x, y, s, 8, bold, teal, "m")


def end(y, text):
    assert y >= 35, (y, text[:30])
    note(21, text)
    done()


def coord(x, y, tag):
    circle(x, y, 1, ink, ochre)
    txt(x + 3, y + 1, tag, 9, bold)


def optical(x, z, scale):
    def line2(y, h, Y, H, col=ink, w=0.35):
        seg(x + scale * y, z + scale * h, x + scale * Y, z + scale * H, col, w)

    box(x - 110 * scale, z - 4, 350 * scale, 4, pale, ink)
    box(x - 95 * scale, z + 49 * scale, 230 * scale, 183 * scale, None, teal)
    circle(x, z + 140 * scale, 80 * scale, teal, sea)
    for i in [-1, 0, 1]:
        C.saveState()
        C.translate(x, z + 140 * scale)
        C.rotate(i * 30)
        C.ellipse(-80 * scale, -17 * scale, 80 * scale, 17 * scale, stroke=1, fill=0)
        C.restoreState()
    line2(0, 0, 0, 220)
    line2(201, 232, 219, 310, teal, 2)
    line2(164, 345, 210, 271.22, ochre, 0.85)
    line2(210, 271.22, 67.84, 182.4, ochre, 0.85)
    line2(67.84, 182.4, 0, 140, ochre)
    for y, h, tag in [(0, 140, "G"), (132, 222.48, "P"), (210, 271.22, "M")]:
        coord(x + y * scale, z + h * scale, tag)
    circle(x + 67.84 * scale, z + 182.4 * scale, 1.3, red, ochre)


head(
    "Book of the makers",
    "The Sun Globe of Vara",
    "II     /     One spring, two cams, a moving map and a single sunlit eye",
)
optical(68, 136, 0.318)
txt(150, 225, "M    Mirror", 9, bold, teal)
txt(150, 214, "P     Aperture", 9, bold, teal)
txt(150, 203, "G    Globe centre", 9, bold, teal)
txt(150, 138, "North  >", 9, bold, teal)
txt(15, 124, "MERIDIAN SECTION     /     EQUINOX AT VARA     /     SCHEMATIC", 8, bold, ochre)
end(
    sections(
        [
            (
                "What the traveller does",
                "Keep the clock wound. On firm ground centre the bubble and align the corrected compass. When the pin casts its shadow along the roof line, read the spot through the shaded north window. The Sun itself makes the mark. There is no sight reduction, map change or electrical part.",
            ),
            (
                "Where the design applies",
                "Near local solar noon, 24° to 40° N. Aim for transit. The model was sampled to 20 minutes either side. An off-range spot can look convincing. A moving deck, an unknown compass correction or a stopped clock invalidates the reading.",
            ),
            (
                "Before committing to the build",
                "This is a prototype drawing set. Test the optics first. The clock must pass a load trial and needs a mount matched to its case. No complete instrument has been built or validated. Do not rely on it for navigation.",
            ),
        ],
        113,
    ),
    "Keep the mirror covered during assembly. Never look into the mirror, the hole or the incoming or reflected beam. Examine only the diffuse spot on the shaded globe. Cover the mirror before leaving the instrument.",
)
head(
    "01    /    Feasibility",
    "Prove the light path first",
    "Use the final globe and mirror in a temporary jig. These are then installed in the one case.",
)
optical(55, 158, 0.25)
txt(125, 215, "M    (0, 210, 271.22)", 10, bold, teal)
txt(125, 204, "P     (0, 132, 222.48)", 10, bold, teal)
txt(125, 193, "G    (0, 0, 140)", 10, bold, teal)
txt(125, 180, "x east    y north    z up", 9, bold, ochre)
end(
    sections(
        [
            (
                "01     Establish a common datum",
                "All lengths in mm. Mark spindle A on a flat board. Hold a matte white Ø160 ball at G. Use a straightedge, square and height gauge. Blacken a cardboard hood, set its pierced wall at y = 132 and support the mirror by the edges. Give the 80 mm length a slope of 77° rising north.",
            ),
            (
                "02     Rehearse the centre ray indoors",
                "Place a small bare light source along the line south and above M, at 58° elevation. A 1 mm source 2 m away makes a useful test. Aim by dimensions. Place it 1059.84 south and 1696.10 above M. The ray from the middle should meet the ball at (0, 67.84, 182.39). Inspect the map in deep shade.",
            ),
            (
                "03     Test both directions",
                "With the source covered, raise the mirror slope 1°. At the same source position the mark should move by roughly 2.6 mm along the surface. Return to the first stop. Move the eye 2 mm east, keeping its height. The mark should move east by about 2 mm.",
            ),
            (
                "04     Check the real Sun before buying a clock",
                "With the final hood and foil fitted, try a clear day at a known station in the belt. Mount the indexed cams for that day as on the following pages. Shade the window. At the roof line crossing check for a distinct solar disc and note the width. A fuzzy patch much over 2 mm calls for a cleaner hole or better shade.",
            ),
        ],
        145,
    ),
    "Suggested acceptance targets throughout are engineering goals. Failure at a stage is a reason to fix that stage before cutting more stock. None of the numerical checks certifies optical brightness.",
)
head(
    "02    /    Inventory",
    "Gather the stock",
    "Nominal finished sizes. Order the glass finished, with safe edges. Fit dimensions override raw printer output.",
)
data = [
    ("Birch ply", "2", "400 × 540 × 12, flat to 0.3 across the deck"),
    ("Black ply", "1 set", "3 thick, 196 × 230 twice, 230 × 177 twice, 190 × 177 twice"),
    ("Trunnions", "2", "Hardwood 32 × 220 × 10, paired drill pattern in DXF"),
    ("Bridge", "1 + 2", "112 × 32 × 8, feet 11 × 7 × 67.22, hard maple"),
    ("Columns", "4 + 4", "Ø20 × 140 case, Ø10 × 49 hood with 21 × 10 × 3 tabs"),
    ("Feet", "3", "M6 × 40 brass adjusters, threaded bushes, pads, locknuts"),
    ("Mirror", "1", "Front surface 40 × 80 × 2, glass, opaque protective cover"),
    ("Stop", "1", "Black brass 54 × 16 × 0.05, Ø0.60, flat and burr free"),
    ("Axles", "6", "Ø6 ground rod, cut 132, 30, 38, 77, 41 and 102"),
    ("Radial bearings", "4 + 3", "626, 6 × 19 × 6 and 623, 3 × 10 × 4, low drag"),
    ("Thrust washers", "3", "PTFE Ø12 / 6.3 × 0.5. Add 3 split Ø6 shaft collars"),
    ("Roller hardware", "3", "Ø3 shoulder screws, 4 smooth length, M3 retainers, shims"),
    ("Slides", "2", "Brass flat 12 × 3, lengths 135 and 94. Polish both edges"),
    ("Guides", "4", "Printed with dry liners. Two light extension springs"),
    ("Link stock", "1 set", "8 × 8, 5 × 6 and 6 × 6 aluminium or hardwood, page 9"),
    ("Direction", "1 each", "Sealed compass <= Ø45 and bull’s-eye level <= Ø20"),
    ("Roof pin", "1", "Ø2 × 73 brass. Expose 70 above the finished roof"),
    ("Clock", "1", "Wind-up, 24 h clockwise output, balanced for dial up"),
    ("Coupling", "1", "Brass drive peg Ø3 × 12 exposed at 15 radius, carrier Ø56"),
    ("Skins", "6 sheets", "A4 matte 60 to 80 gsm, thin paste, dry flat before trimming"),
    ("Finishing", "1 set", "M3 brass fasteners, shims, PVA, compatible epoxy, matte black"),
    ("Shade", "1", "Black opaque cotton 230 × 200 with a stiff upper hem"),
]
y = table(244, ["Item", "Qty", "Specification"], data, [40, 21, 119], 7.2, 8.35)
end(
    sections(
        [
            (
                "Small tools",
                "Use calipers, square, drill press, reamers, height gauge, protractor, fine files, low-range force gauge and a dial indicator. Fit guide liners, retaining hardware and fasteners to measured stock. Buy sealed capsules. No mixing or filling of liquids is required.",
            )
        ],
        y - 9,
    ),
    "Use nonmagnetic hardware near the compass. Check the complete assembly against a surveyed meridian. A bearing, spring barrel or hidden steel screw can shift the local needle.",
)
head(
    "03    /    Printing",
    "A proof before the wheel",
    "STL coordinates in mm. The three columns give the bounding dimensions in the print orientation.",
)
with open("print-list.csv") as f:
    rows = list(csv.reader(f))[1:]
y = table(
    244,
    ["Solid", "Copies", "X", "Y", "Z", "Net cm³ each"],
    rows,
    [55, 19, 25, 25, 25, 31],
    5.02,
    8.05,
)
end(
    sections(
        [
            (
                "05     Print the bore coupon and measure",
                "Cut corner at lower left. Holes from left are 6.15, 6.25, 6.35, 6.45 and 6.60. Select horizontal compensation from the actual rod. Finish moving bores to 6.15 to 6.25 for Ø6. Close excessive play with a bonded sleeve. Keep the rod perpendicular.",
            ),
            (
                "06     Print on a flat bed",
                "Allow 220 × 220 usable. Start with PETG, 0.4 nozzle, 0.15 layers, four perimeters and 30% infill. Use finer teeth if needed. Print gears flat, caps rim down. Support the internal socket and crown, then remove all supports. Keep rims flat and dress the seams.",
            ),
        ],
        y - 6,
    ),
    "A 0.14 mm nominal mesh gap leaves little allowance for distortion. Measure test pairs. If they bind, finish the flanks or machine them. Thermal creep in sunlight and printer shrinkage require actual tests.",
)
head(
    "04    /    The foundation",
    "Cut the two boards",
    "Deck plan seen from above. North is up. CAD profiles are nominal edges. Apply the cutter compensation outside.",
)
x, y, s = 17, 106, 0.25


def px(a):
    return x + (a + 150) * s


def py(a):
    return y + (a + 130) * s


box(x, y, 400 * s, 540 * s, paper, ink)
for a in (-140, 240):
    for b in (-120, 400):
        circle(px(a), py(b), 10 * s, teal, sea)
for r, label, R in [(0, "A", 103), (60.15, "B", 51), (143.30, "C", 74), (242.45, "D", 91)]:
    a = X * r / 242.45
    b = 210 * r / 242.45
    circle(px(a), py(b), s * R, line)
    coord(px(a), py(b), label)
box(px(-98), py(-95), 196 * s, 230 * s, None, ochre)
for a, b in [(-98, 294), (-56, 294)]:
    circle(px(a), py(b), (26 if a == -98 else 14) * s, ink, sea)
seg(px(0), py(0), px(X), py(210), ochre)
for a, b in [(-111, -85), (-111, 125), (111, -85), (111, 0)]:
    circle(px(a), py(b), 1, red, ochre)
caption(67, 100, "400 east × 540 north    /    1 to 4")
for i, line1 in enumerate(
    [
        "FROM SPINDLE A",
        "A      0.00, 0.00",
        "B      30.06, 52.10",
        "C      71.62, 124.12",
        "D      121.17, 210.00",
        "SW    -150, -130",
        "NE    250, 410",
        "",
        "AXIS HEIGHTS",
        "Upper deck top      0",
        "Deck underside    -12",
        "Lower top            -152",
        "Lower base          -164",
        "",
        "All three posts are fixed.",
        "Only A turns in the board.",
    ]
):
    txt(126, 237 - i * 8, line1, 9, bold if i in (0, 8) else reg, teal if i in (0, 8) else ink)
end(
    sections(
        [
            (
                "07     Cut, seal, mark",
                "Start deck.dxf and floor.dxf at the southwest corner. Add 150 to x and 130 to y for measurements from that corner. Aim for ±0.05 on spindle spacing. Seal both sides equally. Bore A Ø19 square, then seat the two 626 bearings flush on opposite sides without squeezing the races.",
            ),
            (
                "08     Stand the case",
                "Centre columns at x = -140 and 240, y = -120 and 400. Bond and screw through from each face. Fit levelling bushes at the three Ø7 floor pilots, opening to the bush maker’s diameter. Leave the sides clear for winding. Bond the B, C and D posts through the deck with tops at 18, 26 and 65.",
            ),
        ],
        89,
    ),
    "Before bonding posts, dry-fit the wheels at the next page’s heights. Check for perpendicular axes, no tooth-tip rub and free movement throughout the year. Keep D removable until the stack is complete.",
)
head(
    "05    /    The train",
    "Build from the deck upwards",
    "Elevation along A to D. Horizontal and vertical scales differ. Read heights from the finished deck.",
)


def stack(r, width, z, h, col):
    box(42 + (r - width / 2) * 0.43, 170 + z * 1.07, width * 0.43, h * 1.07, col, ink, 0.2)


box(16, 163, 177, 7, pale, ink)
for r, top, t in [(0, 67, "A"), (60.15, 18, "B"), (143.30, 26, "C"), (242.45, 65, "D")]:
    stack(r, 6, 0, top, ink)
    caption(42 + 0.43 * r, 248, t)
for r, w, z, h, k in [
    (0, 9, 0, 2, sea),
    (0, 20, 2, 5, gold),
    (0, 12, 7, 25, gold),
    (0, 104, 32, 2, teal),
    (0, 18, 34, 27, gold),
    (60.15, 12, 0, 2, sea),
    (60.15, 100, 2, 5, teal),
    (60.15, 20, 7, 8, teal),
    (143.3, 12, 0, 10, sea),
    (143.3, 146, 10, 5, gold),
    (143.3, 18, 15, 8, gold),
    (242.45, 12, 0, 18, sea),
    (242.45, 180, 18, 5, teal),
    (242.45, 24, 23, 6, gold),
    (242.45, 110, 29, 6, gold),
    (242.45, 24, 35, 14, gold),
    (242.45, 100, 49, 6, teal),
]:
    stack(r, w, z, h, k)
caption(105, 157, "Daily disc shortened in this view    /    Cam widths vary with season")
y = table(
    148,
    ["Axis", "Lower wheel", "Above it", "Pitch centres from A"],
    [
        ("A", "20 at z 2 to 7", "Hub to 32, disc 32 to 34", "0"),
        ("B", "100 at 2 to 7", "20 at 7 to 15", "60.15"),
        ("C", "146 at 10 to 15", "18 at 15 to 23", "143.30"),
        ("D", "180 at 18 to 23", "Hub 23 to 29", "242.45"),
    ],
    [21, 47, 63, 49],
)
end(
    sections(
        [
            (
                "09     The daily shaft",
                "Centre the 132 long axle from z -32 to 100. Fit thrust against the inner race. Bond A20 and the daily disc square to the shaft, then add seat from z 34 to 61. Use a removable clamp until all sight tests pass. Fit dog below from -31 to -27. Retain the shaft axially without preload.",
            ),
            (
                "10     The year",
                "Fit each named foot and a 0.5 washer before its matching wheel. Add the B and C compounds small gear up. Retain with thin collars or end washers leaving 0.2 axial play. Fit D with the cams on page 8. Mesh a tooth with a gap at each pair. The ratios multiply to 5 × 7.3 × 10 = 365.",
            ),
        ],
        y - 7,
    ),
    "All profiles are 20° involutes, module 1. Each centre distance has 0.15 extra clearance. Mark the 20-tooth driver and turn it clockwise, viewed from the north pole. D must advance counterclockwise.",
)
head(
    "06    /    The silver",
    "Hang the mirror on its face",
    "View from the south. The east shaft runs past the right tower to the crank. Protect the coating during assembly.",
)


def glassview(x, z, s):
    def block(u, v, w, h, k):
        box(x + u * s, z + v * s, w * s, h * s, k, ink)

    block(-56, 67.22, 112, 8, gold)
    for u in (-52.5, 4.5):
        block(u, 0, 11, 67.22, teal)
    for u in (-51, 41):
        block(u, 75.22, 10, 220, pale)
    for u in (-57, 51):
        block(u, 253.22, 6, 36, ochre)
    block(-61, 268.22, 184, 6, gold)
    block(-28, 231.22, 56, 80, teal)
    block(-20, 231.22, 40, 80, sea)
    block(X - 11, 164.22, 6, 115, gold)
    block(X - 5, 166.22, 10, 10, ochre)
    seg(x - 70 * s, z + 271.22 * s, x + 142 * s, z + 271.22 * s, ochre)


glassview(46, 125, 0.36)
for i, t in enumerate(
    [
        "BRIDGE",
        "z 67.22 to 75.22",
        "",
        "BEARINGS",
        "x = -54 and +54",
        "y = 210, z = 271.22",
        "",
        "MIRROR",
        "Reflective face south",
        "Width 40, length 80",
        "",
        "ARM",
        "100 between pins",
    ]
):
    txt(
        114,
        232 - i * 8,
        t,
        9,
        bold if i in (0, 3, 7, 11) else reg,
        teal if i in (0, 3, 7, 11) else ink,
    )
end(
    sections(
        [
            (
                "11     Raise the bridge",
                "Centre the bridge over (0, 210). Its narrow feet sit at (-47, 195) and (10, 195), clear of the wheels. Centre towers at x ±46 and y 210. Clamp the two blanks together and drill from the bottom datum. Screw the bearing blocks to the outside faces and seat 626 bearings flush.",
            ),
            (
                "12     Mount the glass",
                "From the back of the cradle, the pivot is 6 forward. Seat the 2 thick mirror on the 4 thick web. Dress the side cheeks to slip. Use tiny pads of mirror-safe adhesive on the back, outside the optical area. Do not bend the glass. Fit two coaxial Ø6 stubs ending at x ±20, extending west to -61 and east to 122.",
            ),
            (
                "13     Time the arm",
                "With mirror covered and slope 77° rising north, set the lever vertical at x 110.17 to 116.17. Put the Ø10 roller on its eastern face, centred at x 121.17 with spacers. Its axis must now be at y 210, z 171.22. Pin the arm to the rod only after checking both extremes.",
            ),
        ],
        113,
    ),
    "Keep the axle in the plane of the coating and the face square across the width. Target slope error below 0.1°. Reflection doubles a mirror angle error. Check that the swing clears both towers.",
)
head(
    "07    /    The calendar",
    "Index both cams as one",
    "Looking down from above. Both rollers are 10 mm in diameter. All bearings turn freely.",
)
for k, name in enumerate(["declination", "equation"]):
    import ezdxf

    x = 59 + 91 * k
    z = 195
    s = 0.55
    doc = ezdxf.readfile("cut/" + name + ".dxf")
    path = C.beginPath()
    for i, (a, b) in enumerate(next(iter(doc.modelspace())).get_points("xy")):
        (path.moveTo if i == 0 else path.lineTo)(x + a * s, z + b * s)
    path.close()
    stroke(teal, 0.5)
    fill(sea)
    C.drawPath(path, stroke=1, fill=1)
    seg(x - 38, z, x + 38, z)
    seg(x, z - 35, x, z + 47)
    circle(x, z, 1.74, ink, paper)
    circle(x + 9 * s, z, 0.85, red, ochre)
    if k == 0:
        circle(x, z + 75 * s, 5 * s, ink, gold)
    else:
        circle(x - 54.14 * s, z, 5 * s, ink, gold)
    caption(x, 151, ["DECLINATION   /   z 29 to 35", "EQUATION   /   z 49 to 55"][k])
end(
    sections(
        [
            (
                "14     Register the year",
                "Fit hub, declination, bridge and equation on a straight Ø6 mandrel above D180. The hub is 6 high, the bridge 14. Keep the two 3.1 holes on the same outward radius, 9 from the centre. Sight each against an external fence before bonding. Remove the mandrel before the adhesive traps it.",
            ),
            (
                "15     Start the scale",
                "Align the red day 287 tick with the two small holes. This radius marks 1 January. Day numbers increase clockwise under the fixed pointer at (205.17, 210, 26). At commissioning rotate the whole train to the known day, taking up play in the working direction. Secure D with 0.2 end float.",
            ),
            (
                "16     Verify the shapes",
                "The lower roller runs on the north side. Its centre distance is 55 - 100 sin(d/2) for solar declination d. The western upper roller runs at 55 + 80 cos(32°) sin(E/4°), where E is the solar time correction in minutes and the angle is E/4 degrees. Each surface is the normal offset of that path by 5.",
            ),
            (
                "17     Check day 287",
                "At the east registration mark the lower roller axis should be near y 285 and the upper near x 67.0. Lift both rollers away before disassembly. Keep grease and sanding dust off the running faces.",
            ),
        ],
        139,
    ),
    "The working year is exactly 365 mean days. The calendar runs continuously. At a leap day or after accumulated drift, re-index at a known noon. Never force the movement backwards.",
)
head(
    "08    /    The slides",
    "Carry the two motions",
    "Cut the two slider DXFs from 3 mm brass. Screw centres are 6 from the driving ends. Dimensions at neutral.",
)
for x, header, rows in [
    (
        15,
        "NORTH FOLLOWER",
        [
            "Lower cam at z 32",
            "Bearing (121.17, 265, 32)",
            "Arm moves about ±20.4",
            "Guides y 308 and 366",
            "Lift at (137.17, 336.5)",
            "Fork (121.17, 210, 171.22)",
        ],
    ),
    (
        107,
        "WEST FOLLOWER",
        [
            "Upper cam at z 52",
            "Bearing (66.17, 210, 52)",
            "Arm moves under ±5",
            "Guides x -6 and 18",
            "Lift at (50.17, 174)",
            "Eye (0, 132, 222.48)",
        ],
    ),
]:
    box(x, 187, 88, 60, pale)
    txt(x + 4, 239, header, 9, bold, teal)
    for i, t in enumerate(rows):
        txt(x + 4, 231 - 7 * i, t, 9, reg)
end(
    sections(
        [
            (
                "18     Make four guides",
                "Print two guide-Y bodies for north motion and two guide-X for west. Align each channel along its strip. Polish the 12.35 × 3.35 channels. Shim the liners for free motion. Bond the matching 3 thick lids after the first dry run. Keep adhesive off the sliding face.",
            ),
            (
                "19     Mount the rollers",
                "Fit 623 bearings under the slides using the Ø3 shoulders, 1.5 spacers and slim retainers. The 135 strip runs north, the 94 strip west. The strip centres are at z 37 and 57. Fit both return springs as shown on the linkage sheet. Keep each pull parallel to travel towards D.",
            ),
            (
                "20     Lift the north motion",
                "Use two lateral ties 21 × 6 × 4 centred 9 east of the slide centre at y 336.5, z 39 and 171.22. Join their ends with an 8 × 8 × 135 upright 16 east of the slide. Return south at x 121.17 along a 5 × 6 × 120 bar centred at y 276.5 and z 171.22. Fit the fork vertically at its south end. Keep the 18 long slot upright.",
            ),
            (
                "21     Lift the west motion",
                "From 16 west of the roller centre take a 6 × 5 × 40 tie south at z 59. Add a 6 × 6 × 164 upright at y 174. Run a 6 × 5 × 41 tie south to y 133.5 at eye height. Fit a 25 × 3 × 5 crosspiece at y 137 from x 25.67 to 50.67. Connect to the eye tab with a Ø3 pin through the small side slot.",
            ),
            (
                "22     Cycle both cams",
                "Use light stock and gusset the elbows. Start with about 0.1 N preload. Adjust until both rollers remain seated coming down the lobes. Remove burrs and bind before increasing spring force. Check the fork roller rises freely by 2.1 inside its slot. Measure the actual lost motion and torque.",
            ),
        ],
        177,
    ),
    "The linkage dimensions are fabrication targets. Fit springs, shims and connections on the bench. Sweep 365 turns by hand with the clock disconnected. Stop at any contact or loss of roller pressure.",
)
head(
    "09    /    The eye",
    "Make the dark house",
    "North wall shown from inside the box. Its lower edge is z 52. The dimensions below are from its west edge.",
)
box(19.5, 121, 99.75, 92.925, pale, ink)
box(19.5 + 25 * 0.525, 121 + 56 * 0.525, 140 * 0.525, 96 * 0.525, sea, teal)
box(19.5 + 80 * 0.525, 121 + 164 * 0.525, 30 * 0.525, 12 * 0.525, paper, ink)
box(19.5 + 114 * 0.525, 121 + 167 * 0.525, 17 * 0.525, 7 * 0.525, paper, ink)
circle(19.5 + 95 * 0.525, 121 + 170.48 * 0.525, 0.45, ochre, ochre)
caption(69, 174, "140 × 96")
for i, t in enumerate(
    [
        "WALL  190 × 177",
        "Window at 25, 56",
        "Eye slot at 80, 164",
        "30 × 12",
        "Pin slot at 114, 167",
        "17 × 7",
        "",
        "FOIL   54 × 16",
        "Eye at 27, 8",
        "Nominal hole Ø0.60",
        "Travel about ±5",
    ]
):
    txt(126, 211 - i * 8, t, 9, bold if i in (0, 7) else reg, teal if i in (0, 7) else ink)
caption(69, 226, "SOUTH VIEW   /   x grows towards the right")
end(
    sections(
        [
            (
                "23     Form the case",
                "Place the bottom panel from x -98 to 98 and y -95 to 135, underside at z 49. Join the full length sides to the two inset end walls. Fit a removable roof from z 229 to 232. Blacken all inside surfaces. Set the north wall’s inside plane at y 132.",
            ),
            (
                "24     Fit the eye",
                "Use a clean optical stop or pierce the foil against flat backing, deburr and gauge under magnification. Slide in two dark 78 long channels on the inside. Centre the hole at z 222.48. Fit a black 30 × 14 tab centred 27 east of the hole to cover the pin slot. Check for light leaks over the full stroke.",
            ),
            (
                "25     Install the roof and shade",
                "Support the box on tabbed posts at (-111, -85), (-111, 125), (111, -85) and (111, 0). Centre its Ø24 floor opening on A. Fix the roof pin at (68, -65) and draw its north line 188 long. Shade the window with the cloth below z 207. Leave the entire incident and reflected path clear.",
            ),
        ],
        115,
    ),
    "A cover over the mirror is the shutter. A light trap around the window improves contrast. Keep observers to the side and below the aperture. Never sight up from inside the house.",
)
head(
    "10    /    The map",
    "Clothe the world",
    "Build up from the open case. Dry-fit the globe before placing the roof. Keep the lower socket in line with A.",
)
circle(59, 201, 38, teal, sea)
for i in [-2, -1, 0, 1, 2]:
    C.ellipse(59 - 38 * cos(i * 0.55), 201 - 4 + i * 14, 59 + 38 * cos(i * 0.55), 201 + 4 + i * 14)
    if i > 0:
        C.ellipse(59 - i * 13, 163, 59 + i * 13, 239)
box(54.5, 150, 9, 13, gold, ink)
seg(59, 145, 59, 245, ochre)
circle(56, 224, 1.3, red, ochre)
for i, t in enumerate(
    [
        "GLOBE AXIS",
        "North pole           z 220",
        "Equator               z 140",
        "Lower seat            z 61",
        "Shaft top            z 100",
        "",
        "NORTH WINDOW",
        "East to the left",
        "West to the right",
        "Vara   32° N, 54° E",
    ]
):
    txt(118, 232 - i * 8, t, 9, bold if i in (0, 6) else reg, teal if i in (0, 6) else ink)
end(
    sections(
        [
            (
                "26     Bond the shells",
                "Sand the rims on a flat plate. Assemble the caps with the socket below. Use three small alignment tabs inside the seam and avoid heavy patches. Check the outside diameter and equator runout, aiming for <=0.3. Apply a light matte undercoat.",
            ),
            (
                "27     Prepare the gores",
                "Print the last three sheets at 100%. Each equatorial width should be 20.94. Trim just inside the outlines. Mark the equator and divide it into 24 equal arcs. Begin with the 52.5° strip. The Vara meridian crosses the equator 2.09 left of its centre, towards 60° E.",
            ),
            (
                "28     Wrap the permanent map",
                "Place each north tip up. From any strip, its right neighbour has a centre longitude 15° smaller. Match the grid at the equator first, then smooth the strips towards the poles with little paste. Trim at the lower socket. Butt seams. Correct any accumulated drift before the last quarter.",
            ),
            (
                "29     Fit the daily index",
                "Mount the sphere above the hood floor on seat. Keep the globe adjustable about the vertical shaft for initial commissioning. Apply the daily ring in halves. Its fixed red pointer sits at x -97, y 0 above the edge. Numbers increase counterclockwise on the moving ring.",
            ),
        ],
        141,
    ),
    "The artwork is intentionally reversed for one mirror. Longitude values are signed east and latitudes signed north. Cross-check the printed grid against the coastlines and red Vara seed before gluing.",
)
head(
    "11    /    The movement",
    "Qualify the wound clock",
    "The movement is a purchased component. Check its output direction, mounting orientation, rated torque and winding access.",
)
box(22, 225, 68, 6, pale, ink)
box(54.5, 211, 3, 28, ink)
box(45, 211.5, 22, 2, gold, ink)
box(62.75, 208.5, 1.5, 6, teal, ink)
box(42, 205.5, 28, 3, teal, ink)
box(23.5, 151, 65, 54.5, pale, ink)
box(20, 145, 72, 6, gold, ink)
caption(56, 177, "MOVEMENT ENVELOPE")
for i, t in enumerate(
    [
        "DRIVE INTERFACE",
        "Deck top        0",
        "Dog        -31 to -27",
        "Peg tip          -25",
        "Plate top       -37",
        "Max radius     65",
        "Floor top      -152",
        "",
        "HEIGHT BUDGET",
        "115 including mount",
    ]
):
    txt(108, 232 - i * 8, t, 9, bold if i in (0, 8) else reg, teal if i in (0, 8) else ink)
end(
    sections(
        [
            (
                "30     Measure the resistance",
                "Before coupling, wind a thread round a temporary Ø40 drum on A. Pull tangentially with a force gauge. Record the highest force to start and sustain travel through the year in the normal direction, including cam rises. Torque in N mm is 20 times force in N. Repeat cold and warm.",
            ),
            (
                "31     Select after the trial",
                "Specify a wind-up chart drive, clockwise once per 24 hours viewed from above, rated dial up. See START-HERE for a sourcing lead. Require usable torque of at least three times your peak at the weakest permitted wind. A 0.10 N pull for example needs a drive rated at least 6 N mm. Verify with its supplier.",
            ),
            (
                "32     Make the bracket to the donor",
                "Measure H from the actual mounting surface to the carrier top. Machine a riser 115 - H high, drill the measured case pattern, keep the winder clear. If H exceeds 115, change the pillars and recheck all clearances. Keep the shaft centres within 0.15. Put the peg at radius 15 in the 4.5 slot.",
            ),
            (
                "33     Prove the clock",
                "Test under full load for 72 h or longer, winding as required. Check at several cam positions. Aim for under 30 seconds accumulated error in a day. Reject sticking, peg lift, lost roller contact or skips. Preload the dog on its driving flank before setting noon.",
            ),
        ],
        141,
    ),
    "There is no verified universal clock or bracket in the kit. The drum in the model reserves space. A failed torque or time trial means the automatic instrument is unfinished. Never force or open a wound barrel.",
)
head(
    "12    /    The first noon",
    "Bring the instrument to life",
    "Initial commissioning at Vara, 54° east and 32° north. Day 1 is Nowruz (21 March on this 365-day dial).",
)
end(
    sections(
        [
            (
                "34     Calibrate the level",
                "Put the compass cup at (-98, 294), the level cup at (-56, 294). Hold the sealed level in place with shims. Use a reference surface and reverse the case through 180°. Remove half the discrepancy with shims and half with the feet. Repeat, then secure the capsule.",
            ),
            (
                "35     Correct the needle",
                "Aim the case along a known true meridian with the clock installed. Mark the north end of the needle on its rim. Check again at several headings, with the drive wound and run down. If the reading varies, replace nearby iron or relocate the cup. A correction belongs to its magnetic locality.",
            ),
            (
                "36     Set the day",
                "With the clock free of the dog, wind the spring. Turn A clockwise until the chosen day division reaches the east year index. Check both followers are seated. Phase the mounting of the carrier to meet the driven face of the slot without backing off the train.",
            ),
            (
                "37     Capture the founding noon",
                "Level and face true north. As the roof shadow follows the line, mark the daily zero beneath the west pointer. Record the centre of the projected light relative to the grid. Cover the mirror before reaching inside. Rotate the globe by the longitude difference to place Vara at the recorded mark.",
            ),
            (
                "38     Verify before locking",
                "Check the latitude now reads 32° within the measured spot. Correct the mirror zero if needed. Secure the ring and globe. Repeat at the next transit. Zero is tied to the founding instant. The clock thereafter runs uniformly, even as the true solar noon moves.",
            ),
            (
                "39     Take a sight",
                "On still ground centre the bubble and align the corrected needle. Recheck level. Uncover the mirror and wait for the roof pin shadow to run north. View the diffuse mark from the shaded north side. Read its centre on the painted map. Replace the cover and keep the movement wound.",
            ),
            (
                "40     Record an independent trial",
                "Repeat at a second surveyed site in the belt. Record site, day, heading, clock error, measured spot diameter and centre. A known longitude and a known latitude test different parts of the mechanism. Repeat at a different season before interpreting a successful result.",
            ),
        ]
    ),
    "Without a local correction, the compass alone cannot guarantee true north. At a new magnetic variation, re-establish the index. If the clock stops or the date is lost, the light cannot restore both by itself.",
)
head(
    "13    /    The geometry",
    "Where the light falls",
    "A forward calculation of the chief ray. The clock and incident ray are the only inputs to the physical projection.",
)
end(
    sections(
        [
            (
                "Orientation",
                "Let d be the Sun’s declination and E the equation of time in minutes. The annual profiles use the fractional-year series from NOAA. The lower lever travels -100 sin(d/2) north from neutral. Its vertical fork gives a mirror slope b = 77° - d/2. The eye moves by x = -80 cos(32°) sin((E/4)°).",
            ),
            (
                "The meridian ray",
                "At noon on latitude f in our belt, altitude h = 90° - f + d. A ray travelling north and down reflects at an angle 2b + h from north in the vertical plane. At latitude 32° this gives 212°, directed south and down at 32°. The line through the eye then meets the globe near its 32° parallel.",
            ),
            (
                "The general ray",
                "Use azimuth a clockwise from north. In east, north, up coordinates the incident unit vector is i = (-cos h sin a, -cos h cos a, -sin h). With normal n = (0, -sin b, cos b), the reflected direction is v = i - 2(i dot n)n. Find the point on the mirror by tracing from P back along v until its plane is reached.",
            ),
            (
                "The first intersection",
                "Reject a back hit, clipped mirror or blocked sky. Let q = P - G, k = q dot v and F = k² - q dot q + 80². Require k < 0 and F >= 0. The near hit is P + (-k - sqrt(F))v. Subtract G to obtain (X, Y, Z). Latitude reads asin(Z / 80). East longitude is 54° + atan2(X, Y) - m, wrapped into one turn.",
            ),
            (
                "Why the mirror reverses the map",
                "Here m is the mean rotation since mean Vara noon, 15° per hour. Setting the painted meridian under the light at first transit establishes its offset from the independent daily scale. The positive X side of the illuminated face carries increasing east longitude. Seen from the north window this is left.",
            ),
            (
                "Why it is approximate",
                "At zero eye shift and local noon, put u = f - 32°. The latitude error is asin([132 / (80 cos 32°)] sin u) - 2u on the near branch. The coefficient is about 1.946, close to the ideal small-angle value 2. Away from the meridian, east and vertical motion couple. A single reflected ray cannot correct the whole sky.",
            ),
        ]
    ),
    "For the full cam series see source/parts.py, function profile. The check holds the Sun at a point. Refraction, surface errors, manufacturing drift, map stretch and the actual solar disc broaden the results.",
)
head(
    "14    /    The trials",
    "Know the limits of a sight",
    "These values describe an ideal numerical sweep. No measurement of a built unit is claimed.",
)
table(
    244,
    ["Test", "Conditions or result"],
    [
        ("Campaign", "365 days × 17 latitudes × 21 hour angles"),
        ("Window", "24° to 40° N in 1° steps, hour angle -5° to 5° in 0.5° steps"),
        ("Chief rays reaching sphere", "130,305 of 130,305"),
        ("Median / worst miss", "0.266° / 1.397° of great-circle angle"),
        ("Worst at transit", "0.473° rounded up, about 53 km on Earth"),
        ("Mirror half spans required", "13.72 × 30.37, available 20 × 40"),
        ("Stop to map", "75.65 to 78.28"),
        ("Gear samples", "181 positions per pair, minimum ideal gap over 0.136"),
    ],
    [57, 123],
    7.2,
    8.7,
)
y = sections(
    [
        (
            "The size of the patch",
            "The Sun spans roughly 0.53°. Across a 76 mm throw this alone gives a patch around 0.70 mm wide. A 0.60 mm hole broadens it further. One degree on the equator is 1.40 mm. The median numerical error is smaller than the likely spot. A 1.4° miss is roughly 156 km.",
        ),
        (
            "Diagnose by the direction of error",
            "A minute fast gives about 0.25° westward error. For a persistent latitude bias, inspect the level, mirror zero and hole height. For an east-west bias inspect heading, backlash, clock and the upper slide. For a double spot inspect mirror quality and light leaks.",
        ),
        (
            "What this instrument cannot decide",
            "One timed Sun direction can admit two latitudes and longitudes. The design restricts its field, with best results at the meridian. A spot alone does not establish that the station lies in the belt. Near the zenith the pin shadow may be too short to judge. At night or under cloud there is no sight.",
        ),
    ],
    169,
)
for i, (t, url) in enumerate(
    [
        (
            "Solar series   /   NOAA Global Monitoring Laboratory",
            "https://gml.noaa.gov/grad/solcalc/solareqns.PDF",
        ),
        (
            "Coastlines   /   Natural Earth, 1:110m land",
            "https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/",
        ),
        (
            "Indirect viewing   /   NASA solar safety",
            "https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/safety/",
        ),
    ]
):
    b = 62 - 8 * i
    txt(15, b, t, 9, bold, teal)
    txt(192, b, "Open source  >", 8, reg, ochre, "r")
    C.linkURL(url, (15 * mm, (b - 1) * mm, 195 * mm, (b + 4) * mm), relative=0)
assert y > 60, y
note(
    21,
    "Print the six sheets after the spring detail at actual size. Only the permanent scales and map skins go on the instrument. No lookup sheet is used during a sight. Check both printer axes before cutting.",
)
done()
head(
    "Detail    /    The return springs",
    "Keep both rollers seated",
    "Plan from above with the drive at neutral. Omitted parts include the clock, the hood and the year wheel.",
)


def topview(x, y, s):
    def l(a, b, c, d, k=ink, w=0.45):
        seg(x + s * a, y + s * b, x + s * c, y + s * d, k, w)

    def rect(a, b, u, v, k):
        box(x + (a - u / 2) * s, y + (b - v / 2) * s, u * s, v * s, k, ink)

    def point(a, b, r):
        circle(x + a * s, y + b * s, r * s, ink, ochre)

    def spring(a, b, u, v):
        pts = [
            (
                x + s * (a + (u - a) * i / 28) + (0 if b == v else (-1) ** i),
                y + s * (b + (v - b) * i / 28) + (0 if a == u else (-1) ** i),
            )
            for i in range(29)
        ]
        for p, q in zip(pts, pts[1:]):
            seg(*p, *q, red, 0.47)

    circle(x + s * X, y + s * 210, s * 50, line, pale)
    rect(X, 326.5, 12, 135, gold)
    rect(25.17, 210, 94, 12, gold)
    for Y in [308, 366]:
        rect(X, Y, 19, 8, teal)
    for A in [-6, 18]:
        rect(A, 210, 14, 19, teal)
    point(66.17, 210, 5)
    point(X, 265, 5)
    l(46, 210, 104, 210, teal, 1.8)
    l(104, 210, 104, 174, teal, 1.8)
    l(50.17, 210, 50.17, 132, ochre, 1.4)
    l(50.17, 132, 0, 132, ochre, 1.4)
    l(X, 392, 100, 392, ochre, 1.3)
    spring(100, 308, 100, 392)
    spring(50.17, 174, 104, 174)
    for a, b in [(100, 308), (100, 392), (104, 174), (50.17, 174)]:
        point(a, b, 3)
    for a, b, t in [(76, 347, "Y"), (76, 155, "X"), (X, 211, "D")]:
        caption(x + a * s, y + b * s, t)


topview(31, 83, 0.4)
for i, t in enumerate(
    [
        "FITTED LENGTHS",
        "X    49 to 59",
        "Y    63 to 105",
        "",
        "WEST RETURN",
        "Fixed 104, 174",
        "Slide 50.17, 174",
        "Height 112",
        "",
        "NORTH RETURN",
        "Fixed 100, 308",
        "Slide 100, 392",
        "Height 46",
    ]
):
    txt(126, 235 - 8 * i, t, 9, bold if i in (0, 4, 9) else reg, teal if i in (0, 4, 9) else ink)
end(
    sections(
        [
            (
                "X     Pull the eye east",
                "Fix a 62 × 6 × 6 rail to the east tower, centred at (75, 210, 112). Run a 6 × 42 × 6 rail south from it, centred at (104, 192, 112). Hook a light extension spring from the end eye to the moving upright at y 174. Aim for 0.1 N at 54 fitted length. Keep clear of the vertical tie.",
            ),
            (
                "Y     Pull the lever south",
                "Set a Ø6 × 46 post at (100, 308). Add a 2.2 diameter cross pin from the trailing end at y 392 to x 100, at z 46. Hook the second spring there and to the post. Aim for 0.1 N at 84 fitted length. Leave 6 clear beyond the north board edge for the end of the strip.",
            ),
            (
                "Bench adjustment",
                "Select springs rated for the entire travel, loop centre to loop centre. A starting rate of 0.001 N/mm on Y and 0.002 N/mm on X gives light preload. These are selection targets. Test actual breakaway friction, spring tension and the torque on A over the whole cycle.",
            ),
        ],
        124,
    ),
    "Gold shows moving members, green shows fixed supports and red shows springs. The springs act on the two slides. Neither spring has to keep time.",
)
head(
    "Scale A    /    1 to 1",
    "The year rim",
    "Cut both circles. Align the red day 287 tick with the cam holes. Count clockwise from Nowruz (day 1).",
)


def scale_ring(R, r, count, sgn):
    circle(0, 0, R, ink, pale, 0.18)
    circle(0, 0, r, ink, paper, 0.18)
    for i in range(count):
        C.saveState()
        C.rotate(sgn * i * 360 / count)
        register = count == 365 and i == 286
        long = register or i % (10 if count == 365 else 15) == 0
        seg(
            0,
            R - 0.2,
            0,
            R - (4.8 if long else 3.2 if i % 5 == 0 else 2),
            red if i == 0 or register else teal,
            0.35 if long else 0.14,
        )
        if register:
            txt(0, R - 9, "287", 7.6, bold, red, "m")
        elif long:
            txt(0, R - 9, i + 1 if count == 365 else i, 7.6, bold, red if i == 0 else ink, "m")
        C.restoreState()


C.saveState()
C.translate(105, 151)
scale_ring(87, 74, 365, -1)
C.restoreState()
caption(105, 153, "Remove centre   /   Ø148")
caption(105, 143, "Outer cut   /   Ø174")
bar(38)
done()
for side in [-1, 1]:
    head(
        "Scale B    /    1 to 1",
        "The day rim   /   " + ("west half" if side < 0 else "east half"),
        "Cut at the 0° and 180° marks. Join to the opposite half on the Ø206 disc before setting the daily zero.",
    )
    C.saveState()
    C.translate(105 - side * 56, 148)
    path = C.beginPath()
    path.rect(0 if side > 0 else -104, -104, 104, 208)
    C.clipPath(path, stroke=0)
    scale_ring(102.5, 90, 360, 1)
    seg(0, 90, 0, 102.5)
    seg(0, -90, 0, -102.5)
    C.restoreState()
    caption(105, 152, "One mean day")
    caption(105, 144, "360°   /   Ø205")
    bar(32)
    done()
im = np.asarray(Image.open("earth.png").convert("RGB"))


def gore(u, v, lon):
    half = 80 * pi / 24
    h = 80 * pi / 2
    ys, xs = np.mgrid[0:3000, 0:250]
    la = 90 - 180 * (ys + 0.5) / 3000
    off = ((xs + 0.5) / 125 - 1) * 7.5 / np.cos(np.radians(la))
    colors = im[((90 - la) * 8).astype(int), (((lon - off + 180) * 8) % 2880).astype(int)]
    colors[abs(off) > 7.5] = 255
    C.drawImage(ImageReader(Image.fromarray(colors)), u - half, v - h, 2 * half, 2 * h)
    for side in (-1, 1):
        p = C.beginPath()
        for j in range(-90, 91):
            (p.moveTo if j == -90 else p.lineTo)(
                u + side * half * cos(radians(j)), v + radians(j) * 80
            )
        stroke(ink, 0.11)
        C.drawPath(p)
    txt(u, v + h + 1.6, "N", 6.6, bold, teal, "m")
    txt(u, v - h - 3.5, lon, 6.8, bold, ink, "m")


for j in range(3):
    head("Gores    /    " + str(j + 1) + " of 3", "Globe skin " + str(j + 1))
    box(11, 253, 188, 23, paper)
    for i in range(8):
        gore(24.5 + 23 * i, 148.5, 172.5 - 15 * (8 * j + i))
    txt(
        105,
        5.5,
        "Central meridians, east positive    /    Left to right    /    Length 251.33 mm",
        7,
        bold,
        teal,
        "m",
    )
    done()
C.save()
