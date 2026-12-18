// Each quad of bed samples is split NW–SE. Sampling and vector clipping use
// exactly the same two planes, including the wrapped longitude seam.
export function interpolate(a,b,c,d,x,y){
  return x>=y?a+(b-a)*x+(d-b)*y:a+(d-c)*x+(c-a)*y;
}

export function landRings(model,tx,ty,size,onCoast){
  const {width:w,height:h,values,seaLevel}=model;
  const x1=tx+size,y0=ty===0?-1:ty,y1=Math.min(h,ty+size);
  const height=(x,y)=>values[Math.max(0,Math.min(h-1,y))*w+x%w]-seaLevel;
  const node=(x,y)=>[x+.5,Math.max(0,Math.min(h,y+.5)),height(x,y)];
  const edges=new Map();
  function link(a,b){
    const key=a[0]+','+a[1],end=b[0]+','+b[1];
    if(key===end)return;
    const outgoing=edges.get(key)??[];
    outgoing.push({a,end});edges.set(key,outgoing);
  }
  function crossing(a,b){
    // Use identical arithmetic on either side of a shared triangle edge.
    if(a[2]>b[2])[a,b]=[b,a];
    const t=-a[2]/(b[2]-a[2]);
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  }
  function triangle(a,b,c){
    let enter,exit;
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      if(p[2]>0 && q[2]<=0)exit=crossing(p,q);
      if(p[2]<=0 && q[2]>0)enter=crossing(p,q);
    }
    if(exit){
      link(exit,enter);
      if(onCoast && (exit[0]!==enter[0] || exit[1]!==enter[1]))onCoast(exit,enter);
    }
  }
  function border(a,b){
    if(a[2]>0 && b[2]>0)link(a,b);
    else if(a[2]>0)link(a,crossing(a,b));
    else if(b[2]>0)link(crossing(a,b),b);
  }
  for(let y=y0;y<y1;y++)for(let x=tx;x<x1;x++){
    const a=height(x,y)>0,b=height(x+1,y)>0,c=height(x,y+1)>0,d=height(x+1,y+1)>0;
    if(a===b && a===c && a===d)continue;
    const nw=node(x,y),ne=node(x+1,y),sw=node(x,y+1),se=node(x+1,y+1);
    triangle(nw,ne,se);triangle(nw,se,sw);
  }
  for(let x=tx;x<x1;x++){
    border(node(x,y0),node(x+1,y0));border(node(x+1,y1),node(x,y1));
  }
  for(let y=y0;y<y1;y++){
    border(node(tx,y+1),node(tx,y));border(node(x1,y),node(x1,y+1));
  }
  const rings=[];
  while(edges.size){
    const start=edges.keys().next().value,ring=[];
    let key=start;
    do{
      const outgoing=edges.get(key),edge=outgoing.pop();
      if(!outgoing.length)edges.delete(key);
      ring.push(edge.a);key=edge.end;
    }while(key!==start);
    if(ring.length>=3)rings.push(ring);
  }
  return rings;
}
