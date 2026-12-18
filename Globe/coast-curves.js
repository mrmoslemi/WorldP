// Fair the unit-spaced shoreline, pinning tile borders and shared junctions.
// Each sample moves at most .48 cell. The quadratic midpoint spline adds at
// most .25 cell relative to the original unit polyline by convex combination.
export function coastCurve(vertices, tileX, tileY, size, editor) {
  const samples=[];
  for(let i=0;i<vertices.length;i++){
    const [x,y]=vertices[i],[nx,ny]=vertices[(i+1)%vertices.length];
    const length=Math.ceil(Math.hypot(nx-x,ny-y));
    for(let j=0;j<length;j++)samples.push([x+(nx-x)*j/length,y+(ny-y)*j/length]);
  }
  const n=samples.length;
  const weights=[1,.902,.662,.395,.192,.076,.024];
  const smoothed=samples.map(([x,y],i)=>{
    if(x===tileX || y===tileY || x===tileX+size || y===tileY+size)return [x,y,true];
    const a=editor.kind(editor.cell(x-1,y-1)),b=editor.kind(editor.cell(x,y-1));
    const c=editor.kind(editor.cell(x,y)),d=editor.kind(editor.cell(x-1,y));
    const degree=(a!==b)+(b!==c)+(c!==d)+(d!==a);
    if(degree>2)return [x,y,true];
    let dx=0,dy=0,total=1;
    for(let k=1;k<weights.length;k++){
      const left=samples[(i+n-(k%n))%n],right=samples[(i+k)%n],w=weights[k];
      dx+=(left[0]+right[0]-2*x)*w;dy+=(left[1]+right[1]-2*y)*w;total+=2*w;
    }
    const scale=Math.min(.8/total,.48/(Math.hypot(dx,dy)||1));
    return [x+dx*scale,y+dy*scale,false];
  });
  const result=[];
  // Drop only nearly collinear samples. Keep short chords for globe projection.
  let anchor,previous,chunk=[];
  function append(point) {
    if(!anchor){anchor=previous=point;result.push(point);return}
    const dx=point[0]-anchor[0],dy=point[1]-anchor[1],length=Math.hypot(dx,dy);
    if(length>8 || chunk.some(q=>Math.abs(dx*(q[1]-anchor[1])-dy*(q[0]-anchor[0]))>.012*length)){
      result.push(previous);anchor=previous;chunk=[];
    }
    chunk.push(point);previous=point;
  }
  for(let i=0;i<n;i++){
    const a=smoothed[(i+n-1)%n],b=smoothed[i],c=smoothed[(i+1)%n];
    const start=[(a[0]+b[0])/2,(a[1]+b[1])/2],end=[(b[0]+c[0])/2,(b[1]+c[1])/2];
    append(start);
    if(b[2]){append(b);continue}
    for(const t of [.25,.5,.75]){
      const u=1-t;
      append([u*u*start[0]+2*u*t*b[0]+t*t*end[0],u*u*start[1]+2*u*t*b[1]+t*t*end[1]]);
    }
  }
  append(result[0]);result.push(previous);
  return result;
}

// Trace complete material regions for a changed tile, including holes.
// Clockwise turns keep diagonally touching cells as separate regions.
export function editedRings(editor,x,y,size,kinds=[0,1,3]) {
  const stride=size+1, values=new Uint8Array(size*size),rings=[];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++)values[j*size+i]=editor.kind(editor.cell(x+i,y+j));
  for(const kind of kinds){
    const edges=new Map(),delta=[1,stride,-1,-stride];
    function edge(start,dir){edges.set(start,(edges.get(start)||0)|(1<<dir))}
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const k=j*size+i;if(values[k]!==kind)continue;
      const v=j*stride+i;
      if(j===0 || values[k-size]!==kind)edge(v,0);
      if(i===size-1 || values[k+1]!==kind)edge(v+1,1);
      if(j===size-1 || values[k+size]!==kind)edge(v+stride+1,2);
      if(i===0 || values[k-1]!==kind)edge(v+stride,3);
    }
    while(edges.size){
      const start=edges.keys().next().value,vertices=[];
      let v=start,dir=Math.log2(edges.get(v)&-edges.get(v));
      do{
        vertices.push([x+v%stride,y+Math.floor(v/stride)]);
        const left=edges.get(v)&~(1<<dir);
        if(left)edges.set(v,left);else edges.delete(v);
        v+=delta[dir];
        if(v!==start){
          const mask=edges.get(v);
          dir=[(dir+1)%4,dir,(dir+3)%4].find(d=>mask&(1<<d));
        }
      }while(v!==start);
      rings.push({kind,vertices});
    }
  }
  return rings;
}
