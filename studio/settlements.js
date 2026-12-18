import {item} from './world.js'
import {realms,resident,territory,legacyCourts} from './realms.js'
import {profile} from './figures.js'

export const homeOf=(world,r)=>[world,...world.regions].find(a=>a.realm===r.id)
export function regionRealm(region){
 return realms.find(r=>r.id===(region.realm||region.parentRealm))||realms[territory(...region.anchor)]
}
const plans=[
 null,
 ['citadel','Crystal Steps','tower','Salt Gate','savarin',1],
 ['citadel','Twin Seats','temple','Pass of Seals','shirdal',-1],
 ['village','Ember Gate','tower','House of Coals','giant-deer',1],
 ['camp','Ivory Circle','ruins','Summer Stones','woolly-mammoth',-1],
 ['citadel','High Bell','tower','Cloud Ladder','woolly-rhinoceros',1],
 ['village','Tide Steps','ruins','Shell Court','giant-deer',1],
 ['village','Fork Watch','tower','Ford of Ice','giant-beaver',-1],
 ['temple','Canopy Hall','grove','House of Leaves','giant-ground-sloth',1],
]
function settlement(r,world){
 const [capital,neighbour,model,site,animal,side]=plans[r.index]
 const s={realm:r.id,name:r.name,anchor:r.center.slice(),year:world.year,version:1,biome:r.biome,marks:[],items:[]}
 const city=world.planet.items.find(e=>e.name===r.seat && e.x===r.center[0]&&e.z===r.center[1])
 if(city){
    world.planet.items=world.planet.items.filter(e=>e!==city)
    s.items.push({...city,pin:[city.x,city.z],x:0,z:0})
 }else s.items.push(item(capital==='temple'?'Places':'Cities',capital,r.seat,0,0,{color:r.cloth,label:true,angle:.32,scale:r.id==='tera'?.74:1.04,pin:r.center.slice()}))
 const x=side*16
 s.items.push(item(model==='grove'?'Nature':'Places',model,site,x,-10,{label:true,color:r.cloth,scale:1.15,angle:.55,atlasScale:.59}))
 s.items.push(item('Cities',r.id==='torun'?'village':'camp',neighbour,-x,4,{label:true,atlasScale:.53,color:r.cloth}))
 const p=profile(animal)
 s.items.push(item('Animals',animal,p.name,side*10,8,{...p,scale:1.15,angle:-.9,atlasScale:.76}))
 s.items.push(item('Paths','road',r.name+' road',-x,4,{points:[[-x,4],[-x*.52,6],[1,6],[x*.65,2],[x,-10]],label:false,scale:.82}))
 // Keep the new road and its endpoints on land even where the regional
 // landscape spans more ground than the island or mountain pass on the globe.
 const sites={
   azer:[[48,-15],[46,-22],[46,-19]],
   tera:[[49,34],[58,35],[56,30]],
   glaciera:[[19,50],[4,47],[23,47]],
   torun:[[62,51],[92,57],[82,61]],
   suyin:[[118,33],[100,25],[110,39]],
   sahul:[[137,-16],[123,-24],[135,-29]],
   nareth:[[-117,45],[-98,33],[-105,44]],
   oraya:[[-46,-11],[-65,-14],[-53,-19]],
 }[r.id]
 const [start,finish,animalAt]=sites
 s.items[1].pin=start
 s.items[2].pin=finish
 s.items[3].pin=animalAt
 s.items[4].pin=finish
 s.items[4].globePath=[finish,r.center,start]
 for(const o of s.items.slice(1,4))o.atlasScale*=r.id==='azer'?.45:.9
 // Gently level the court and harbor so that every region opens on dry ground.
 for(const [a,b,radius] of [[0,0,11],[x,-10,5],[-x,4,8],[10*side,8,4],[-6,8,4]]){
   s.marks.push({tool:'level',x:a,z:b,r:radius,strength:1,level:2.7})
 }
 return s
}
// Existing placements, IDs, terrain and handwritten notes stay in the user's
// file. Only adopt the exact starter seats. Run once, never reseed a cleared city.
export function prepareRealms(data){
 if(data.planet.realmsVersion===1)return data
 const trinara=[data,...data.regions].find(a=>a.name==='Trinara'||a.items.some(e=>e.name==='Fossara'))
 if(trinara)trinara.realm='aurelia'
 for(const region of [data,...data.regions]){
    for(const e of region.items)if(e.source&&e.category==='People')e.lineage??='tera'
 }
 for(const r of legacyCourts){
   let region=homeOf(data,r)
   if(!region){
     if(!r.index){
       region={version:1,realm:r.id,name:r.name,year:data.year,biome:r.biome,anchor:r.center.slice(),items:[item('Cities','citadel',r.seat,0,0,{label:true})],marks:[]}
     }else region=settlement(r,data)
     data.regions.push(region)
   }
   const e=item('People','person',r.guide,-6,8,{...resident(r),label:true,scale:1.27,angle:.44,pin:r.person.slice(),emissary:r.id})
   if(region===trinara){e.x=-8;e.z=6}
   region.items.push(e)
   if(r.id==='torun'){
     for(const [x,z,scale] of [[15,-14,1.22],[19,-11,.69],[23,-16,1.14]]){
       const mammoth=profile('woolly-mammoth')
       region.items.push(item('Animals',mammoth.model,mammoth.name,x,z,{...mammoth,scale,angle:-.81,atlasScale:.59}))
     }
   }
 }
 for(const e of data.planet.items){
   if(e.source&&e.category==='People')e.lineage??='tera'
   if(e.name==='Southern Isles'&&e.x===114&&e.z===-21&&e.scale===1.3){e.x=119;e.z=-24;e.atlasScale=.49}
 }
 data.planet.realmsVersion=1
 return data
}
