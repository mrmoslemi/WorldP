from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit, ImageReader
from reportlab.lib.units import mm
from math import *
from PIL import Image
import numpy as np, csv, os

P = Path(__file__).resolve().parents[1]
os.chdir(P)
C = canvas.Canvas("output/pdf/Vara-II.pdf", pagesize=(210 * mm, 297 * mm), pageCompression=1)
C.setTitle("Vara II    /    Field instrument and clockwork")
ink = "#132e32"
teal = "#12655f"
ochre = "#9c521a"
red = "#983e2b"
gold = "#be9763"
pale = "#f1eee4"
paper = "#fffdf8"
sea = "#d7eae5"
line = "#adc7be"
reg = "Helvetica"
bold = reg + "-Bold"
book = "Times-Roman"
title = "Times-Bold"
n = 0


def fill(k):
    C.setFillColor(HexColor(k))


def stroke(k, w=0.25):
    C.setStrokeColor(HexColor(k))
    C.setLineWidth(w)


def box(x, y, w, h, col=None, k=None, lw=0.25):
    if col:
        fill(col)
    if k:
        stroke(k, lw)
    C.rect(x, y, w, h, stroke=int(bool(k)), fill=int(bool(col)))


def circle(x, y, r, k=ink, col=None, lw=0.25):
    if col:
        fill(col)
    stroke(k, lw)
    C.circle(x, y, r, stroke=1, fill=int(bool(col)))


def seg(x, y, X, Y, k=ink, w=0.25):
    stroke(k, w)
    C.line(x, y, X, Y)


def txt(x, y, s, size=10, font=reg, k=ink, align="l"):
    fill(k)
    C.setFont(font, size / mm)
    {"l": C.drawString, "m": C.drawCentredString, "r": C.drawRightString}[align](x, y, str(s))


def para(x, y, s, w=174, size=10.4, font=reg, k=ink, step=5):
    rows = simpleSplit(s, font, size / mm, w)
    for row in rows:
        txt(x, y, row, size, font, k)
        y -= step
    return y


def head(tag, name, sub=None):
    global n
    n += 1
    C.scale(mm, mm)
    C.bookmarkPage("p" + str(n))
    C.addOutlineEntry(name, "p" + str(n))
    txt(15, 281, "V A R A    /    I I      +      " + tag.upper(), 8, bold, ochre)
    txt(195, 281, "FIELD WORKSHOP     /     " + str(n).zfill(2), 8, bold, teal, "r")
    seg(15, 277, 195, 277, gold)
    txt(15, 265, name, 23, title)
    if sub:
        txt(15, 257, sub, 9, reg, teal)
    seg(15, 16, 195, 16, gold)
    txt(
        15,
        10,
        "THE SUN GLOBE     /     PASSIVE PROTOTYPE      ·      DIMENSIONS IN mm",
        7,
        bold,
        teal,
    )
    txt(195, 10, "REV  II", 7, bold, ochre, "r")


def done():
    C.showPage()


def bar(y=30):
    seg(55, y, 155, y)
    seg(55, y - 2, 55, y + 2)
    seg(155, y - 2, 155, y + 2)
    txt(105, y - 5, "100.0 mm    /    Print at actual size, no scaling", 8, bold, ochre, "m")


def note(y, s):
    box(15, y, 180, 18, pale)
    seg(15, y, 15, y + 18, ochre, 1)
    low = para(19, y + 12, s, 170, 9, reg, ink, 4)
    assert low >= y - 1, s


def sections(rows, y=244):
    for tag, body in rows:
        txt(15, y, tag, 12, bold, teal)
        y = para(15, y - 6, body) - 5
    assert y > 13, y
    return y


def table(y, heads, data, widths, sp=7, sz=9):
    assert sum(widths) <= 181
    for i, row in enumerate([heads] + data):
        box(15, y - sp + 2, sum(widths), sp, ink if not i else (pale if i % 2 else paper))
        x = 15
        for s, w in zip(row, widths):
            font = bold if not i else reg
            assert C.stringWidth(str(s), font, sz / mm) < w - 1.6, (s, w)
            txt(x + 1.6, y - sp * 0.65 + 0.55, s, sz, font, paper if not i else ink)
            x += w
        y -= sp
    return y
