"""Fit shared class boundaries in pixel coordinates and encode them as tiled rings."""
from pathlib import Path
import gzip
import struct
import numpy as np
from PIL import Image
import shapely


ROOT = Path(__file__).resolve().parent
TILE = 128


def row_boxes(data):
    # Merge identical runs vertically before constructing the planar coverage.
    active = {}
    boxes = []
    for y in range(len(data) + 1):
        runs = set()
        if y < len(data):
            row = data[y]
            breaks = np.r_[0, np.flatnonzero(row[:-1] != row[1:]) + 1, len(row)]
            runs = {(int(row[x]), x, end) for x, end in zip(breaks[:-1], breaks[1:])}
        for key in active.keys() - runs:
            kind, x, end = key
            boxes.append((kind, shapely.box(x, active.pop(key), end, y)))
        for key in runs - active.keys():
            active[key] = y
    return boxes


def polygons(data):
    boxes = row_boxes(data)
    parts = []
    for kind in sorted(set(k for k, _ in boxes)):
        merged = shapely.union_all([b for k, b in boxes if k == kind])
        for part in shapely.get_parts(merged):
            parts.append(part)
    return parts


def build():
    traces = (ROOT/'traces.geojson').read_bytes()
    (ROOT/'traces.geojson.gz').write_bytes(gzip.compress(traces, mtime=0))
    relief = np.asarray(Image.open(ROOT/'relief.png'))
    grid = np.minimum(relief[:, :, 2], 3)
    height, width = grid.shape
    # Lossless scanline runs keep the full editor grid available on first paint.
    runs = bytearray()
    for row in grid:
        starts = np.r_[0, np.flatnonzero(row[:-1] != row[1:]) + 1]
        ends = np.r_[starts[1:], width]
        runs.extend(np.asarray((ends-1)*4 + row[starts], dtype='<u2').tobytes())
    (ROOT/'classes.rle').write_bytes(runs)
    out = bytearray(struct.pack('<4sHHH', b'WPV1', width, height, TILE))
    rings = vertices = 0
    for y in range(0, height, TILE):
        for x in range(0, width, TILE):
            observed = grid[y:y+TILE, x:x+TILE]
            ground = np.where(observed == 3, 1, observed)
            ice = np.where(observed == 3, 3, 2)
            for layer in (ground, ice):
                parts = polygons(layer)
                # Node every shared edge, including straight segments across junctions.
                network = shapely.union_all(shapely.boundary(parts))
                faces = list(shapely.get_parts(shapely.polygonize(shapely.get_parts(network))))
                kinds = [int(layer[int(p.y),int(p.x)]) for p in shapely.point_on_surface(faces)]
                for poly, kind in zip(faces,kinds):
                    if kind == 2:  # Ocean is the globe's background.
                        continue
                    for ring in [poly.exterior,*poly.interiors]:
                        coords = np.asarray(ring.coords)[:-1]
                        # Coverage simplification may retain collinear tile-border nodes.
                        prev = coords - np.roll(coords,1,axis=0)
                        nxt = np.roll(coords,-1,axis=0) - coords
                        coords = coords[prev[:,0]*nxt[:,1] != prev[:,1]*nxt[:,0]]
                        coords = np.asarray(coords, dtype=np.uint8)
                        out.extend(struct.pack('<HHBH', x, y, kind, len(coords)))
                        out.extend(coords.tobytes())
                        vertices += len(coords)
                        rings += 1
    (ROOT/'surface.wpv').write_bytes(out)
    print(f'{rings} rings, {vertices} vertices, {len(out)} bytes')


if __name__ == '__main__':
    build()
