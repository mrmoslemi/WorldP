"""Locations shared by the album renderer and the standalone player packager."""
from pathlib import Path

MUSIC = Path(__file__).resolve().parents[1]
ALBUM = MUSIC / "album"
MASTERS = MUSIC / "masters"
RELEASES = MUSIC / "releases"
SAMPLES = MUSIC / "samples"
