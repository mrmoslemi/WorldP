import {fitCoastalBed} from './coastal-bed.js';
import {interpolate} from './shoreline.js';
// The same signed-metre grid drives the brush, inspector, and color ramp.
// The Whispering Flames design values in metres relative to the modern elevation datum.
export const PALEO_SEA_LEVEL=-105;
const LAND_MIN=PALEO_SEA_LEVEL+5, SEA_MAX=PALEO_SEA_LEVEL-1;
const ramps=[
  [[-12000,[16,31,61]],[-5500,[26,60,90]],[-3000,[36,91,117]],[-500,[55,133,145]],[0,[98,169,170]]],
  [[-500,[109,150,102]],[0,[150,178,116]],[400,[189,192,132]],[1200,[202,173,123]],[2500,[170,131,105]],[4000,[161,149,145]],[6500,[226,223,213]],[9000,[250,249,242]]],
  [[-500,[113,168,181]],[0,[162,207,212]],[1500,[200,227,228]],[3500,[237,245,242]],[6000,[255,255,255]]]
];
function palette(stops){
  const lut=new Uint32Array(22001);
  for(let i=0;i<lut.length;i++){
    const m=i-12000;let j=1;while(j+1<stops.length && stops[j][0]<m)j++;
    const [lo,a]=stops[j-1],[hi,b]=stops[j],t=Math.max(0,Math.min(1,(m-lo)/(hi-lo)));
    const [r,g,blue]=a.map((v,k)=>Math.round(v+(b[k]-v)*t));
    lut[i]=(255<<24)|(blue<<16)|(g<<8)|r;
  }
  return lut;
}
const tables=ramps.map(palette);
export class Elevations{
  constructor(bed,ice,terrain){
    if(bed.width!==ice.width || bed.height!==ice.height)throw Error('Elevation grid sizes differ');
    this.width=bed.width;this.height=bed.height;
    const n=bed.width*bed.height;
    this.base=new Int16Array(n);this.offset=new Int16Array(n);this.modeled=new Uint8Array(n);
    for(let i=0,j=0;i<n;i++,j+=4){
      this.base[i]=bed.data[j]*256+bed.data[j+1]-32768;
      this.offset[i]=ice.data[j]*256+ice.data[j+1]-32768;
      this.modeled[i]=ice.data[j+2];
    }
    this.baselineMaterial=new Uint8Array(n);this.material=new Uint8Array(n);this.values=new Int16Array(n);this.surface=new Int16Array(n);
    this.seaLevel=PALEO_SEA_LEVEL;this.sourceKind=new Uint8Array(n);
    this.edits=new Map();this.revision=0;
    for(let y=0;y<this.height;y++){
      let x=0;
      for(let j=terrain.rows[y];j<(terrain.rows[y+1]??terrain.runs.length);j++){
        const end=(terrain.runs[j]>>2)+1,kind=terrain.runs[j]&3;
        this.sourceKind.fill(kind,y*this.width+x,y*this.width+end);
        x=end;
      }
    }
    this.fitted=fitCoastalBed(this,PALEO_SEA_LEVEL);
    for(let i=0;i<n;i++)this.classify(i,this.sourceKind[i]);
    this.canvas=document.createElement('canvas');this.ctx=this.canvas.getContext('2d');
  }
  constrain(cell,value){
    return this.baselineMaterial[cell]===1?Math.max(LAND_MIN,value):Math.min(SEA_MAX,value);
  }
  defaultHeight(cell){
    const value=this.fitted[cell];
    if((value>PALEO_SEA_LEVEL)===(this.baselineMaterial[cell]===1))return value;
    return this.constrain(cell,this.base[cell]);
  }
  sample(lon,lat,field=this.values){
    const u=(lon/(2*Math.PI)+.5)*this.width-.5;
    const v=Math.max(0,Math.min(this.height-1,(.5-lat/Math.PI)*this.height-.5));
    const col=Math.floor(u),row=Math.floor(v),x=((col%this.width)+this.width)%this.width;
    const r=(x+1)%this.width,a=row*this.width,b=Math.min(this.height-1,row+1)*this.width;
    return interpolate(field[a+x],field[a+r],field[b+x],field[b+r],u-col,v-row);
  }
  updateValue(cell){
    const value=this.edits.get(cell)??this.defaultHeight(cell);
    const material=value>this.seaLevel?1:2;
    if(this.material[cell]!==material)this.revision++;
    this.material[cell]=material;
    // Raising the modeled bed alone must not lift the measured top of an ice sheet.
    const referenceTop=this.base[cell]+this.offset[cell]+(value-this.defaultHeight(cell));
    const top=this.offset[cell] || this.modeled[cell]?Math.max(value+1,referenceTop):value+1;
    if(this.values[cell]!==value || this.surface[cell]!==top)this.revision++;
    this.values[cell]=value;this.surface[cell]=top;
  }
  classify(cell,kind){
    const material=kind===0?(this.base[cell]>=0 || (this.offset[cell]>0 && !this.modeled[cell])?1:2):kind===2?2:1;
    this.baselineMaterial[cell]=material;this.updateValue(cell);
  }
  set(cell,m){
    if(m===null || m===this.defaultHeight(cell))this.edits.delete(cell);else this.edits.set(cell,m);
    this.updateValue(cell);
  }
  project(width,height,cx,cy,r,lon,lat,showIce,shaded=true){
    const key=[width,height,r,lon,lat,showIce,shaded,this.revision].join(',');
    if(this.key===key)return;
    this.key=key;
    // Only the smooth color field is sampled here. All boundaries stay vector paths.
    const scale=Math.min(1,720/Math.max(width,height)),w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    if(this.canvas.width!==w || this.canvas.height!==4*h){this.canvas.width=w;this.canvas.height=4*h;this.img=this.ctx.createImageData(w,h*4)}
    const pixels=new Uint32Array(this.img.data.buffer);pixels.fill(0);
    const sl=Math.sin(lat),cl=Math.cos(lat),n=w*h,tw=this.width,th=this.height;
    for(let y=0;y<h;y++){
      const b=(cy-(y+.5)*height/h)/r;
      for(let x=0;x<w;x++){
        const a=((x+.5)*width/w-cx)/r,d=1-a*a-b*b;if(d<0)continue;
        const z=Math.sqrt(d),l=lon+Math.atan2(a,z*cl-b*sl),p=Math.asin(Math.max(-1,Math.min(1,z*sl+b*cl)));
        const u=(l/(2*Math.PI)+.5)*tw-.5,v=Math.max(0,Math.min(th-1,(.5-p/Math.PI)*th-.5));
        const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,left=((ix%tw)+tw)%tw,right=(left+1)%tw;
        const top=iy*tw,bot=Math.min(th-1,iy+1)*tw;
        const c0=top+left,c1=top+right,c2=bot+left,c3=bot+right;
        
        const i=y*w+x,o=this.offset;
        const nearest=(fy<.5?(fx<.5?c0:c1):(fx<.5?c2:c3));
        const modernIce=showIce && this.material[nearest]===1 && o[nearest]>0 && !this.modeled[nearest];
        if(!shaded){
          if(modernIce)pixels[i+3*n]=0xffdfe8d6;
          continue;
        }
        const e=this.values,ground=interpolate(e[c0],e[c1],e[c2],e[c3],fx,fy);
        const topHeights=this.surface;
        const surface=interpolate(topHeights[c0],topHeights[c1],topHeights[c2],topHeights[c3],fx,fy);
        const k=Math.max(0,Math.min(22000,Math.round(ground-this.seaLevel)+12000));
        pixels[i]=tables[0][Math.min(12000,k)];pixels[i+n]=tables[1][Math.max(12001,k)];pixels[i+n*2]=tables[2][Math.max(0,Math.min(22000,Math.round(surface-this.seaLevel)+12000))];
        if(o[nearest]===0 && !this.modeled[nearest])pixels[i+2*n]=0xffdfe8d6;
        pixels[i+3*n]=modernIce?pixels[i+2*n]:0;
      }
    }
    this.ctx.putImageData(this.img,0,0);
  }
  draw(ctx,layer){
    const c=this.canvas,h=c.height/4;
    ctx.drawImage(c,0,h*layer,c.width,h,0,0,ctx.canvas.width,ctx.canvas.height);
  }
}
