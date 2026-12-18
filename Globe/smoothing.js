// Row prefix sums turn each latitude slice of a spherical cap into two lookups.
export class SmoothingGrid {
  constructor(editor) {
    this.editor=editor;
    this.rows=new Map();
  }

  row(y) {
    if(this.rows.has(y))return this.rows.get(y);
    const {width,runs,rows,edits}=this.editor;
    const prefix=new Uint16Array((width+1)*3);
    let countLand=0,countSea=0,countIce=0,run=rows[y];
    for(let x=0;x<width;x++){
      if(x>(runs[run]>>2))run++;
      const kind=runs[run]&3;
      const cell=y*width+x,stored=edits.get(cell)??(kind===3?5:kind);
      const e=this.editor.elevations;
      const state=e && (stored || e.edits.has(cell) || e.material[cell]!==e.baselineMaterial[cell])?(stored&~3)|e.material[cell]:stored;
      countLand+=Number((state&3)===1);
      countSea+=Number((state&3)===2);
      countIce+=Number((state&7)===5);
      const i=3*(x+1);
      prefix[i]=countLand;prefix[i+1]=countSea;prefix[i+2]=countIce;
    }
    if(this.rows.size>=256)this.rows.delete(this.rows.keys().next().value);
    this.rows.set(y,prefix);
    return prefix;
  }

  slices(y,radius) {
    const {width,height}=this.editor,step=Math.PI/height;
    const phi=Math.PI/2-(y+.5)*step,extent=Math.floor(radius/step);
    const slices=[];
    for(let j=Math.max(0,y-extent);j<=Math.min(height-1,y+extent);j++){
      const lat=Math.PI/2-(j+.5)*step,weight=Math.cos(lat);
      const limit=(Math.cos(radius)-Math.sin(phi)*Math.sin(lat))/(Math.cos(phi)*weight);
      const half=Math.floor(Math.acos(Math.max(-1,Math.min(1,limit)))*width/(2*Math.PI));
      slices.push({row:this.row(j),half,count:Math.min(width,2*half+1),weight});
    }
    return slices;
  }

  state(x,previous,slices,iceOnly){
    let land=0,sea=0,ice=0,total=0;
    const width=this.editor.width,last=3*width;
    for(const {row,half,count,weight} of slices){
      const start=((x-half)%width+width)%width,end=start+count;
      const a=3*start,b=3*(end>width?end-width:end);
      const wraps=end>width;
      land+=weight*(row[b]-row[a]+(wraps?row[last]:0));
      sea+=weight*(row[b+1]-row[a+1]+(wraps?row[last+1]:0));
      ice+=weight*(row[b+2]-row[a+2]+(wraps?row[last+2]:0));
      total+=weight*count;
    }
    const ground=previous&3;
    if(iceOnly)return ground===1?(ice*2>total?5:1):previous;
    const next=land*2>total?1:sea*2>total?2:ground;
    if(next!==1)return next===ground?previous:next;
    const difference=2*ice-land;
    return 1|(Math.abs(difference)<1e-8?(previous&4):difference>0?4:0);
  }
}
