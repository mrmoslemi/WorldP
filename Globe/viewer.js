import {localAtlas,loadDiskAtlas,saveDiskAtlas} from './local-save.js?v=disk';
import {TerrainEditor,coverName} from './terrain.js?v=landforms2';
import {VectorSurface} from './vector-surface.js?v=biomes';
import {Elevations,PALEO_SEA_LEVEL} from "./elevation.js?v=layers";
let editor, surfaceMap, source, inspectionId=0;
const el=id=>document.getElementById(id);
const canvas=el('globe'), ctx=canvas.getContext('2d'), rad=Math.PI/180;
let lon=34*rad,lat=21*rad,zoom=1,lines=[],frames=[],pending=[],history=[],drag,dirty=false;
function pixels(url){
 return new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>{let c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d');g.drawImage(im,0,0);resolve(g.getImageData(0,0,c.width,c.height))};im.onerror=reject;im.src=url});
}
function viewport(){return [canvas.width/2,canvas.height/2,Math.min(canvas.width,canvas.height)*.375*zoom]}
function vector(l,b){return [Math.cos(b)*Math.cos(l),Math.sin(b),Math.cos(b)*Math.sin(l)]}
function inverse(x,y){
 let [cx,cy,r]=viewport(),a=(x-cx)/r,b=(cy-y)/r,d=1-a*a-b*b;if(d<0)return null;
 let z=Math.sqrt(d);return [lon+Math.atan2(a,z*Math.cos(lat)-b*Math.sin(lat)),Math.asin(Math.max(-1,Math.min(1,z*Math.sin(lat)+b*Math.cos(lat))))];
}
function sample(l,b){let w=editor.width,h=editor.height;return 4*(Math.min(h-1,Math.max(0,Math.floor((.5-b/Math.PI)*h)))*w+((Math.floor((l/(2*Math.PI)+.5)*w)%w)+w)%w)}
function project([l,b]){
 l=l*rad-lon;b*=rad;let c=Math.cos(b),z=c*Math.cos(l)*Math.cos(lat)+Math.sin(b)*Math.sin(lat);
 if(z<0)return null;let [cx,cy,r]=viewport();return [cx+r*c*Math.sin(l),cy-r*(Math.sin(b)*Math.cos(lat)-c*Math.cos(l)*Math.sin(lat))];
}
function active(f){if(f.properties.kind==='ice' && !editor?.showIce)return false;let k=el('layer').value;return k==='all'||k===f.properties.kind||f.properties.kind==='drawn'}
function drawLine(coords,color){
 ctx.beginPath();let last=null;for(let p of coords){let q=project(p);if(q){if(last)ctx.lineTo(...q);else ctx.moveTo(...q)}last=q}ctx.strokeStyle=color;ctx.stroke();
}
const graticule=[];
for(let b=-60;b<=60;b+=30)graticule.push(Array.from({length:181},(_,i)=>[i*2-180,b]));
for(let l=-180;l<180;l+=30)graticule.push(Array.from({length:91},(_,i)=>[l,i*2-90]));
let showGrid=true,spacePan=false;
function syncControls(){
 const mode=el('mode').value;
 for(const button of document.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
 el('undo').disabled=!pending.length && !history.length;
 el('finish').disabled=pending.length<2;
 el('zoomValue').value=Number(zoom.toFixed(1))+'×';
 el('zoomOut').disabled=zoom<=.6;el('zoomIn').disabled=zoom>=24;
 el('grid').setAttribute('aria-pressed',String(showGrid));
 const [l,b]=degrees([lon,lat]);
 el('coordinates').textContent=Math.abs(b).toFixed(2)+'° '+(b<0?'S':'N')+'   '+Math.abs(l).toFixed(2)+'° '+(l<0?'W':'E');
 const hints={Navigate:'Drag to rotate · Scroll to zoom',Inspect:'Click a point to inspect','Draw line':'Click to add vertices · Enter to finish','Move vertex':'Drag a visible vertex'};
 el('mapHint').textContent=hints[mode]||el('mode').selectedOptions[0].text+' · Hold Space to pan';
}
function render(){
 dirty=false;syncControls();if(!surfaceMap)return;
 surfaceMap.draw(ctx,viewport(),lon,lat,editor);
 if(showGrid){
 ctx.save();ctx.lineWidth=canvas.width/canvas.clientWidth*.65;
 for(const line of graticule)drawLine(line,'rgba(28,53,44,.22)');
 ctx.restore();
 }
 for(let f of lines)if(active(f))drawLine(f.geometry.coordinates,f.properties.kind==='ice'?'#ffbf68':f.properties.kind==='water'?'#56f4e0':'#ff8291');
 if(el('mode').value==='Move vertex'){
 const scale=canvas.width/canvas.clientWidth;
 ctx.fillStyle='#ffde9e';
 for(const f of lines)if(active(f))for(const vertex of f.geometry.coordinates){
 const q=project(vertex);if(q)ctx.fillRect(q[0]-1.5*scale,q[1]-1.5*scale,3*scale,3*scale);
 }
 }
 drawLine(pending,'#ff8291');for(let p of pending){let q=project(p);if(q){ctx.fillStyle='#ff8291';ctx.fillRect(q[0]-2,q[1]-2,4,4)}}
}
function refresh(){if(!dirty){dirty=true;requestAnimationFrame(render)}}
function location(e){let rect=canvas.getBoundingClientRect();return [(e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height]}
function degrees(p){return [((p[0]/rad+180)%360+360)%360-180,p[1]/rad]}
async function info(p,details=true){
 if(!editor?.elevations)return;
 lastInspection=p;
 const request=++inspectionId;
 const cell=sample(...p)/4,coords=degrees(p).map(n=>n.toFixed(2)+'°').join(', ');
 const state=editor.fullState(cell),e=editor.elevations;
 const reference=e.base[cell],bed=e.sample(...p),edited=e.edits.has(cell);
 const delta=bed-e.seaLevel;
 // A flat submerged shelf can sit exactly at the datum across many cells.
 const epsilon=1e-5/editor.height;
 const shore=Math.abs(delta)<1e-7 && [-1,0,1].some(dx=>[-1,0,1].some(dy=>
   e.sample(p[0]+dx*epsilon,p[1]+dy*epsilon)>e.seaLevel+1e-7));
 const ice=editor.showIce && ((state&4) || (!(state&3) && e.offset[cell]>0 && !e.modeled[cell]));
 const kind=shore?0:delta>0?(ice?3:1):2;
 const number=m=>m.toLocaleString()+' m';
 const parts=[coords,['Coastline','Land','Sea','Ice'][kind]+(kind===1 && coverName(state)?' · '+coverName(state):'')];
 const relative=m=>{const d=m-e.seaLevel;return Math.abs(d)<1e-7?'0 m':(d>0?'+':'')+d.toLocaleString(undefined,{maximumFractionDigits:2})+' m'};
 const type=kind===2?'Seafloor':kind===3?'Bed':'Ground';
 parts.push(type+' '+relative(bed)+' (current waterline)');
 if(!(state&3))parts.push('Modern reference coverage');
 if(edited)parts.push('Edited terrain');
 if(bed!==reference || edited)parts.push('NOAA reference '+number(reference)+' (modern datum)');
 else parts.push('NOAA ETOPO 2022');
 if(kind!==3 && details && e.offset[cell]>0 && !e.modeled[cell])parts.push('NOAA modern ice surface '+number(reference+e.offset[cell])+' (modern datum)');
 if(kind===3){
 parts.push('Ice surface '+relative(e.sample(...p,e.surface))+' (current waterline)'+
   (e.modeled[cell] || !e.offset[cell]?' (The Whispering Flames model)':edited || e.surface[cell]!==reference+e.offset[cell]?' (The Whispering Flames adjustment)':' (NOAA)'));

 }
 if(details && kind===2 && reference>0)parts.push('The Whispering Flames water over modern Earth land');
 el('readout').textContent=parts.join(' · ');
 if(details){
 try{source??=pixels('sources.png');const grid=await source;
 const frame=frames[grid.data[cell*4]-1];
 if(frame && request===inspectionId)el('readout').textContent+=' · '+frame.name;
 }catch{source=null}
 }
}
function brushMode(){return ['mountains','expand','soften','reclaim','2','3','eraseIce','smoothIce','smooth','restore','elevation','forest','jungle','desert','grassland','eraseCover','resetElevation','eraseForest'].includes(el('mode').value)}
function updateBrush(){const tool=el('mode').value;el('peakControls').hidden=tool!=='mountains';el('strengthControls').hidden=!['expand','soften'].includes(tool);el('heightControls').hidden=el('mode').value!=='elevation';el('brushRing').hidden=true;el('brushControls').hidden=!brushMode();canvas.style.cursor=brushMode()?'crosshair':''}
el('mode').onchange=updateBrush;
let lastInspection;
function syncWaterline(){
 const level=editor.elevations.seaLevel;
 el('seaShift').value=level-PALEO_SEA_LEVEL;
 if(lastInspection)info(lastInspection,false);
}
function changeWaterline(shift){
 const old=editor.elevations.seaLevel,level=Math.max(-12000,Math.min(9999,shift+PALEO_SEA_LEVEL));
 if(old===level){syncWaterline();return}
 history.push(()=>{editor.setSeaLevel(old);syncWaterline()});
 editor.setSeaLevel(level);syncWaterline();refresh();
 el('status').textContent='Sea level changed · Save to keep changes';
}
el('seaShift').onchange=e=>{
 if(e.target.value!=='' && e.target.validity.valid)changeWaterline(e.target.valueAsNumber);
 else syncWaterline();
};
el('lowerSea').onclick=()=>changeWaterline(editor.elevations.seaLevel-PALEO_SEA_LEVEL-10);
el('raiseSea').onclick=()=>changeWaterline(editor.elevations.seaLevel-PALEO_SEA_LEVEL+10);
el('resetSea').onclick=()=>changeWaterline(0);
el('heightChange').oninput=()=>{
 const field=el('heightChange');
 if(editor && field.value!=='' && field.validity.valid)editor.heightChange=field.valueAsNumber;
};
el('heightChange').onchange=()=>{if(editor)el('heightChange').value=editor.heightChange};
el('peakRise').oninput=()=>{if(editor)editor.peakRise=Number(el('peakRise').value);el('peakValue').value=el('peakRise').value+' m'};
el('strength').oninput=()=>{if(editor)editor.landformStrength=Number(el('strength').value)/100;el('strengthValue').value=el('strength').value+'%'};
el('size').oninput=()=>el('sizeValue').textContent=el('size').value+'°';
canvas.addEventListener('pointermove',e=>{
 const ring=el('brushRing'),[x,y]=location(e);
 ring.hidden=spacePan || !brushMode() || !inverse(x,y);
 if(ring.hidden)return;
 const scale=canvas.clientWidth/canvas.width;
 const diameter=2*viewport()[2]*Math.sin(Number(el('size').value)*rad)*scale;
 const [cx,cy,r]=viewport(),depth=Math.sqrt(Math.max(0,1-((x-cx)/r)**2-((y-cy)/r)**2));
 Object.assign(ring.style,{left:x*scale+'px',top:y*scale+'px',width:diameter*depth+'px',height:diameter+'px',
 transform:'translate(-50%,-50%) rotate('+Math.atan2(y-cy,x-cx)+'rad)'});
});
canvas.addEventListener('pointerleave',()=>el('brushRing').hidden=true);
function brushTo(x,y){
 const radius=Number(el('size').value)*rad;
 const spacing=Math.max(1,viewport()[2]*radius*.4);
 const steps=Math.max(1,Math.ceil(Math.hypot(x-drag.x,y-drag.y)/spacing));
 for(let step=1;step<=steps;step++){
 const p=inverse(drag.x+(x-drag.x)*step/steps,drag.y+(y-drag.y)*step/steps);
 if(p)editor.stamp(p,radius,drag.tool,drag.before);
 }
 drag.x=x;drag.y=y;
 const point=inverse(x,y);if(point)info(point,false);refresh();
}
canvas.onpointerdown=e=>{
 if(!editor?.elevations || el('save').disabled || (e.button!==0 && e.button!==1))return;let [x,y]=location(e),p=inverse(x,y);if(!p)return;
 canvas.focus({preventScroll:true});
 let tool=spacePan || e.button===1?'Navigate':el('mode').value;canvas.setPointerCapture(e.pointerId);
 if(tool==='Inspect'){el('inspector').open=true;info(p)}
 if(tool!=='Navigate' && brushMode()){drag={x,y,tool:tool==='restore'?0:(Number(tool)||tool),before:new Map()};brushTo(x,y);return}
 if(tool==='Draw line'){canvas.focus({preventScroll:true});pending.push(degrees(p));refresh()}
 if(tool==='Navigate')drag={x,y,lon,lat,inspect:p};
 if(tool==='Move vertex'){let best=15*canvas.width/canvas.clientWidth,hit;for(let f of lines)if(active(f))f.geometry.coordinates.forEach((v,i)=>{let q=project(v);if(q){let d=Math.hypot(x-q[0],y-q[1]);if(d<best){best=d;hit=[f,i]}}});if(hit){let [f,i]=hit,old=f.geometry.coordinates[i];history.push(()=>f.geometry.coordinates[i]=old);drag={hit}}else el('status').textContent='Show a line layer and select a visible vertex.'}
};
canvas.onpointermove=e=>{if(!drag)return;let [x,y]=location(e);if(drag.before){brushTo(x,y);return}if(drag.hit){let p=inverse(x,y);if(p){let [f,i]=drag.hit;f.geometry.coordinates[i]=degrees(p);info(p)}}else{if(Math.hypot(x-drag.x,y-drag.y)>3)drag.inspect=null;let r=viewport()[2];lon=drag.lon-(x-drag.x)/r;lat=Math.max(-1.56,Math.min(1.56,drag.lat+(y-drag.y)/r))}refresh()};
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(e.type==="pointerup" && drag?.inspect)info(drag.inspect);
 if(drag?.before?.size || drag?.before?.heights?.size){el('status').textContent='Terrain edited · Save to keep changes';const before=drag.before;history.push(()=>{for(const [cell,value] of before)editor.set(cell,value);for(const [cell,m] of before.heights??[])editor.setHeight(cell,m)});}
 drag=null;syncControls();
};
function setZoom(value){zoom=Math.max(.6,Math.min(24,value));refresh()}
canvas.onwheel=e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.001))};
el('zoomIn').onclick=()=>setZoom(zoom*1.5);
el('zoomOut').onclick=()=>setZoom(zoom/1.5);
el('resetView').onclick=()=>{lon=34*rad;lat=21*rad;setZoom(1)};
el('grid').onclick=()=>{showGrid=!showGrid;refresh()};
function chooseMode(mode){
 el('mode').value=mode;el('mode').dispatchEvent(new Event('change'));
 if(mode==='Inspect')el('inspector').open=true;
 if(mode==='Move vertex' && !el('layer').value)el('layer').value='all';
 if(['forest','jungle','eraseForest'].includes(mode) && !el('showForests').checked)el('showForests').click();
 if(['3','eraseIce','smoothIce'].includes(mode) && !el('showIce').checked)el('showIce').click();
 refresh();
}
for(const button of document.querySelectorAll('[data-mode]')){
 button.onclick=()=>chooseMode(button.dataset.mode);
 button.setAttribute('aria-label',el('mode').querySelector('option[value="'+button.dataset.mode+'"]').text);
}
function setPanel(linework){
 el('linePanel').hidden=!linework;el('terrainPanel').hidden=linework;
 el('lineTab').setAttribute('aria-pressed',String(linework));el('terrainTab').setAttribute('aria-pressed',String(!linework));
 if(linework && brushMode() || !linework && ['Draw line','Move vertex'].includes(el('mode').value))chooseMode('Navigate');
}
el('terrainTab').onclick=()=>setPanel(false);el('lineTab').onclick=()=>setPanel(true);
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==='s'){e.preventDefault();if(e.target===el('seaShift'))e.target.blur();el('save').click();return}
 if(e.altKey || e.target.matches('input,select,textarea,[contenteditable=true]'))return;
 if((e.metaKey||e.ctrlKey) && !e.shiftKey && e.key.toLowerCase()==='z'){e.preventDefault();el('undo').click();return}
 if(e.metaKey||e.ctrlKey)return;
 if(e.code==='Space' && e.target===canvas){
   e.preventDefault();spacePan=true;canvas.style.cursor='grab';el('brushRing').hidden=true;return;
 }
 if(e.key==='Escape'){chooseMode('Navigate');return}
 if(e.key==='Enter' && el('mode').value==='Draw line' && e.target.tagName!=='BUTTON'){el('finish').click();return}
 if(e.target!==canvas)return;
 if(e.key==='+' || e.key==='=')el('zoomIn').click();
 else if(e.key==='-')el('zoomOut').click();
 else if(e.key==='ArrowLeft')lon-=.12/zoom;
 else if(e.key==='ArrowRight')lon+=.12/zoom;
 else if(e.key==='ArrowUp')lat=Math.min(1.56,lat+.12/zoom);
 else if(e.key==='ArrowDown')lat=Math.max(-1.56,lat-.12/zoom);
 else return;
 e.preventDefault();refresh();
});
function releasePan(){if(spacePan){spacePan=false;updateBrush()}}
window.addEventListener('keyup',e=>{if(e.code==='Space')releasePan()});
window.addEventListener('blur',releasePan);
for(const id of ['showIce','showForests','showElevation','showCoasts'])el(id).onchange=()=>{
 if(!editor)return;
 editor[id]=el(id).checked;el('heightKey').hidden=!editor.showElevation;inspectionId++;el('readout').textContent='';refresh();
};
el('layer').onchange=refresh;
el('finish').onclick=()=>{if(pending.length<2)return;lines.push({type:'Feature',properties:{kind:'drawn'},geometry:{type:'LineString',coordinates:pending}});history.push(()=>lines.pop());pending=[];refresh()};
el('undo').onclick=()=>{if(pending.length)pending.pop();else history.pop()?.();refresh()};
el('save').onclick=async()=>{
 if(!editor)return;
 el('save').disabled=true;
 try{
 await saveDiskAtlas({terrain:editor.serialize(),lines,pending,lon,lat,zoom,showIce:editor.showIce,showGrid,layer:el('layer').value,showForests:editor.showForests,showElevation:editor.showElevation,showCoasts:editor.showCoasts});
 el('status').textContent='Saved to disk';
 }catch(error){el('status').textContent=error.message}
 finally{el('save').disabled=false}
};
el('export').onclick=()=>{if(!editor?.elevations)return;if(pending.length){el('status').textContent='Finish or undo the current line before exporting.';return}let data=lines.map(f=>({...f,properties:{...f.properties,unitXYZ:f.geometry.coordinates.map(([l,b])=>vector(l*rad,b*rad))}}));let url=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',features:data,worldPTerrain:editor.serialize()})]));let a=document.createElement('a');a.href=url;a.download='globe-edits.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
el('open').onclick=()=>el('file').click();
el('file').onchange=async e=>{try{let fc=JSON.parse(await e.target.files[0].text());if(fc.type!=='FeatureCollection'||!Array.isArray(fc.features)||!fc.features.every(f=>f.properties&&f.geometry?.type==='LineString'&&f.geometry.coordinates.length>=2&&f.geometry.coordinates.every(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[1])<=90)))throw Error('Expected GeoJSON lines');if(fc.worldPTerrain!==undefined)editor.validate(fc.worldPTerrain);
 let old=lines,oldTerrain=editor.serialize();history.push(()=>{lines=old;editor.replace(oldTerrain);syncWaterline()});
 if(fc.worldPTerrain!==undefined){editor.replace(fc.worldPTerrain);syncWaterline()}lines=fc.features;pending=[];el('layer').value='all';refresh()}catch(err){el('status').textContent=err.message}e.target.value=''};
new ResizeObserver(()=>{let scale=Math.min(devicePixelRatio||1,2,2560/Math.max(canvas.clientWidth,canvas.clientHeight));canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale));canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale));refresh()}).observe(canvas);
async function loadLines(){
 if(typeof DecompressionStream==='function'){
 const response=await fetch('traces.geojson.gz');
 if(response.ok){
 try{return await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()}
 catch{/* Static hosts may have already decoded the gzip response. */}
 }
 }
 return fetch('traces.geojson').then(r=>r.json());
}
try{
 const heightData=Promise.allSettled([pixels('ground-elevation.png?v=etopo2022'),pixels('ice-elevation-offset.png?v=ice-footprints')]);
 const [geometry,runs,f,fc]=await Promise.all([
 fetch('surface.wpv?v=etopo').then(r=>r.arrayBuffer()),fetch('classes.rle').then(r=>r.arrayBuffer()),
 fetch('fit.json').then(r=>r.json()),loadLines()]);
 surfaceMap=new VectorSurface(geometry);
 editor=new TerrainEditor(surfaceMap.width,surfaceMap.height,new Uint16Array(runs),surfaceMap.tileSize);
 el('status').textContent='Loading global elevations…';refresh();
 const grids=await heightData;
 if(grids.some(result=>result.status==='rejected'))throw Error('Missing elevation data');
 const [bed,ice]=grids.map(result=>result.value);
 if(bed.width!==editor.width || bed.height!==editor.height)throw Error('Elevation grid alignment mismatch');
 editor.elevations=new Elevations(bed,ice,editor);editor.heightChange=Number(el('heightChange').value);
 editor.showElevation=el('showElevation').checked;editor.showCoasts=el('showCoasts').checked;
 editor.showIce=el('showIce').checked;frames=f;lines=fc.features;
 el('status').textContent=lines.length+' outlines · '+frames.length+' source views';
 let canSave=false;
 try{
 const disk=await loadDiskAtlas();
 const saved=disk??await localAtlas('load');
 if(saved){
 editor.replace(saved.terrain);lines=saved.lines;pending=saved.pending;lon=saved.lon;lat=saved.lat;zoom=saved.zoom;
 editor.showIce=el('showIce').checked=saved.showIce;showGrid=saved.showGrid;el('layer').value=saved.layer;
 editor.showForests=el('showForests').checked=saved.showForests??true;
 editor.showElevation=el('showElevation').checked=saved.showElevation??true;
 editor.showCoasts=el('showCoasts').checked=saved.showCoasts??false;
 if(pending.length){setPanel(true);chooseMode('Draw line')}
 el('status').textContent=disk?'Saved map restored from disk':'Browser save restored · Click Save to keep it on disk';
 }
 canSave=true;
 }catch(error){el('status').textContent='Could not load saved map. '+error.message}
 el('heightKey').hidden=!editor.showElevation;syncWaterline();el('waterControls').disabled=false;el('save').disabled=!canSave;
 refresh();
}catch{el('status').textContent='Could not load local data. Run the server described in README.'}
