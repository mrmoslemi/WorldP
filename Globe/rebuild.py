"""Fit spherical screenshot cameras, then sample the best available view per texel."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.optimize import least_squares
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from scipy.spatial import cKDTree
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

def align_patagonia(lon,lat,sphere):
    # The 5:06 frame includes the northern coasts beyond the original
    # Patagonia control points. Match their depicted positions to the map
    # while retaining the southern camera fit around the existing landmarks.
    # Columns: target lon/lat and lon/lat from the original fitted camera.
    ties=np.array([
        [-81.3,-4.7,-83.25,-19.52], [-35.2,-5.7,-46.81,-18.46],
        [-70.3,-18.5,-73.11,-29.46], [-42,-23,-50.21,-29.92],
        [-57,-35,-57,-35], [-70.7,-33.5,-70.7,-33.5],
        [-64,-42.5,-64,-42.5], [-67,-56,-67,-56], [-59,-51.7,-59,-51.7],
        [-85,-65,-85,-65], [-45,-65,-45,-65], [-25,8,-25,8],
        [-100,8,-100,8], [-65,13,-65,13]])
    model=RBFInterpolator(ties[:,:2],ties[:,2:]-ties[:,:2],smoothing=.25)
    use=(lon>-102)&(lon<-22)&(lat>-66)&(lat<13)
    ll=np.column_stack([lon[use],lat[use]])
    # Taper the correction at the edge of its regional support.
    taper=np.minimum.reduce([(ll[:,0]+102)/10,(-22-ll[:,0])/10,
                             (ll[:,1]+66)/8,(13-ll[:,1])/8]).clip(0,1)
    corrected=ll+model(ll)*taper[:,None]
    result=sphere.copy()
    result[use]=xyz(*corrected.T)
    return result

def main():
    frames=json.loads((ROOT/'calibration.json').read_text())
    w,h=4096,2048
    lon,lat=np.meshgrid((np.arange(w)+.5)*360/w-180,90-(np.arange(h)+.5)*180/h)
    sphere=xyz(lon,lat)
    patagonia=align_patagonia(lon,lat,sphere)
    votes=np.zeros((3,h,w),np.float32)
    source=np.zeros((h,w),np.uint8)
    score=np.zeros((h,w))
    report=[]
    priority_masks=[]
    for i,frame in enumerate(frames):
        path=ROOT/frame['file'] if 'file' in frame else next((ROOT/'sources').glob(f'{i}.*'))
        categorical=frame.get('classMask',False)
        im=np.array(Image.open(path).convert('L' if categorical else 'RGB'))
        circle=frame['circle'] if 'circle' in frame else limb(im)
        control=np.array([p[1:] for p in frame['anchors']])
        points=xyz(control[:,0],control[:,1])
        def residual(v):
            x,y,z=project(v,points,circle)
            return np.r_[x-control[:,2],y-control[:,3],np.minimum(z-v[3],0)*300]
        trials=[least_squares(residual,[*frame['center'],r,.25],bounds=([-540,-89,-540,0],[540,89,540,.92]),loss='soft_l1',f_scale=6) for r in (-100,0,100,180)]
        fit=min(trials,key=lambda t:t.cost).x
        x,y,_=project(fit,points,circle)
        err=np.hypot(x-control[:,2],y-control[:,3])
        report.append(dict(name=frame['name'],circle=np.asarray(circle).tolist(),camera=fit.tolist(),anchorErrorsPx=err.round(1).tolist()))
        atlas_points=patagonia if frame["name"].startswith("Patagonia") else sphere
        x,y,z=project(fit,atlas_points,circle)
        quality=(z-fit[3])/(1-fit[3])
        if categorical:
            # Zero is outside the traced footprint. Only the visible face
            # can receive a class from this source, even near the globe rim.
            traced=map_coordinates(im,[y,x],order=0,mode='constant',cval=0)
            priority_masks.append((i+1,np.where(z>fit[3],traced,0)))
            continue
        # Screen-edge feathered ranking excludes clipped pixels, controls and logos.
        top,bottom=frame.get('usableRows',[0,1048])
        edge=np.minimum.reduce([x,im.shape[1]-1-x,y-top,bottom-y])
        quality*=np.clip(edge/24,0,1)
        # Rim haze in these regional views masks entire stretches of coast.
        # Discard grazing rays there, letting clearer views or the labeled
        # reference fill supply each cell.
        southern_sector=(lat<0)&(lat>-77)&(lon>-93)&(lon<55)
        observed=(quality>np.where(southern_sector,.56,.17))&(edge>2)
        valid=observed&(quality>score)
        sy=np.rint(y[observed]).astype(int)
        sx=np.rint(x[observed]).astype(int)
        r,g,b=im[sy,sx].astype(float).T
        ice=(np.minimum.reduce([r,g,b])>155)&((np.maximum.reduce([r,g,b])-np.minimum.reduce([r,g,b]))<55)
        # Bright warm sand is common in the subtropical source views.
        tropical=np.abs(lat[observed])<32
        ice &= ~tropical | ((b>=.98*r)&(g>=.98*r)&(r>200))
        sea=(b>1.14*r)&(b>1.055*g)&~ice
        # In the oblique Atlantic views, atmospheric blue washes over both
        # continents. Water retains much stronger blue-green separation.
        south=lat[observed]<3
        americas=(lon[observed]>-90)&(lon[observed]<-28)
        africa=(lon[observed]>-20)&(lon[observed]<53)
        hazy=south&((americas & (i in (1,4,5))) | (africa & (i in (8,9,11))))
        sea[hazy]=(b[hazy]-g[hazy] > .52*(g[hazy]-r[hazy])+31)
        ice[hazy]=False
        for accumulator,mask in zip(votes,[~(ice|sea),sea,ice]):
            accumulator[observed]+=quality[observed]**3*mask
        source[valid]=i+1
        score[valid]=quality[valid]
    for i in range(len(votes)):
        votes[i]=gaussian_filter(votes[i],1.6*w/2048,mode=('nearest','wrap'))
    regions=np.argmax(votes,axis=0).astype(np.uint8)+1
    regions[source==0]=0
    for source_id,traced in priority_masks:
        covered=traced>0
        regions[covered]=traced[covered]
        source[covered]=source_id
    build_relief(regions,sphere)
    Image.fromarray(source).save(ROOT/'sources.png')
    (ROOT/'fit.json').write_text(json.dumps(report,indent=2))
    print('Coverage',np.average(source>0,weights=np.cos(np.radians(lat))))
    features=[]
    for kind,region in [('water',2),('ice',3)]:
        field=np.ma.array(regions==region,mask=source==0)
        for xy in contourpy.contour_generator(z=field,corner_mask=False).lines(.5):
            path=xy[:,::-1]
            if len(path)<15:continue
            pts=DrawPath(path).cleaned(simplify=True).vertices[:-1]
            coords=[[round((x+.5)*360/w-180,4),round(90-(y+.5)*180/h,4)] for y,x in pts]
            features.append(dict(type='Feature',properties=dict(kind=kind,source=int(source[tuple(path[len(path)//2].astype(int))])),geometry=dict(type='LineString',coordinates=coords)))
    (ROOT/'traces.geojson').write_text(json.dumps(dict(type='FeatureCollection',features=features),separators=(',',':')))
    print('Traces',len(features))
def build_relief(regions,sphere):
    # Spherical distances wrap across the date line and converge at the poles.
    observed=regions>0
    reference_image=Image.open(ROOT/'earth-land-heights.png').convert('F')
    reference=np.asarray(reference_image.resize(regions.shape[::-1],Image.Resampling.BILINEAR),dtype=float)
    # Complete southern source gaps from the modern reference. Keep source IDs
    # untouched so inspection and the coverage layer still show the evidence.
    southern_gap=(~observed)&(sphere[:,:,1]<0)
    antarctic=sphere[:,:,1]<np.sin(np.radians(-60))
    assumed=np.where(reference>0,np.where(antarctic,3,1),2)
    display=np.where(southern_gap,assumed,regions).astype(np.uint8)
    # The 2:59 frame shows uninterrupted ice running off the bottom of the
    # image into Antarctica. Where the next southern reference cell is ice,
    # bridge only the unobserved interval; never overwrite observed water.
    start=len(display)*5//6  # 60°S
    polar=display[start:]==3
    # Close short gaps in two dimensions so a cropped frame cannot leave a
    # straight meridian in the ice edge. Scale longitude near the peninsula.
    pixel_deg=180/len(display)
    spacing=(pixel_deg,.42*pixel_deg)
    pad=int(8/spacing[1])+2
    padded=np.pad(polar,((0,0),(pad,pad)),mode='wrap')
    expanded=distance_transform_edt(~padded,sampling=spacing)<=7.5
    joined=distance_transform_edt(expanded,sampling=spacing)>7.5
    evidence=(regions[start:]==3)
    near_evidence=distance_transform_edt(~evidence,sampling=spacing)<=12
    bridge=np.zeros_like(observed)
    bridge[start:]=joined[:,pad:-pad] & near_evidence & (display[start:]==2) & ~observed[start:]
    display[bridge]=3
    terrain=display.copy()
    missing=terrain==0
    if missing.any():
        nearest=cKDTree(sphere[observed][::8]).query(sphere[missing])[1]
        terrain[missing]=regions[observed][::8][nearest]
    sea=terrain==2
    shore=sea!=np.roll(sea,1,axis=1)
    shore[1:] |= sea[1:]!=sea[:-1]
    distance=cKDTree(sphere[shore]).query(sphere.reshape(-1,3))[0].reshape(sea.shape)
    # Deterministic fictional relief. Spatial frequencies are in unit-sphere coordinates.
    x,y,z=sphere.transpose(2,0,1)
    rng=np.random.default_rng(42)
    def noise(scale):
        lattice=rng.uniform(-1,1,(scale+4,)*3)
        coords=(sphere.transpose(2,0,1)+1)*(scale/2)+1
        return map_coordinates(lattice,coords,order=3,mode='nearest')
    broad=noise(13)
    hills=np.clip(.52+.3*broad+.13*noise(35)+.05*noise(95),0,1)
    inland=1-np.exp(-distance*18)
    depth=(1-np.exp(-distance*9))*(2400+2400*hills+180*noise(95))
    # Preserve the terrain classes even where modern shorelines differ.
    lowland=inland*(35+90*hills)
    land=np.maximum(reference,lowland)
    dome=220+inland*(880+900*hills)
    ice=np.maximum(dome,reference+120)
    height=np.rint(np.where(sea,-depth,np.where(terrain==3,ice,land))).astype(np.int16)
    # Two lossless height bytes (offset signed metres) and one class byte.
    encoded=height.astype(np.int32)+32768
    grid=np.stack([encoded>>8,encoded&255,np.where(bridge,4,display)],axis=-1).astype(np.uint8)
    Image.fromarray(grid).save(ROOT/'relief.png')
    ramps=[
        (0,[-5200,0,4000],['#354249','#49565a','#637073']),
        (1,[0,400,1250,2400,4000,6000],['#adbd8c','#a5b482','#b8a47f','#be956e','#be9c89','#ece0cd']),
        (3,[0,600,1500,2400],['#badad7','#d6e8df','#e7efe7','#f9f8eb'])]
    color=np.zeros((*regions.shape,3))
    for region,levels,hexes in ramps:
        mask=display==region
        colors=np.array([list(bytes.fromhex(c[1:])) for c in hexes])
        for channel in range(3):
            color[:,:,channel][mask]=np.interp(height[mask],levels,colors[:,channel])
    field=gaussian_filter(height.astype(float),1,mode=('nearest','wrap'))
    east=(np.roll(field,-1,1)-np.roll(field,1,1))/np.maximum(.15,np.sqrt(1-y*y))
    shade=.29*np.tanh((east+2*np.gradient(field,axis=0))/800)
    color*=1+shade[:,:,None]
    # Give water a flat surface with a gradual coastal tint. Inspection still
    # samples the original seafloor heights in relief.png.
    water=display==2
    offshore=1-np.exp(-distance[water]/.055)
    coastal_blue=np.array([72,137,148])
    ocean_blue=np.array([40,93,119])
    color[water]=coastal_blue+offshore[:,None]*(ocean_blue-coastal_blue)
    # The viewer draws shorelines from the fitted material boundaries.
    Image.fromarray(np.uint8(np.clip(color,0,255))).save(ROOT/'atlas.png')

if __name__=='__main__':
    main()
    from build_vectors import build
    build()
