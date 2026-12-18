// Fit the reference bathymetry to the authored land mask. Distances are in km.
export function fitCoastalBed(model, level){
  const {width:w,height:h,sourceKind,base,offset,modeled}=model;
  // A single, low neck through the Mozambique Channel, anchored inside both shores.
  for(let y=0;y<h;y++){
    const lat=90-(y+.5)*180/h;
    if(Math.abs(lat+16)>.5)continue;
    for(let x=Math.floor(220*w/360);x<Math.ceil(226*w/360);x++){
      const lon=(x+.5)*360/w-180;
      const axis=-16+.17*Math.sin((lon-40)*Math.PI/3);
      if(Math.abs(lat-axis)<.15)sourceKind[y*w+x]=1;
    }
  }
  const land=new Uint8Array(w*h),dist=new Float32Array(w*h);
  for(let i=0;i<land.length;i++){
    const k=sourceKind[i];
    land[i]=k===0?Number(base[i]>=0 || (offset[i]>0 && !modeled[i])):Number(k!==2);
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=land[i];
    const shore=land[y*w+(x+1)%w]!==k || land[y*w+(x+w-1)%w]!==k ||
      (y>0 && land[i-w]!==k) || (y+1<h && land[i+w]!==k);
    dist[i]=shore?0:Infinity;
  }
  const dy=20015/h;
  // Sweep in both latitude directions; relax each circular row across the dateline.
  for(const step of [1,-1,1,-1]){
    for(let y=step===1?0:h-1;y>=0 && y<h;y+=step){
      const start=y*w,prev=start-step*w;
      const dx=40030/w*Math.cos(((y+.5)/h-.5)*Math.PI),diag=Math.hypot(dx,dy);
      if(prev>=0 && prev<w*h)for(let x=0;x<w;x++){
        dist[start+x]=Math.min(dist[start+x],dist[prev+x]+dy,
          dist[prev+(x+1)%w]+diag,dist[prev+(x+w-1)%w]+diag);
      }
      for(let repeat=0;repeat<2;repeat++){
        for(let x=0,last=dist[start+w-1];x<w;x++)last=dist[start+x]=Math.min(dist[start+x],last+dx);
        for(let x=w-1,last=dist[start];x>=0;x--)last=dist[start+x]=Math.min(dist[start+x],last+dx);
      }
    }
  }
  const fitted=new Int16Array(w*h);
  for(let i=0;i<fitted.length;i++){
    const sign=land[i]?1:-1,d=dist[i],reference=sign*(base[i]-level);
    // Wrong-side reference heights describe a different coastline. Limit the
    // inferred relief to low hills or submerged banks even far from shore.
    const slope=land[i]?1.5:9,limit=land[i]?450:700;
    const relief=limit*d/(d+limit/slope);
    // Blend in modeled relief where the modern reference lies on the wrong side.
    const blend=Math.max(0,Math.min(1,(20-reference)/100));
    const magnitude=Math.max(1,Math.min(1+d*(land[i]?12:20),
      Math.max(1,reference)*(1-blend)+(1+relief)*blend));
    fitted[i]=level+sign*Math.min(land[i]?9800:11800,Math.round(magnitude));
  }
  return fitted;
}
