from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

P = Path(__file__).resolve().parents[1]
with ZipFile(P / "Vara-II.zip", "w", compression=ZIP_DEFLATED, compresslevel=8) as z:
    for pat in [
        "START-HERE.txt",
        "output/pdf/Vara-II.pdf",
        "earth.png",
        "checks.txt",
        "*.csv",
        "stl/*.stl",
        "cut/*.dxf",
        "source/*",
    ]:
        for f in sorted(P.glob(pat)):
            if f.is_file() and not f.name.startswith("."):
                z.write(f, "Vara-II/" + str(f.relative_to(P)))
