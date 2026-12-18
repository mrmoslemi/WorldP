import {landformStamp,landformTools} from './landforms.js';
import {SmoothingGrid} from './smoothing.js?v=waterline';
import {PALEO_SEA_LEVEL} from './elevation.js?v=waterline';
const coverBits={forest:16,jungle:32,desert:48,grassland:64};
const coverMask=112;
export function coverName(state){
  return ['','Forest','Jungle','Desert','Grassland'][(state&coverMask)>>4] || '';
}
// Store only changed cells. The source and elevation grids remain evidence for the base map.
export class TerrainEditor {
  constructor(width, height, runs, tileSize=128, elevations) {
    this.width=width;
    this.height=height;
    this.runs=runs;
    this.rows=new Uint32Array(height);
    for(let i=0,y=0;i<runs.length;i++) if((runs[i]>>2)===width-1 && ++y<height)this.rows[y]=i+1;
    this.edits = new Map();
    this.elevations=elevations;
    this.heightChange=100;
    this.peakRise=1800;this.landformStrength=.7;
    this.showElevation=true;this.showCoasts=false;
    this.showForests=this.showIce=true;
    this.groundLayer={cell:(x,y)=>this.cell(x,y),kind:cell=>this.state(cell)&3};
    this.iceLayer={cell:(x,y)=>this.cell(x,y),kind:cell=>this.state(cell)===5?3:2};
    this.coverLayer={cell:(x,y)=>this.cell(x,y),kind:cell=>{
      const cover=(this.storedState(cell)&coverMask)>>4;
      return cover?4+cover:2;
    }};
    this.smoothing=new SmoothingGrid(this);
    this.tileSize=tileSize;
    this.dirtyTiles=new Set();
    this.dirtyCoasts=new Set();

  }

  cell(x,y) {
    const {width,height} = this;
    return Math.max(0, Math.min(height-1,y))*width + ((x%width)+width)%width;
  }

  base(cell) {
    const x=cell%this.width;
    let i=this.rows[Math.floor(cell/this.width)];
    while((this.runs[i]>>2)<x)i++;
    return this.runs[i]&3;
  }

  sourceState(cell) {
    const kind=this.elevations?.sourceKind[cell]??this.base(cell);
    return kind===3?5:kind; // bit 2 stores ice, low two bits store ground.
  }

  initial(cell) { return this.sourceState(cell); }
  storedState(cell) { return this.edits.get(cell) ?? this.initial(cell); }
  fullState(cell) {
    const stored=this.storedState(cell),e=this.elevations;
    return e && (stored || e.edits.has(cell) || e.material[cell]!==e.baselineMaterial[cell])?(stored&~3)|e.material[cell]:stored;
  }
  state(cell) { return this.fullState(cell)&7; }

  kind(cell) {
    const state=this.state(cell);
    return this.showIce && state===5?3:state&3;
  }

  invalidate(cell) {
    const x=cell%this.width,y=Math.floor(cell/this.width);
    this.smoothing.rows.delete(y);
    this.dirtyTiles.add((y-y%this.tileSize)*this.width+x-x%this.tileSize);
  }

  get usesOriginalGeometry(){
    return this.elevations?.seaLevel===PALEO_SEA_LEVEL && !this.edits.size && !this.elevations.edits.size;
  }

  setSeaLevel(level){
    const e=this.elevations;
    if(level===e.seaLevel)return;
    const {width,height,tileSize}=this;
    e.seaLevel=level;
    for(let y=0;y<height;y++){
      let lastTile=-1;
      for(let x=0,cell=y*width;x<width;x++,cell++){
        const material=e.values[cell]>level?1:2;
        if(material===e.material[cell])continue;
        e.material[cell]=material;
        const tile=x-x%tileSize;
        if(lastTile!==tile){
          this.dirtyTiles.add((y-y%tileSize)*width+tile);
          lastTile=tile;
        }
      }
      if(lastTile!==-1)this.smoothing.rows.delete(y);
    }
    e.revision++;
  }

  invalidateCoast(cell){
    // A changed center belongs to quads on both sides of any tile seam.
    const x=cell%this.width,y=Math.floor(cell/this.width),size=this.tileSize;
    for(const j of [Math.max(0,y-1),y])for(const i of [(x+this.width-1)%this.width,x]){
      this.dirtyCoasts.add((j-j%size)*this.width+i-i%size);
    }
  }

  setHeight(cell,m){
    const previous=this.state(cell);
    this.elevations.set(cell,m);
    this.invalidateCoast(cell);
    if(this.state(cell)!==previous)this.invalidate(cell);
  }

  set(cell,state) {
    const oldGround=this.storedState(cell)&3;
    this.invalidate(cell);
    if(state===null || state===this.initial(cell))this.edits.delete(cell);
    else this.edits.set(cell,state);
    const ground=this.storedState(cell)&3;
    if(ground!==oldGround){
      this.invalidateCoast(cell);
      this.elevations?.classify(cell,ground);
    }

  }

  stamp([lon,lat],radius,tool,undo) {
    const {width,height} = this;
    const row = (.5-lat/Math.PI)*height-.5;
    const col = (.5+lon/(2*Math.PI))*width-.5;
    const reach = radius*height/Math.PI;
    const sculpt=landformTools.includes(tool)?landformStamp(this,tool,lon,lat,radius,undo):null;
    const changes = [];
    const smooth=tool==='smooth' || tool==='smoothIce';
    const filterRadius=Math.max(2.5*Math.PI/height,radius*.65);
    for (let y=Math.max(0,Math.ceil(row-reach)); y<=Math.min(height-1,Math.floor(row+reach)); y++) {
      const phi = (.5-(y+.5)/height)*Math.PI;
      const limit = (Math.cos(radius)-Math.sin(phi)*Math.sin(lat))/(Math.cos(phi)*Math.cos(lat));
      const span = Math.acos(Math.max(-1,Math.min(1,limit)))*width/(2*Math.PI);
      const start = Math.ceil(col-span);
      const slices=smooth?this.smoothing.slices(y,filterRadius):null;
      for (let x=start; x<=Math.min(Math.floor(col+span),start+width-1); x++) {
        const cell = this.cell(x,y);
        const before=this.fullState(cell),previous=before&7,ground=previous&3;
        if(sculpt || tool==='elevation' || tool===2 || tool==='resetElevation' || tool===0){
          const e=this.elevations,old=e.values[cell];
          let height=e.defaultHeight(cell);
          if(tool===2)height=Math.min(old,Math.max(-12000,e.seaLevel-1));
          if(sculpt || tool==='elevation'){
            const dl=(x-col)*2*Math.PI/width;
            const distance=Math.acos(Math.max(-1,Math.min(1,Math.sin(lat)*Math.sin(phi)+Math.cos(lat)*Math.cos(phi)*Math.cos(dl))));
            if(sculpt)height=sculpt(cell,((x+.5)/width-.5)*2*Math.PI,phi,distance);
            else {
              const t=Math.max(0,Math.min(1,(1-distance/radius)*2));
              // Use the bed at pointer-down and the strongest coverage so overlapping
              // stamps in a single stroke cannot accumulate or undo one another.
              const start=undo.heights?.has(cell)?(undo.heights.get(cell)??e.defaultHeight(cell)):old;
              const change=Math.sign(this.heightChange)*Math.round(Math.abs(this.heightChange)*t*t*(3-2*t));
              const candidate=Math.max(-12000,Math.min(10000,start+change));
              height=this.heightChange>=0?Math.max(old,candidate):Math.min(old,candidate);
            }
          }
          if(old!==height || ((tool==='resetElevation' || tool===0) && e.edits.has(cell))){
            undo.heights??=new Map();
            if(!undo.heights.has(cell))undo.heights.set(cell,e.edits.get(cell)??null);
            this.setHeight(cell,tool==='resetElevation' || tool===0?null:height);
          }
          if(tool!==0)continue;
        }
        let value=previous;
        if(tool===3 && this.elevations.material[cell]===1)value=previous|4;
        if(tool==='eraseIce')value=ground;
        if(tool===0)value=this.sourceState(cell);
        if(smooth)value=this.smoothing.state(x,previous,slices,tool==='smoothIce');
        value|=before&coverMask;
        if(Object.hasOwn(coverBits,tool) && this.elevations.material[cell]===1)value=(value&~(coverMask|4))|coverBits[tool];
        if(tool==='eraseForest' && (value&coverMask)===coverBits.forest)value&=~coverMask;
        if(tool==='eraseCover')value&=~coverMask;
        if(tool===0)value=this.initial(cell);
        if(tool===0?this.storedState(cell)===this.initial(cell):before===value)continue;
        const stored=this.storedState(cell);
        if(!undo.has(cell))undo.set(cell,stored);
        changes.push([cell,value,stored]);
      }
    }
    for(const [cell,value,stored] of changes){
      if(tool===0){this.set(cell,this.initial(cell));continue}
      const next=value&3;
      if(smooth && next!==(this.state(cell)&3)){
        const e=this.elevations;
        undo.heights??=new Map();
        if(!undo.heights.has(cell))undo.heights.set(cell,e.edits.get(cell)??null);
        this.setHeight(cell,next===1?Math.min(10000,e.seaLevel+5):Math.max(-12000,e.seaLevel-1));
      }
      this.set(cell,(value&~3)|(stored&3));
    }
  }

  serialize() {
    const coast=[],ice=[],forests=[],landTypes=[];
    for(const [cell,state] of [...this.edits].sort((a,b)=>a[0]-b[0])){
      const source=this.initial(cell);
      const cover=coverName(state);
      if(cover==='Forest')forests.push([cell,true]);
      else if(cover)landTypes.push([cell,cover.toLowerCase()]);
      if((state&3)!==(source&3))coast.push([cell,state&3]);
      if((state&4)!==(source&4))ice.push([cell,Boolean(state&4)]);
    }
    return {version:5,landTypes,seaLevel:this.elevations.seaLevel,width:this.width,height:this.height,coast,ice,forests,elevations:[...this.elevations.edits].sort((a,b)=>a[0]-b[0])};
  }

  validate(data) {
    const valid=(entries,values)=>Array.isArray(entries) && entries.every(v=>Array.isArray(v)
      && v.length===2 && Number.isInteger(v[0]) && v[0]>=0 && v[0]<this.width*this.height && values(v[1]));
    if(!data || (data.seaLevel!==undefined && (!Number.isInteger(data.seaLevel) || data.seaLevel< -12000 || data.seaLevel>9999)) || data.width!==this.width || data.height!==this.height ||
       !([2,3,4,5].includes(data.version) ? (data.version!==5 || valid(data.landTypes,v=>['jungle','desert','grassland'].includes(v))) && valid(data.coast,v=>[0,1,2].includes(v)) && valid(data.ice,v=>typeof v==='boolean') && valid(data.mountains??[],v=>typeof v==='boolean') && valid(data.forests??[],v=>typeof v==='boolean') && (data.version===2 || valid(data.elevations,v=>Number.isInteger(v) && v>=-12000 && v<=10000))
         : data.version===undefined && valid(data.cells,v=>[1,2,3].includes(v))))throw Error('Invalid terrain edit grid');
  }

  replace(data) {
    this.validate(data);
    this.setSeaLevel(data.seaLevel??PALEO_SEA_LEVEL);
    for(const cell of this.edits.keys())this.set(cell,null);
    const e=this.elevations;
    for(const cell of e.edits.keys())this.setHeight(cell,null);
    if([2,3,4,5].includes(data.version)){
      for(const [cell,ground] of data.coast)this.set(cell,(this.storedState(cell)&~3)|ground);
      for(const [cell,ice] of data.ice)this.set(cell,(this.storedState(cell)&~4)|(ice?4:0));
      if(data.version===2){
        for(const [cell,on] of data.mountains??[])this.setHeight(cell,e.constrain(cell,on?Math.max(1000,e.base[cell]):Math.min(999,e.base[cell])));
      }else for(const [cell,m] of data.elevations)this.setHeight(cell,data.version>=4?m:e.constrain(cell,m));
      if(data.version===5)for(const [cell,type] of data.landTypes)this.set(cell,(this.storedState(cell)&~coverMask)|coverBits[type]);
      for(const [cell,on] of data.forests??[])this.set(cell,(this.storedState(cell)&~coverMask)|(on?16:0));
    }else{
      for(const [cell,kind] of data.cells)this.set(cell,kind===3?5:kind);
    }
  }
}
