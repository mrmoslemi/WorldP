import {landRings} from './shoreline.js?v=layers';
import {coastCurve,editedRings} from './coast-curves.js?v=landforms';
const TAU = 2*Math.PI;
const COLORS = ['#49565a','#adbd8c','#397c8c','#d6e8df','#b49a74','#528060','#20664c','#dbad66','#84a84d'];

function spherePoint(x,y,width,height) {
  const lon=(x/width-.5)*TAU, lat=(.5-y/height)*Math.PI;
  return [Math.cos(lat)*Math.cos(lon), Math.sin(lat), Math.cos(lat)*Math.sin(lon)];
}

export class VectorSurface {
  constructor(buffer) {
    const data=new DataView(buffer);
    if(data.getUint32(0)!==0x57505631) throw Error('Unknown surface format');
    this.width=data.getUint16(4,true);
    this.height=data.getUint16(6,true);
    const tileSize=data.getUint16(8,true);
    this.tileSize=tileSize;
    this.tiles=[];
    for(let y=0;y<this.height;y+=tileSize)for(let x=0;x<this.width;x+=tileSize){
      this.tiles.push({x,y,center:spherePoint(x+tileSize/2,y+tileSize/2,this.width,this.height),base:[]});
    }
    for(let i=10;i<buffer.byteLength;){
      const x=data.getUint16(i,true),y=data.getUint16(i+2,true);
      const kind=data.getUint8(i+4),count=data.getUint16(i+5,true);
      const tile=this.tiles[y/tileSize*(this.width/tileSize)+x/tileSize];
      const vertices=[];i+=7;
      for(let j=0;j<count;j++,i+=2)vertices.push([x+data.getUint8(i),y+data.getUint8(i+1)]);
      tile.base.push({kind,vertices});
    }
  }

  tileRings(tile,editor,detail){
    const id=tile.y*this.width+tile.x;
    if(editor.dirtyTiles.delete(id)){
      tile.changed=editor.usesOriginalGeometry?null:[
        ...editedRings(editor.groundLayer,tile.x,tile.y,this.tileSize,[0,1]),
        ...editedRings(editor.iceLayer,tile.x,tile.y,this.tileSize,[3]),
        ...editedRings(editor.coverLayer,tile.x,tile.y,this.tileSize,[5,6,7,8])
      ];
      tile.fine=tile.coarse=null;
    }
    const heights=editor.elevations;
    if(heights && (editor.dirtyCoasts.delete(id) || tile.level!==heights.seaLevel)){
      const coast=[];
      const segment=(a,b)=>{for(const [x,y] of [a,b])coast.push(...spherePoint(x,y,this.width,this.height))};
      tile.land=landRings(heights,tile.x,tile.y,this.tileSize,segment).map(ring=>{
        const points=new Float64Array(ring.length*3);
        ring.forEach(([x,y],i)=>points.set(spherePoint(x,y,this.width,this.height),i*3));
        return points;
      });
      tile.coast=new Float64Array(coast);
      tile.level=heights.seaLevel;
    }
    const key=detail?'fine':'coarse';
    if(tile[key])return tile[key];
    tile[key]=(tile.changed||tile.base).map(({kind,vertices})=>{
      const points=[];
      const outline=detail?coastCurve(vertices,tile.x,tile.y,this.tileSize,[editor.groundLayer,editor.groundLayer,null,editor.iceLayer,null,editor.coverLayer,editor.coverLayer,editor.coverLayer,editor.coverLayer][kind]):vertices;
      for(let i=0;i<outline.length;i++){
        const [x,y]=outline[i],[nx,ny]=outline[(i+1)%outline.length];
        const steps=Math.max(1,Math.ceil(Math.hypot(nx-x,ny-y)/8));
        for(let j=0;j<steps;j++)points.push(...spherePoint(x+(nx-x)*j/steps,y+(ny-y)*j/steps,this.width,this.height));
      }
      return {kind,points:new Float64Array(points)};
    });
    return tile[key];
  }

  draw(ctx,[cx,cy,r],lon,lat,editor) {
    const colors=COLORS;
    const sl=Math.sin(lon),cl=Math.cos(lon),sb=Math.sin(lat),cb=Math.cos(lat);
    const coastPath=new Path2D();
    const paths=COLORS.map(()=>new Path2D());
    function ring(path,points) {
      for(let i=0;i<points.length;i+=3) {
        const x=points[i],y=points[i+1],z=points[i+2];
        const horizontal=x*cl+z*sl;
        let a=z*cl-x*sl,b=y*cb-horizontal*sb;
        // A partly hidden tile closes along the limb.
        if(horizontal*cb+y*sb<0){const length=Math.hypot(a,b);a/=length;b/=length}
        if(i===0)path.moveTo(cx+r*a,cy-r*b);
        else path.lineTo(cx+r*a,cy-r*b);
      }
      path.closePath();
    }
    function coastline(points){
      for(let i=0;i<points.length;i+=6){
        const x=points[i],y=points[i+1],z=points[i+2],h=x*cl+z*sl;
        const X=points[i+3],Y=points[i+4],Z=points[i+5],H=X*cl+Z*sl;
        const d=h*cb+y*sb,D=H*cb+Y*sb;
        if(d<0 && D<0)continue;
        let a=z*cl-x*sl,b=y*cb-h*sb,A=Z*cl-X*sl,B=Y*cb-H*sb;
        if(d<0 || D<0){
          const t=d/(d-D),u=a+t*(A-a),v=b+t*(B-b);
          if(d<0){a=u;b=v}else{A=u;B=v}
        }
        coastPath.moveTo(cx+r*a,cy-r*b);coastPath.lineTo(cx+r*A,cy-r*B);
      }
    }
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.clip();
    ctx.fillStyle=colors[2];ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
    const heights=editor.elevations;
    if(editor.showElevation || editor.showIce)heights?.project(ctx.canvas.width,ctx.canvas.height,cx,cy,r,lon,lat,editor.showIce,editor.showElevation);
    if(editor.showElevation)heights?.draw(ctx,0);
    for(const tile of this.tiles){
      const [x,y,z]=tile.center,h=x*cl+z*sl;
      // .20 exceeds the angular radius of an 11.25-degree tile.
      if(h*cb+y*sb<-.20)continue;
      if(Math.abs(r*(z*cl-x*sl))>cx+.20*r || Math.abs(r*(y*cb-h*sb))>cy+.20*r)continue;
      for(const {kind,points} of this.tileRings(tile,editor,r>Math.min(cx,cy)*1.5)){
        if(kind!==1 || !heights)ring(paths[kind],points);
      }
      if(heights && editor.showCoasts)coastline(tile.coast);
      if(heights)for(const points of tile.land)ring(paths[1],points);
    }
    if(!heights){ctx.fillStyle=colors[0];ctx.fill(paths[0])}
    ctx.fillStyle=colors[1];ctx.fill(paths[1]);
    ctx.save();ctx.clip(paths[1]);
    if(editor.showElevation)heights?.draw(ctx,1);
    ctx.globalAlpha=editor.showElevation ? 0.64 : 1;
    for(let kind=5;kind<=8;kind++){
      if(kind<=6 && !editor.showForests)continue;
      ctx.fillStyle=colors[kind];ctx.fill(paths[kind]);
    }
    ctx.globalAlpha=1;
    if(editor.showIce){
      ctx.save();ctx.clip(paths[0]);heights?.draw(ctx,3);ctx.restore();
      ctx.fillStyle=colors[3];ctx.fill(paths[3]);ctx.clip(paths[3]);if(editor.showElevation)heights?.draw(ctx,2);
    }
    ctx.restore();
    if(editor.showCoasts){
      ctx.strokeStyle='#213e42';ctx.lineWidth=1.1*ctx.canvas.width/Math.max(1,ctx.canvas.clientWidth);
      ctx.lineCap='round';ctx.stroke(coastPath);
    }
    if(!editor.showElevation){ctx.restore();return}
    const light=ctx.createRadialGradient(cx-r*.24,cy-r*.26,r*.1,cx,cy,r);
    light.addColorStop(0,'rgba(255,255,255,.07)');light.addColorStop(.8,'rgba(16,31,42,.04)');
    light.addColorStop(1,'rgba(16,31,42,.2)');
    ctx.fillStyle=light;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();
  }
}
