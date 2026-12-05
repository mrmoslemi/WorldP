"""Fit spherical screenshot cameras, then sample the best available view per texel."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.optimize import least_squares
from scipy.ndimage import map_coordinates
import contourpy
from matplotlib.path import Path as DrawPath

ROOT = Path(__file__).resolve().parent
def xyz(lon, lat):
    l, b = np.radians(lon), np.radians(lat)
    return np.stack([np.cos(b)*np.cos(l),np.sin(b),np.cos(b)*np.sin(l)],axis=-1)

def limb(im):
    points=[]
    for y in range(24,1040,6):
        row=im[y]
        bright=(row[:,2].astype(float)>45)&(row[:,2].astype(float)>row[:,0]*1.15)
        run=np.flatnonzero(np.convolve(bright.astype(int),np.ones(7),mode='same')>=6)
        if len(run)>10:
            for x in (run[0],run[-1]):
                if 12<x<2036: points.append([x,y])
    x,y=np.array(points).T
    return least_squares(lambda v: np.hypot(x-v[0],y-v[1])-v[2],[1024,575,740],loss='cauchy',f_scale=3).x

def project(v,points,circle):
    lon,lat,roll,k=v
    east=xyz(lon+90,0)
    north=xyz(lon,lat+90)
    depth=points@xyz(lon,lat)
    # k = sphere radius / camera distance. k=0 is the orthographic limit.
    scale=circle[2]*np.sqrt(1-k*k)/(1-k*depth)
    a,b=points@east,points@north
    t=np.radians(roll)
    return (circle[0]+scale*(a*np.cos(t)-b*np.sin(t)),
            circle[1]-scale*(a*np.sin(t)+b*np.cos(t)),depth)

def main():
    frames=json.loads((ROOT/'calibration.json').read_text())
    w,h=2048,1024
    lon,lat=np.meshgrid((np.arange(w)+.5)*360/w-180,90-(np.arange(h)+.5)*180/h)
    sphere=xyz(lon,lat)
    atlas=np.full((h,w,3),[49,57,65],np.uint8)
    source=np.zeros((h,w),np.uint8)
    score=np.zeros((h,w))
    report=[]
    for i,frame in enumerate(frames):
        im=np.array(Image.open(next((ROOT/'sources').glob(f'{i}.*'))).convert('RGB'))
        circle=limb(im)
        control=np.array([p[1:] for p in frame['anchors']])
        points=xyz(control[:,0],control[:,1])
        def residual(v):
            x,y,z=project(v,points,circle)
            return np.r_[x-control[:,2],y-control[:,3],np.minimum(z-v[3],0)*300]
        trials=[least_squares(residual,[*frame['center'],r,.25],bounds=([-540,-89,-540,0],[540,89,540,.92]),loss='soft_l1',f_scale=6) for r in (-100,0,100,180)]
        fit=min(trials,key=lambda t:t.cost).x
        x,y,z=project(fit,sphere,circle)
        quality=(z-fit[3])/(1-fit[3])
        # Screen-edge feathered ranking excludes clipped pixels, controls and logos.
        edge=np.minimum.reduce([x,2047-x,y,1048-y])
        quality*=np.clip(edge/24,0,1)
        valid=(quality>np.maximum(.17,score))&(edge>2)
        for c in range(3):
            atlas[:,:,c][valid]=map_coordinates(im[:,:,c],[y[valid],x[valid]],order=1)
        source[valid]=i+1
        score[valid]=quality[valid]
        x,y,_=project(fit,points,circle)
        err=np.hypot(x-control[:,2],y-control[:,3])
        report.append(dict(name=frame['name'],circle=circle.tolist(),camera=fit.tolist(),anchorErrorsPx=err.round(1).tolist()))
    Image.fromarray(atlas).save(ROOT/'atlas.png')
    Image.fromarray(source).save(ROOT/'sources.png')
    (ROOT/'fit.json').write_text(json.dumps(report,indent=2))
    print('Coverage',np.average(source>0,weights=np.cos(np.radians(lat))))
    # Trace observed image colors; omit coverage and source seams.
    from scipy.ndimage import minimum_filter,maximum_filter,median_filter
    stable=(source>0)&(minimum_filter(source,5)==maximum_filter(source,5))
    r,g,b=atlas.astype(float).transpose(2,0,1)
    features=[]
    for kind,mask in [('water',(b>1.18*r)&(b>1.12*g)),('ice',(np.minimum.reduce([r,g,b])>190)&(np.maximum.reduce([r,g,b])-np.minimum.reduce([r,g,b])<48))]:
        field=np.ma.array(median_filter(mask.astype(np.uint8),3),mask=~stable)
        for xy in contourpy.contour_generator(z=field,corner_mask=False).lines(.5):
            path=xy[:,::-1]
            if len(path)<15:continue
            pts=DrawPath(path).cleaned(simplify=True).vertices[:-1]
            coords=[[round((x+.5)*360/w-180,4),round(90-(y+.5)*180/h,4)] for y,x in pts]
            features.append(dict(type='Feature',properties=dict(kind=kind,source=int(source[tuple(path[len(path)//2].astype(int))])),geometry=dict(type='LineString',coordinates=coords)))
    (ROOT/'traces.geojson').write_text(json.dumps(dict(type='FeatureCollection',features=features),separators=(',',':')))
    print('Traces',len(features))
if __name__=='__main__':main()
