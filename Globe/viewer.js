const el=id=>document.getElementById(id);
const canvas=el('globe'), ctx=canvas.getContext('2d'), rad=Math.PI/180;
const palette=['#596269','#b0785b','#9abcb1','#9892bd','#c7aa72','#b48598','#70a9b0','#96aa67','#6a92c3','#bc9277','#929799'];
const rgb=palette.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
let lon=34*rad,lat=21*rad,zoom=1,texture,source,lines=[],frames=[],pending=[],history=[],drag,dirty=false;
function pixels(url){
 return new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>{let c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d');g.drawImage(im,0,0);resolve(g.getImageData(0,0,c.width,c.height))};im.onerror=reject;im.src=url});
}
function viewport(){return [canvas.width/2,canvas.height/2,Math.min(canvas.width,canvas.height)*.475*zoom]}
function vector(l,b){return [Math.cos(b)*Math.cos(l),Math.sin(b),Math.cos(b)*Math.sin(l)]}
function inverse(x,y){
 let [cx,cy,r]=viewport(),a=(x-cx)/r,b=(cy-y)/r,d=1-a*a-b*b;if(d<0)return null;
 let z=Math.sqrt(d);return [lon+Math.atan2(a,z*Math.cos(lat)-b*Math.sin(lat)),Math.asin(Math.max(-1,Math.min(1,z*Math.sin(lat)+b*Math.cos(lat))))];
}
function sample(l,b){let w=texture.width,h=texture.height;return 4*(Math.min(h-1,Math.max(0,Math.floor((.5-b/Math.PI)*h)))*w+((Math.floor((l/(2*Math.PI)+.5)*w)%w)+w)%w)}
function project([l,b]){
 l=l*rad-lon;b*=rad;let c=Math.cos(b),z=c*Math.cos(l)*Math.cos(lat)+Math.sin(b)*Math.sin(lat);
 if(z<0)return null;let [cx,cy,r]=viewport();return [cx+r*c*Math.sin(l),cy-r*(Math.sin(b)*Math.cos(lat)-c*Math.cos(l)*Math.sin(lat))];
}
function active(f){let k=el('layer').value;return k==='all'||k===f.properties.kind||f.properties.kind==='drawn'}
function drawLine(coords,color){
 ctx.beginPath();let last=null;for(let p of coords){let q=project(p);if(q){if(last)ctx.lineTo(...q);else ctx.moveTo(...q)}last=q}ctx.strokeStyle=color;ctx.stroke();
}
function render(){
 dirty=false;if(!texture)return;let w=canvas.width,h=canvas.height,img=ctx.createImageData(w,h),out=img.data;
 let [cx,cy,r]=viewport(),sl=Math.sin(lat),cl=Math.cos(lat),coverage=el('surface').selectedIndex===1;
 for(let y=0;y<h;y++){let b=(cy-y)/r;for(let x=0;x<w;x++){
 let a=(x-cx)/r,z2=1-a*a-b*b;if(z2<0)continue;let z=Math.sqrt(z2),l=lon+Math.atan2(a,z*cl-b*sl),p=Math.asin(z*sl+b*cl),i=sample(l,p),j=4*(y*w+x);
 if(coverage){let col=rgb[source.data[i]];out[j]=col[0];out[j+1]=col[1];out[j+2]=col[2]}else{out[j]=texture.data[i];out[j+1]=texture.data[i+1];out[j+2]=texture.data[i+2]}out[j+3]=255}}
 ctx.putImageData(img,0,0);for(let f of lines)if(active(f))drawLine(f.geometry.coordinates,f.properties.kind==='ice'?'#ffbf68':f.properties.kind==='water'?'#56f4e0':'#ff8291');
 drawLine(pending,'#ff8291');for(let p of pending){let q=project(p);if(q){ctx.fillStyle='#ff8291';ctx.fillRect(q[0]-2,q[1]-2,4,4)}}
}
function refresh(){if(!dirty){dirty=true;requestAnimationFrame(render)}}
function location(e){let rect=canvas.getBoundingClientRect();return [(e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height]}
function degrees(p){return [((p[0]/rad+180)%360+360)%360-180,p[1]/rad]}
function info(p){let i=sample(...p),s=source.data[i];el('readout').textContent=degrees(p).map(n=>n.toFixed(2)+'°').join(', ')+' · XYZ '+vector(...p).map(n=>n.toFixed(4)).join(', ')+' · '+(s?frames[s-1].name:'No observation')}
canvas.onpointerdown=e=>{
 if(!texture)return;let [x,y]=location(e),p=inverse(x,y);if(!p)return;info(p);
 let tool=el('mode').value;canvas.setPointerCapture(e.pointerId);
 if(tool==='Draw line'){pending.push(degrees(p));refresh()}
 if(tool==='Navigate')drag={x,y,lon,lat};
 if(tool==='Move vertex'){let best=15,hit;for(let f of lines)if(active(f))f.geometry.coordinates.forEach((v,i)=>{let q=project(v);if(q){let d=Math.hypot(x-q[0],y-q[1]);if(d<best){best=d;hit=[f,i]}}});if(hit){let [f,i]=hit,old=f.geometry.coordinates[i];history.push(()=>f.geometry.coordinates[i]=old);drag={hit}}else el('status').textContent='Show a line layer and select a visible vertex.'}
};
canvas.onpointermove=e=>{if(!drag)return;let [x,y]=location(e);if(drag.hit){let p=inverse(x,y);if(p){let [f,i]=drag.hit;f.geometry.coordinates[i]=degrees(p);info(p)}}else{let r=viewport()[2];lon=drag.lon-(x-drag.x)/r;lat=Math.max(-1.56,Math.min(1.56,drag.lat+(y-drag.y)/r))}refresh()};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.6,Math.min(8,zoom*Math.exp(-e.deltaY*.001)));refresh()};
el('layer').onchange=el('surface').onchange=refresh;
el('finish').onclick=()=>{if(pending.length<2)return;lines.push({type:'Feature',properties:{kind:'drawn'},geometry:{type:'LineString',coordinates:pending}});history.push(()=>lines.pop());pending=[];refresh()};
el('undo').onclick=()=>{if(pending.length)pending.pop();else history.pop()?.();refresh()};
el('save').onclick=()=>{if(pending.length){el('status').textContent='Finish or undo the current line before exporting.';return}let data=lines.map(f=>({...f,properties:{...f.properties,unitXYZ:f.geometry.coordinates.map(([l,b])=>vector(l*rad,b*rad))}}));let url=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',features:data})]));let a=document.createElement('a');a.href=url;a.download='globe-edits.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
el('open').onclick=()=>el('file').click();
el('file').onchange=async e=>{try{let fc=JSON.parse(await e.target.files[0].text());if(fc.type!=='FeatureCollection'||!Array.isArray(fc.features)||!fc.features.every(f=>f.properties&&f.geometry?.type==='LineString'&&f.geometry.coordinates.length>=2&&f.geometry.coordinates.every(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[1])<=90)))throw Error('Expected GeoJSON lines');let old=lines;history.push(()=>lines=old);lines=fc.features;pending=[];el('layer').value='all';refresh()}catch(err){el('status').textContent=err.message}e.target.value=''};
new ResizeObserver(()=>{let scale=Math.min(1,850/Math.max(canvas.clientWidth,canvas.clientHeight));canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale));canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale));refresh()}).observe(canvas);
try{let [t,s,f,fc]=await Promise.all([pixels('atlas.png'),pixels('sources.png'),fetch('fit.json').then(r=>r.json()),fetch('traces.geojson').then(r=>r.json())]);texture=t;source=s;frames=f;lines=fc.features;el('status').textContent=lines.length+' candidate lines · 10 views. Export to keep your edits.';refresh()}catch(err){el('status').textContent='Could not load local data. Run the server described in README.'}
