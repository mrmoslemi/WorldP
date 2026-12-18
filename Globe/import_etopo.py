"""Resample the two NOAA ETOPO 2022 global 60s GeoTIFFs to The Whispering Flames cell centers."""
import json
import sys
import shapely
from scipy.ndimage import binary_erosion
from scipy.spatial import cKDTree
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
W, H = 4096, 2048

def resample(path):
    # The NOAA global raster is 233 million cells, read one source field at a time.
    Image.MAX_IMAGE_PIXELS = 250_000_000
    with Image.open(path) as im:
        assert im.size == (21600, 10800)
        scale = np.asarray(im.tag_v2[33550])[:2]
        tie = np.asarray(im.tag_v2[33922])
        assert np.allclose(scale, 1/60) and np.allclose(tie, [0,0,0,-180,90,0])
        im.load()
        # PIL's bilinear downsampling filters across each destination footprint.
        out = np.asarray(im.resize((W,H),Image.Resampling.BILINEAR), dtype=np.float64)
    if not np.all(np.isfinite(out) & (out > -12000) & (out < 10000)):
        raise ValueError('Invalid or missing elevation in NOAA input')
    return np.rint(out).astype(np.int16)

def encode(name, data, flag=None):
    value=data.astype(np.int32)+32768
    out=np.stack([value>>8,value&255,np.zeros_like(value) if flag is None else flag],axis=-1)
    Image.fromarray(out.astype(np.uint8)).save(ROOT/name)

def glacier_mask(paths):
    """Test atlas cell centers against the mapped ice and floating shelf polygons."""
    mask=np.zeros((H,W),dtype=bool)
    lon=(np.arange(W)+.5)*360/W-180
    lat=90-(np.arange(H)+.5)*180/H
    for path in paths:
        for feature in json.loads(Path(path).read_text())['features']:
            geometry=shapely.geometry.shape(feature['geometry'])
            for poly in shapely.get_parts(geometry):
                west,south,east,north=poly.bounds
                x0,x1=np.searchsorted(lon,[west,east],side='left')
                y0,y1=np.searchsorted(-lat,[-north,-south],side='left')
                mask[y0:y1,x0:x1]|=shapely.intersects_xy(poly,lon[None,x0:x1],lat[y0:y1,None])
    return mask

def globe_points(rows,cols):
    lat=np.radians(90-(rows+.5)*180/H)
    lon=np.radians((cols+.5)*360/W-180)
    return np.column_stack((np.cos(lat)*np.cos(lon),np.cos(lat)*np.sin(lon),np.sin(lat)))

def join_surfaces(model,surface,known,modeled):
    # Carry the local surface-height difference just beyond the modern margin.
    # Distances use a unit sphere so polar and date-line cells share a scale.
    y,x=np.nonzero(known & ~binary_erosion(known))
    if not len(y):
        return model
    tree=cKDTree(globe_points(y,x))
    residual=surface[y,x].astype(float)-model[y,x]
    my,mx=np.nonzero(modeled)
    joined=model.copy()
    reach=2*np.sin(100/(2*6371))  # 100 km on an Earth-sized sphere
    for start in range(0,len(my),65536):
        r,c=my[start:start+65536],mx[start:start+65536]
        dist,idx=tree.query(globe_points(r,c),k=8,distance_upper_bound=reach)
        valid=idx<len(residual)
        weight=np.where(valid,1/np.maximum(dist,1e-8)**2,0)
        delta=(weight*residual[np.minimum(idx,len(residual)-1)]).sum(axis=1)/np.maximum(weight.sum(axis=1),1)
        t=np.clip(1-dist[:,0]/reach,0,1)
        joined[r,c]+=np.rint(delta*t*t*(3-2*t)).astype(np.int32)
    return joined

if __name__ == '__main__':
    if len(sys.argv)!=5:
        raise SystemExit('Usage: import_etopo.py bed.tif surface.tif glaciated_areas.geojson antarctic_ice_shelves.geojson')
    bed=resample(sys.argv[1])
    surface=resample(sys.argv[2])
    encode('ground-elevation.png',bed)
    relief=np.asarray(Image.open(ROOT/'relief.png'))
    model=relief[:,:,0].astype(np.int32)*256+relief[:,:,1]-32768
    has_ice=np.isin(relief[:,:,2],[3,4])
    difference=surface.astype(np.int32)-bed
    known=glacier_mask(sys.argv[3:]) & (difference>0) & (surface>=0)
    modeled=has_ice & ~known
    joined=join_surfaces(model,surface,known & has_ice,modeled)
    separation=np.where(known,difference,np.where(modeled,np.maximum(0,np.maximum(0,joined)-bed),0))
    encode('ice-elevation-offset.png',separation,modeled)
    print('Reference ice cells:',int(known.sum()),'The Whispering Flames modeled ice cells:',int(modeled.sum()))
