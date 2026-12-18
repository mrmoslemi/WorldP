// Fields are evaluated on the sphere and seeded once per stroke, so dragging
// across a longitude seam or retracing a path does not re-roll the peaks.
export const landformTools=['mountains','expand','soften','reclaim'];
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const clampBed=m=>Math.max(-12000,Math.min(10000,Math.round(m)));

export function landformStamp(editor,tool,lon,lat,radius,stroke){
  const e=editor.elevations,sea=e.seaLevel,w=editor.width,h=editor.height;
  const original=cell=>stroke.heights?.has(cell)?(stroke.heights.get(cell)??e.defaultHeight(cell)):e.values[cell];
  if(!stroke.waves){
    stroke.waves=Array.from({length:5},(_,i)=>{
      const az=Math.random()*2*Math.PI,z=Math.random()*2-1,k=(2+i*1.6)/radius;
      const span=Math.sqrt(1-z*z)*k;
      return [span*Math.cos(az),span*Math.sin(az),z*k,Math.random()*2*Math.PI];
    });
  }
  const sources=new Map();
  let foot=Infinity;
  // Include peaks just outside the brush. Keep one summit per neighborhood.
  if(tool==='expand' || tool==='soften'){
    const reach=radius*1.6,cy=(.5-lat/Math.PI)*h-.5,cx=(.5+lon/(2*Math.PI))*w-.5;
    const spacing=Math.max(1,radius*h/Math.PI/4);
    for(let y=Math.max(0,Math.ceil(cy-reach*h/Math.PI));y<=Math.min(h-1,Math.floor(cy+reach*h/Math.PI));y++){
      const phi=(.5-(y+.5)/h)*Math.PI,cos=Math.cos(phi);
      const span=Math.acos(Math.max(-1,Math.min(1,(Math.cos(reach)-Math.sin(phi)*Math.sin(lat))/(cos*Math.cos(lat)))))*w/(2*Math.PI);
      const first=Math.ceil(cx-span);
      for(let x=first;x<=Math.min(first+w-1,Math.floor(cx+span));x++){
        const bed=original(editor.cell(x,y));
        if(bed<=sea)continue;
        foot=Math.min(foot,bed);
        if(tool!=='expand' || bed<sea+350)continue;
        const key=Math.floor((x-cx)*cos/spacing)+','+Math.floor((y-cy)/spacing);
        if(!sources.has(key)||sources.get(key).bed<bed){
          const l=((x+.5)/w-.5)*2*Math.PI;
          sources.set(key,{bed,x:cos*Math.cos(l),y:cos*Math.sin(l),z:Math.sin(phi)});
        }
      }
    }
  }
  const peaks=[...sources.values()],spread=2*Math.sin(.55*radius/2);
  return (cell,l,phi,distance)=>{
    const start=original(cell),old=e.values[cell],u=distance/radius;
    if(u>=1 || (tool==='reclaim'?start>sea:start<=sea))return old;
    const z=Math.sin(phi),c=Math.cos(phi),x=c*Math.cos(l),y=c*Math.sin(l);
    const edge=smooth(1-u);
    let target=start;
    if(tool==='soften'){
      target=start-Math.max(0,start-foot)*edge*editor.landformStrength;
    }else if(tool==='reclaim'){
      const depth=sea-start;
      // The zero crossing is at 70% radius, even over a deep ocean trench.
      target=u<.7?sea+1+39*smooth(1-u/.7):sea-depth*smooth((u-.7)/.3);
    }else{
      let wave=0;
      for(const [a,b,c,phase] of stroke.waves)wave+=Math.cos(a*x+b*y+c*z+phase);
      const relief=(wave+5)/10;
      if(tool==='mountains'){
        target+=editor.peakRise*edge*(.15+1.65*relief*relief);
      }else{
        let shoulder=start;
        for(const peak of peaks){
          const dx=x-peak.x,dy=y-peak.y,dz=z-peak.z,dist2=dx*dx+dy*dy+dz*dz;
          if(dist2<spread*spread)shoulder=Math.max(shoulder,sea+(peak.bed-sea)*smooth(1-Math.sqrt(dist2)/spread));
        }
        target+=(shoulder-start)*edge*editor.landformStrength*(.65+.35*relief);
      }
    }
    const bed=clampBed(target);
    return tool==='soften'?Math.min(old,bed):Math.max(old,bed);
  };
}
