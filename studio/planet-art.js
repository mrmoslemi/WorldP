import { terrainGrid, bathymetry } from './terrain-grid.js'
import { palette, treeType } from './paleo.js'
import { territory, realms } from './realms.js'
import * as T from './vendor/three.module.min.js'
import { atmosphereNoise, random, TAU, clamp, smooth, noise, mix } from './land.js'
import { normalAt, frameAt, rad } from './geography.js'
import { tree } from './valley.js'
import { Batch } from './mesh.js'

const sky = `
varying vec2 coord;
uniform float time;
uniform vec3 disk;uniform float offset,shift;
uniform sampler2D grain;
float random(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(random(a),random(a+vec2(1.,0.)),b.x),mix(random(a+vec2(0.,1.)),random(a+1.),b.x),b.y);
}
float fbm(vec2 p){
 float s=0.;
 for(int i=0;i<6;i++){
   s+=n(p)*exp2(-float(i)-1.);
   p=mat2(1.63,-1.23,1.23,1.63)*p+4.87;
 }
 return s;
}
vec3 stars(vec2 p,float size,float cutoff){
 vec2 cell=floor(p/size),u=fract(p/size)-.5;
 float value=random(cell+30.2);
 u+=(vec2(random(cell+.77),random(cell+113.))-.5)*.73;
 float d=length(u)*size;
 float s=smoothstep(cutoff,1.,value);
 float star=s*(1.-smoothstep(.0,1.54,d)+.12*exp(-d*.52));
 if(value>.999)star+=exp(-d*.22)*.42+exp(-min(abs(u.x),abs(u.y))*size*2.-d*.27);
 return star*mix(vec3(.58,.8,1.),vec3(1.,.817,.49),random(cell-.33));
}
void main(){
 vec2 uv=coord*disk.xy;
 uv.y-=offset;uv.x+=shift;float r=length(uv),q=r/disk.z;
 vec2 p=uv/max(disk.y,1.);
 float cloud=fbm(p*2.7+vec2(5.,40.));
 float nebula=fbm(p*3.1+cloud*3.34);
 float band=exp(-abs(p.y-p.x*.4+.42*cloud-.37)*3.);
 vec3 col=vec3(.014,.025,.053)+vec3(.03,.07,.111)*cloud;
 col+=mix(vec3(.05,.13,.24),vec3(.12,.33,.41),cloud)*nebula*nebula*band*1.6;
 col+=vec3(.25,.135,.077)*pow(cloud,3.)*band;
 col+=stars(uv+12.,5.2,.89)*.43+stars(uv+53.,17.2,.928)*.72+stars(uv+69.,32.,.962);
 float t=max(0.,q-1.);
 float rim=exp(-t*4.)*.43+exp(-t*17.)*.42+exp(-t*50.)*.44;
 vec2 dir=uv/max(.01,r);
 col+=mix(vec3(.067,.41,.69),vec3(.39,.75,.9),.48+.38*dir.y)*rim;
 col+=vec3(1.,.64,.29)*exp(-length(uv/disk.z-vec2(-.76,.62))*3.)*.8;
 gl_FragColor=vec4(col,1.);
}`

const vertex = `
attribute vec3 color;
#ifdef LAND
 attribute vec4 polity;
 attribute vec3 survey;
 uniform ivec2 roadGrid;
 varying vec2 roadUV;
 attribute vec4 biome;
 uniform float mountains,relief,rivers;
 attribute float border;
 varying vec4 region;
 varying vec3 ink;
 varying float frontier;
#endif
varying vec3 C,N,P,B;
#ifdef SEA
 varying vec2 chartUV;
 uniform sampler2D bathymetric;
#endif
void main(){
 vec4 p=vec4(position,1.);
 vec3 v=normal;
 C=color;
 #ifdef SEA
 chartUV=vec2(uv.x,1.-uv.y);
 #endif
 #ifdef LAND
 frontier=border;
 // The river is a separate ink layer so hiding it also restores the
 // original ground colour. Regional relief tables carry their own ink.
 if(biome.r>0. && border<0. && mountains<.5 && abs(normalize(p.xyz).y)<.75){
    // Leave the polar caps on the flat map, without scattered summit snow.
    frontier=0.;
    C=biome.rgb;
 }
 if(border>=0. && biome.r>0.) {
   float river=biome.a;
   float channel=smoothstep(.22,.74,river)*rivers;
   C=mix(biome.rgb,C,mountains*(.39+.61*relief));
   C=mix(C,vec3(.045,.64-.22*river,.73-.14*river),channel);
 }
 if(biome.r>0.)v=normalize(mix(normalize(p.xyz),v,relief*mountains));
 region=polity;
 ink=survey;
 // Use the terrain index so an overview tile and its finer children
 // sample precisely the same road, even when the mountains are hidden.
 int row=roadGrid.x+1;
 roadUV=vec2(gl_VertexID%row,gl_VertexID/row)/vec2(roadGrid);
 #endif
 #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   v=mat3(instanceMatrix)*v;
 #endif
 #ifdef USE_INSTANCING_COLOR
   C*=instanceColor;
 #endif
 P=(modelMatrix*p).xyz;
 N=normalize(normalMatrix*v);
 B=mat3(viewMatrix)*P;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`

const shade = `
varying vec3 C,N,P,B;
#ifdef SEA
 varying vec2 chartUV;
 uniform sampler2D bathymetric;
#endif
uniform highp sampler2DShadow depth;
uniform sampler2D grain;
uniform mat4 sunMatrix;
uniform vec3 sun,lamp,skyLight;
uniform float time,night;
uniform float tableMode, groundDetail;
#ifdef LAND
 varying vec4 region;
 varying vec3 ink;
 varying float frontier;
 uniform float activeRealm,political,roadOpacity,roadFocus,roadSpread;
 varying vec2 roadUV;
 uniform sampler2D routes;
#endif
float shadow(vec3 p){
 vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
 if(q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.)return 1.;
 vec2 d=vec2(.65,-.65)/vec2(textureSize(depth,0));
 float a=texture(depth,vec3(q.xy+d.xy,q.z)) + texture(depth,vec3(q.xy+d.yx,q.z));
 a+=texture(depth,vec3(q.xy+d.xx,q.z))+texture(depth,vec3(q.xy+d.yy,q.z));
 return .25*a;
}
float tex(vec2 p){return texture2D(grain,p).g-.5;}
void main(){
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 vec3 unit=tableMode>.5?vec3(0.,0.,1.):normalize(B);
 float edge=pow(1.-clamp(unit.z,0.,1.),3.);
 float day=clamp(dot(unit,sun)*.66+.6,.08,1.);
 float light=dot(n,sun);
 float lit=shadow(P+(tableMode>.5?vec3(0.,1.,0.):normalize(P))*.095);
 float diff=max(.0,light*.87+.13)*mix(.09,1.,lit);
 vec3 ambient=skyLight*(.86+.14*n.y);
 vec3 col;
 #ifdef LAND
    float fine=tex(P.xz*.087+P.yy*.077);
    float gain=tex(P.xy*.043+P.zz*.041);
    float elev=tableMode>.5?P.y:length(P)-100.;
    vec3 base=C*(.974+fine*.21+gain*.12);
    if(groundDetail>0.){
      // Grain is fixed to the landscape rather than screen space.
      vec2 uv=vec2(dot(P,vec3(.17,.37,.31)),dot(P,vec3(-.32,.19,.12)));
      float fleck=tex(uv+fine*.06)+.42*tex(uv*2.7+gain*.13);
      base*=1.+groundDetail*(.27*fleck+.09*gain);
    }
    // Bedding follows elevation across the slope. Break the strata up
    // with grain, keeping alluvial plains and ice free of rock lines.
    float stone=smoothstep(3.1,5.9,elev)*(1.-smoothstep(6.5,8.1,elev));
    float ledge=elev*1.72+gain*.86+fine*.32;
    float band=sin(ledge*6.283)*(1.-smoothstep(.15,.55,fwidth(ledge)));
    base*=1.+stone*(band*.073+gain*.16);
    // Sand hugs the actual water level even when a triangle rises
    // directly into a cliff. Fade it out through driftwood and stone.
    float strand = 1.-smoothstep(.025,.54+.2*fine,elev);
    base=mix(base,vec3(.96,.84,.59)*(.96+.15*gain),strand*.91);
    // Negative border weights reserve the ice from every political wash.
    // Keep the sea-facing ice cliff blue down to the waterline.
    float glacier=smoothstep(.012,mix(.14,.83,smoothstep(.0,1.8,elev)),-frontier);
    if(tableMode>.5)base*=mix(vec3(1.),vec3(.75,.79,.84),smoothstep(.59,.83,C.b));
    col=base*(ambient+diff*lamp);
    col*=.89+.11*smoothstep(.0,.6,elev);
    if(tableMode>.5){
       // Slate-toned adjoining hills and a fine gold survey line distinguish a
       // shared land border from the white surf of an actual coast.
       float foreign=smoothstep(.35,.68,region.r);
       float haze=smoothstep(3.,25.,region.g);
       vec3 neighbor=vec3(.055,.105,.148)+vec3(.12,.17,.165)*dot(col,vec3(.22,.63,.15));
       // Show the opposite bank in muted colour so a pass still reads as dry land.
       neighbor=mix(neighbor,col*.83,clamp(frontier,0.,1.));
       col=mix(col,mix(neighbor,vec3(.029,.095,.15)+.04*gain,haze),foreign);
       // A shared river remains blue all the way across the political seam.
       // Gold follows the inner bank. The crest itself is gilded on dry ridges.
       float channel = smoothstep(.38,.72,region.b);
       vec3 current = mix(vec3(.13,.74,.72),vec3(.024,.35,.53),smoothstep(.59,.95,region.b));
       current += .037*sin(P.x*5.2+P.z*4.8+fine*3.1+time*.72);
       float seam = abs(region.r - mix(.5,.22,channel));
       float rim = 1.-smoothstep(.04,.31,seam);
       col=mix(col,current*(.88+.20*diff),channel*(1.-smoothstep(.7,4.2,region.g)));
       col=mix(col,vec3(1.,.79,.36),rim*mix(.96,.54,channel));
    }
    if(political>.5 && region.a>.5 && glacier<.01){
      float chosen=1.-step(.49,abs(region.a-activeRealm));
      float wash=activeRealm==0.?mix(.21,.068,groundDetail):.12+.32*chosen;
      col=mix(col,region.rgb*(.54+.62*diff+.18*lit)*(1.-night*.51),wash);
      if(activeRealm>0.)col*=.63+.42*chosen;
      // At close range draw the midpoint of the blended ownership field.
      // Mask off non-frontier triangles so isolated peaks never get outlines.
      float crisp=smoothstep(.04,.72,groundDetail);
      float seam=abs(ink.r-.5);
      float mask=smoothstep(.02,.42,frontier);
      float edgeInk=mask*(1.-smoothstep(.085,.186,seam));
      float gilt=mask*(1.-smoothstep(.035,.118,seam));
      float line=mix(smoothstep(.08,.38,frontier),edgeInk,crisp);
      col=mix(col,vec3(.16,.085,.029),line*.72);
      col=mix(col,vec3(1.,.86,.51)*(1.-.33*night),mix(smoothstep(.41,.78,frontier),gilt,crisp));
    }
    if(roadOpacity>0. && glacier<.01 && elev>0.){
      vec2 mark=texture2D(routes,roadUV).rg;
      float inked=max(mark.r,mark.g);
      float aa=clamp(.65*fwidth(inked),.038,.155);
      if(inked>.12){
        float mainRoad=smoothstep(.22,.63,mark.g);
        float chosen=roadFocus*mainRoad;
        float width=mix(.76,.52,tableMode)-.062*mainRoad-.06*chosen-roadSpread;
        float curb=smoothstep(width-.18-aa,width-.18+aa,inked);
        float path=smoothstep(width-aa,width+aa,inked);
        vec3 paving=mix(vec3(.94,.69,.38),vec3(1.,.844,.44),mainRoad);
        paving=mix(paving,vec3(1.,.71,.19),chosen);
        // A pair of worn tracks becomes visible in the close bridge views.
        if(tableMode>.5 && roadSpread<0.){
          float rut=1.-smoothstep(.018,.083,abs(inked-.74));
          paving*=1.+(-.14*rut+.19*tex(P.xz*.87))*smoothstep(0.,.08,-roadSpread);
        }
        float body=roadOpacity*mix(1.,.53,roadFocus-chosen);
        // The channel remains visible beneath the raised deck.
        if(tableMode>.5)body*=1.-smoothstep(.38,.72,region.b);
        col=mix(col,vec3(.245,.119,.047),curb*body*.89);
        col=mix(col,paving*(.83+.17*diff+.12*chosen+.08*gain),path*body);
      }
    }
    if(glacier>.0){
      // Turquoise fractures in the flanks, bright firn on the broad crown.
      vec3 axis=tableMode>.5?vec3(0.,1.,0.):normalize(P);
      float facing=clamp(dot(normalize(N),normalize(mat3(viewMatrix)*axis)),0.,1.);
      vec2 uv=tableMode>.5?P.xz:P.xz+P.yy*.34;
      float flow=tex(uv*.041);
      float s=tex(uv*vec2(.115,.046)+.21*flow);
      float split=(1.-smoothstep(.002,.047,abs(s+.12*gain)))*smoothstep(.1,.77,.53-facing+flow);
      vec3 face=mix(vec3(.095,.43,.63),vec3(.67,.873,.966),facing);
      vec3 top=mix(vec3(.49,.74,.9),vec3(.968,.985,.999),clamp(.65+flow*.47+s*.51,0.,1.));
      vec3 frost=mix(face,top,smoothstep(.42,.99,facing))*(.82+.24*diff+.13*fine+.1*gain);
      frost*=1.-.4*split;
      if(tableMode>.5) {
        float tongue=tex(uv*.12+vec2(flow*.5,0.));
        frost*=.925+.075*lit+.075*tongue;
      }
      col=mix(col,frost,glacier);
    }
 #elif defined(SEA)
    vec2 uv=vec2(dot(P,vec3(.77,.33,.45)),P.y+.242*P.z);
    if(tableMode>.5)uv=vec2(P.x,P.z*.58);
    float p=tex(uv*vec2(.021,.11)+time*.006);
    float h=tex(uv*vec2(.047,.14)-time*.015);
    float broad=tex(P.xz*.006+P.yy*.008);
    vec3 tide=C;
    if(tableMode<.5){
      vec2 size=vec2(textureSize(bathymetric,0));
      vec2 sampleUV=(chartUV*(size-vec2(0.,1.))+.5)/size;
      vec2 shelf=texture2D(bathymetric,sampleUV).rg;
      tide=vec3(shelf.r*63.75*1024./size.x,-shelf.g,0.);
    }
    float dist=max(.0,tide.x+.32*p+.14*h);
    vec3 ocean=mix(vec3(.027,.155,.245),vec3(.019,.37,.45),.45+broad*.51+.33*exp(-dist*.076));
    if(tableMode>.5)ocean=mix(vec3(.032,.122,.18)+broad*.04,ocean,exp(-dist*.036));
    // A negative coast weight identifies enclosed lake water.
    float lake = clamp(-tide.y,0.,1.);
    ocean=mix(ocean, vec3(.024,.335,.54)+broad*.10, lake*.83);
    ocean=mix(ocean,mix(vec3(.105,.74,.72),vec3(.105,.81,.82),lake),exp(-dist*.20));
    ocean=mix(ocean,vec3(.79,.98,.85),1.-smoothstep(.0,1.04,dist));
    float waves=pow(max(0.,cos(dist*2.35+p*1.8+h*1.7+time*.46)),6.)*exp(-dist*.15);
    vec3 halfVector=normalize(sun+vec3(0.,0.,1.));
    float sunspot=pow(max(0.,dot(halfVector,normalize(n+vec3(.13*p,.2*h,0.)))),35.);
    col=(ocean+vec3(.19,.28,.25)*waves+vec3(.09,.16,.17)*(p+h*.58))*(skyLight+lamp*(.81*diff+.12));
    col+=vec3(1.,.89,.59)*sunspot*(.13+.97*smoothstep(.17,.5,p+h*.61))*lit*(1.-night);
    if(tableMode>.5){
      col=mix(vec3(.029,.095,.15)+vec3(.041)*broad+.035*(p+h),col,exp(-dist*.017));
    }
    if(tableMode>.5&&C.y>.001){
      col=mix(col,vec3(.029,.095,.15)+.041*broad+.035*(p+h),C.y*.95);
    }
 #else
    vec3 base=C;
    float metallic=step(1.38,C.r);
    base.r-=metallic;
    col=base*(ambient+lamp*diff+.11*max(.0,n.z));
    col+=vec3(1.,.69,.23)*metallic*(.22+night*.79+.64*lit*pow(max(.0,dot(n,normalize(sun+vec3(0.,0.,1.)))),12.));
 #endif
 #if defined(SEA) || defined(LAND)
 if(tableMode>.5){
   #ifdef SEA
     float voidDistance=C.z;
   #else
     float voidDistance=region.g;
   #endif
   float fade=max(smoothstep(7.,19.,voidDistance),smoothstep(82.,97.,max(abs(P.x),abs(P.z))));
   vec3 deep=vec3(.034,.12,.184)+.05*tex(P.xz*.007)+.037*tex(P.xz*vec2(.024,.068));
   col=mix(col,deep,fade);
 }
 #endif
 float glow=pow(max(.0,dot(unit,normalize(vec3(-.72,.59,.19)))),5.);
 vec3 air=mix(vec3(.19,.66,.97),vec3(1.,.888,.58),glow);
 float haze=(.91-.63*night)*(.72+.28*day);
 #if !defined(SEA) && !defined(LAND)
    haze*=.48;
 #endif
 col=mix(col,air,min(.95,edge*.94*haze));
 col+=air*(.042*day+.21*edge)*haze;
 gl_FragColor=vec4(col,1.);
}`

export function planetArt(renderer, scene) {
  const res = Math.min(2048, renderer.capabilities.maxTextureSize)
  const shadowCam = new T.OrthographicCamera(-128, 128, 128, -128, 1, 351)
  const target = new T.WebGLRenderTarget(res, res)
  target.depthTexture = new T.DepthTexture(res, res)
  target.depthTexture.compareFunction = T.LessEqualCompare
  target.depthTexture.magFilter = target.depthTexture.minFilter = T.LinearFilter
  const depthMat = new T.MeshDepthMaterial({ side: T.DoubleSide })
  const U = {}
  for (const [key, value] of Object.entries({
    grain: atmosphereNoise(),
    bathymetric: null,
    activeRealm: 0,
    political: 1,
    sunMatrix: new T.Matrix4(),
    depth: target.depthTexture,
    sun: new T.Vector3(),
    lamp: new T.Color(),
    skyLight: new T.Color(),
    tableMode: 0,
    groundDetail: 0,
    relief: 1,
    mountains: 1,
    rivers: 1,
    roadOpacity: 0,
    roadGrid: new T.Vector2(1, 1),
    roadFocus: 0,
    roadSpread: 0,
    routes: null,
    time: 0,
    night: 0,
    disk: new T.Vector3(),
    offset: 0,
    shift: 0,
  }))
    U[key] = { value }
  const make = (defines = {}) =>
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: shade,
      uniforms: U,
      side: T.DoubleSide,
      defines,
    })
  const background = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: U,
      depthWrite: false,
      depthTest: true,
      vertexShader:
        'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(position.xy,.99999,1.);}',
      fragmentShader: sky,
    }),
  )
  background.frustumCulled = false
  // Let the depth buffer discard sky pixels already covered by land and water.
  background.renderOrder = 9999
  scene.add(background)
  function setTime(hour) {
    const t = hour === 'sunset' ? 1 : hour === 'night' ? 2 : 0
    U.night.value = t === 2 ? 1 : 0
    U.sun.value.set(-0.71, t === 1 ? 0.26 : 0.72, t === 1 ? 0.31 : 0.91).normalize()
    U.lamp.value.setRGB(
      ...[
        [0.89, 0.748, 0.546],
        [1.33, 0.62, 0.31],
        [0.22, 0.31, 0.52],
      ][t],
    )
    U.skyLight.value.setRGB(
      ...[
        [0.49, 0.57, 0.67],
        [0.52, 0.41, 0.51],
        [0.165, 0.26, 0.434],
      ][t],
    )
  }
  setTime('day')
  function shadows(cam) {
    shadowCam.position.copy(U.sun.value).applyQuaternion(cam.quaternion).multiplyScalar(180)
    shadowCam.lookAt(0, 0, 0)
    shadowCam.updateMatrixWorld()
    U.sunMatrix.value.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse)
    background.visible = false
    scene.overrideMaterial = depthMat
    renderer.setRenderTarget(target)
    renderer.render(scene, shadowCam)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
    background.visible = true
  }
  return { land: make({ LAND: 1 }), sea: make({ SEA: 1 }), models: make(), shadows, U, setTime }
}

function shoreDistances(w, h, values, table) {
  const out = new Float32Array(values.length)
  for (let k = 0; k < values.length; k++) if (values[k] <= 0) out[k] = 64
  for (const dir of [1, -1, 1, -1]) {
    for (let j = dir > 0 ? 0 : h; j >= 0 && j <= h; j += dir) {
      const idx = j * w,
        c = table ? 1 : Math.max(0.02, Math.sin((j * Math.PI) / h)),
        diag = Math.sqrt(1 + c * c)
      for (let i = dir > 0 ? 0 : w - 1; i >= 0 && i < w; i += dir) {
        const k = i + idx,
          prev = k - dir * w
        if (!out[k]) continue
        const x = (i - dir + w) % w
        let d = Math.min(out[k], out[idx + x] + c)
        if (prev >= 0 && prev < out.length)
          d = Math.min(d, out[prev] + 1, out[prev + x - i] + diag, out[prev + ((i + dir + w) % w) - i] + diag)
        out[k] = d
      }
    }
  }
  return out
}
export function planetSurface(field, art) {
  const { w, h, values, cover } = field
  // Legacy editable scenes retain the full grid for live height changes.
  const grid = field.lakes ? terrainGrid(field) : null
  const sphere = grid?.land ?? new T.SphereGeometry(100, w, h, -Math.PI / 2)
  const land = new T.Mesh(sphere, art.land)
  const seaGeo = grid?.water ?? sphere.clone()
  const sea = new T.Mesh(seaGeo, art.sea)
  const pos = sphere.attributes.position,
    up = seaGeo.attributes.normal
  const color = grid
    ? new T.BufferAttribute(new Uint8Array(pos.count * 3), 3, true)
    : new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const distance = field.table ? new T.BufferAttribute(new Float32Array(pos.count * 3), 3) : null
  sphere.setAttribute('color', color)
  // Logical territories live on the displaced land mesh, so a change to the
  // coastline immediately clips the borders without painting over the sea.
  const polity = new T.BufferAttribute(new Float32Array(pos.count * 4), 4)
  const border = new T.BufferAttribute(new Float32Array(pos.count), 1)
  const paints = realms.map((r) =>
    new T.Color().setHex(parseInt(r.color.slice(1), 16), T.LinearSRGBColorSpace),
  )
  const ids = new Int8Array(values.length)
  if (field.table) ids.fill(-1)
  else
    for (let j = 0; j <= h; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i
        ids[k] =
          cover[k] === 3 || (field.lakes && values[k] <= 0)
            ? -1
            : territory((i * 360) / w - 180, 90 - (j * 180) / h)
      }
  if (!grid) field.origin = ids.slice()
  field.zones = ids
  function tintZone(k, i, j) {
    const id = ids[k],
      idx = j * (w + 1) + i
    const c = paints[id]
    if (c) polity.setXYZW(idx, c.r, c.g, c.b, id + 1)
    else polity.setXYZW(idx, 0, 0, 0, 0)
    const other = (a) => a >= 0 && a !== id
    const edge =
      id >= 0 &&
      (other(ids[j * w + ((i + 1) % w)]) ||
        other(ids[j * w + ((i + w - 1) % w)]) ||
        other(ids[k - w]) ||
        other(ids[k + w]))
    border.setX(idx, cover[k] === 3 && values[k] > 0 ? -1 : edge ? 1 : 0)
  }
  sphere.setAttribute('polity', polity)
  sphere.setAttribute('border', border)
  if (distance) seaGeo.setAttribute('color', distance)
  // Only the globe has a border survey. Both maps use the same road shader.
  if (art.land?.defaultAttributeValues) art.land.defaultAttributeValues.survey = [0, 0, 0]
  const biome = grid && !field.table ? new T.BufferAttribute(new Uint8Array(pos.count * 4), 4, true) : null
  if (biome) sphere.setAttribute('biome', biome)
  if (art.land?.defaultAttributeValues) art.land.defaultAttributeValues.biome = [0, 0, 0, 0]
  const fertility = new Float32Array(values.length)
  const cell = (lon, lat) =>
    Math.round((h * (90 - lat)) / 180) * w + (((Math.round((w * (lon + 180)) / 360) % w) + w) % w)
  function terrain(k) {
    return Math.max(0.02, values[k])
  }
  function paint(k, i, j, d) {
    const lat = Math.abs(field.table ? field.lat(j) : 90 - (j * 180) / h)
    const c = cover[k],
      height = field.table && field.edges[k] > 0 ? field.reliefHeight[k] : values[k]
    const m = noise(i * 0.035, j * 0.035),
      a = noise(i * 0.082 + 14, j * 0.082),
      v = noise(i * 0.28, j * 0.28)
    const polar = lat + 3 * m
    const [red, green, blue, density] = palette[c] || palette[0]
    const patch = 0.082 * m + 0.058 * a
    let r = red + patch,
      g = green + 0.46 * patch,
      b = blue + 0.55 * patch
    // Cold open country gets streaks of lichen and ochre instead of canopy.
    if (c === 9 || c === 8) {
      const lee = smooth(-0.2, 0.67, a + 0.57 * m)
      r -= 0.09 * lee
      g += 0.038 * lee
      b += 0.032 * lee
    }
    fertility[k] =
      height <= 0.68 || (field.table && values[k] <= 0)
        ? 0
        : density * clamp(0.86 + m * 0.52 + a * 0.27, 0.15, 1.15)
    if (biome) {
      const alpine = c === 3 && lat < 49
      biome.setXYZW(
        j * (w + 1) + i,
        alpine ? 0.61 + patch : clamp(r, 0.02, 1),
        alpine ? 0.55 + patch : clamp(g),
        alpine ? 0.38 + patch : clamp(b),
        field.river?.[k] || 0,
      )
    }
    const rocks = smooth(3.1, 6.65, height + 1.05 * a + 0.78 * v + 1.8 * d)
    const ice =
      c === 3 ? 1 : smooth(5.9, 8.35, height + 1.4 * m + 0.9 * v + Math.max(0, polar - 44) * 0.14 - 0.41 * d)
    const coast = 1 - smooth(0, 1.25, height)
    const f = 0.975 + 0.105 * a + 0.097 * v
    r = (r * (1 - rocks) + 0.51 * rocks) * f
    g = (g * (1 - rocks) + 0.447 * rocks) * f
    b = (b * (1 - rocks) + 0.39 * rocks) * f
    r = r * (1 - coast) + 0.96 * coast
    g = g * (1 - coast) + 0.826 * coast
    b = b * (1 - coast) + 0.526 * coast
    const river = field.river?.[k] || 0
    const road = field.road?.[k] || 0
    // A ribbon of darker riparian grass breaks up the dry basins.
    if (river > 0) {
      const bank = smooth(0, 0.27, river) * (1 - smooth(0.4, 0.86, river)) * (1 - rocks)
      r = mix(r, 0.32, bank * 0.54)
      g = mix(g, 0.57, bank * 0.58)
      b = mix(b, 0.26, bank * 0.45)
    }
    if (river > 0.16) fertility[k] = 0
    if (road) fertility[k] = 0
    const channel = field.table || biome ? 0 : smooth(0.24, 0.79, river)
    // Normalized byte attributes need saturated highlights at the snow line.
    color.setXYZ(
      j * (w + 1) + i,
      clamp(mix(r * (1 - ice) + ice * (0.83 + v * 0.08), 0.045, channel)),
      clamp(mix(g * (1 - ice) + ice * (0.93 + v * 0.049), 0.64 - 0.22 * river, channel)),
      clamp(mix(b * (1 - ice) + ice * 0.99, 0.73 - 0.14 * river, channel)),
    )
  }
  function vertex(k, i, j) {
    if (!field.table) tintZone(k, i, j)
    const n = j * (w + 1) + i,
      y = 100 + values[k]
    if (field.table) {
      pos.setY(n, field.reliefHeight[k])
      const shore = field.shore && field.cover[k] !== 3 ? 1 - smooth(2, 12, field.shore[k]) : 0
      border.setX(n, field.frozen[k] ? -field.frozen[k] : shore)
      polity.setXYZW(n, field.edges[k], field.distance[k], field.river?.[k] || 0, field.royal?.[k] || 0)
      const s = seaGeo.attributes.position
      if (i === 0 || i === w) s.setX(n, i ? 1200 : -1200)
      if (j === 0 || j === h) s.setZ(n, j ? 1200 : -1200)
    } else if (grid) grid.elevate(n, i, j, y)
    else pos.setXYZ(n, up.getX(n) * y, up.getY(n) * y, up.getZ(n) * y)
    const heights = field.reliefHeight ?? values
    const slope =
      ((Math.abs(heights[k] - heights[j * w + ((i + 1) % w)]) +
        Math.abs(heights[k] - heights[k + (j < h ? w : -w)])) *
        w) /
      (field.table ? 436 : 1024)
    if (heights[k] > 0) paint(k, i, j, Math.min(slope, 1.2))
    else color.setXYZ(n, 0.49, 0.43, 0.37)
  }
  function preview(k) {
    const i = k % w,
      j = Math.floor(k / w)
    vertex(k, i, j)
    if (!i) vertex(k, w, j)
  }
  function upload() {
    pos.needsUpdate = color.needsUpdate = polity.needsUpdate = border.needsUpdate = true
  }
  function update() {
    const dist = shoreDistances(w, h, field.reliefHeight || values, field.table)
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const n = j * (w + 1) + i,
          k = j * w + (i % w)
        vertex(k, i, j)
        if (distance)
          distance.setXYZ(
            n,
            (dist[k] * 436) / w,
            field.lakes?.[k] ? -1 : field.table ? field.edges[k] * smooth(0, 14, field.distance[k]) : 0,
            field.distance?.[k] || 0,
          )
      }
    if (biome) {
      // Soften the steps of the coarser vegetation survey in the low-relief
      // palette. Exclude water and keep the river channel at full precision.
      const copy = biome.array.slice(),
        out = biome.array
      for (const delta of [4, 4 * (w + 1)]) {
        for (let i = 0; i < out.length; i += 4) {
          if (!copy[i]) continue
          let r = 0,
            g = 0,
            b = 0,
            sum = 0
          for (let offset = -4; offset <= 4; offset++) {
            const n = i + offset * delta
            if (!copy[n]) continue
            const weight = 5 - Math.abs(offset)
            sum += weight
            r += weight * copy[n]
            g += weight * copy[n + 1]
            b += weight * copy[n + 2]
          }
          out[i] = r / sum
          out[i + 1] = g / sum
          out[i + 2] = b / sum
        }
        if (delta === 4) copy.set(out)
      }
    }
    upload()
    if (distance) distance.needsUpdate = true
    else if (art.U) {
      art.U.bathymetric.value?.dispose()
      art.U.bathymetric.value = bathymetry(field, dist)
    }
    sphere.computeVertexNormals()
    if (!field.table) {
      // The UV sphere duplicates the two sides of the date line and every
      // vertex at the poles. Use a single lighting normal at each join.
      const normals = sphere.attributes.normal
      const a = new T.Vector3(),
        b = new T.Vector3()
      for (let j = 1; j < h; j++) {
        const k = j * (w + 1)
        a.fromBufferAttribute(normals, k)
          .add(b.fromBufferAttribute(normals, k + w))
          .normalize()
        normals.setXYZ(k, a.x, a.y, a.z)
        normals.setXYZ(k + w, a.x, a.y, a.z)
      }
      for (let i = 0; i <= w; i++) {
        normals.setXYZ(i, 0, 1, 0)
        normals.setXYZ(h * (w + 1) + i, 0, -1, 0)
      }
      normals.needsUpdate = true
    }
    sphere.computeBoundingSphere()
  }
  return { land, sea, update, preview, upload, fertility, cover, cell, height: (x, z) => terrain(cell(x, z)) }
}

export function planetForest(surface, art, { seed = 134, size: factor = 1, samples = 76000 } = {}) {
  const forest = new T.Group()
  const kinds = ['pine', 'oak', 'palm']
  const instances = kinds.map((kind, i) => {
    const b = new Batch(796 + i)
    tree(b, kind, 0xffffff)
    const m = new T.InstancedMesh(b.mesh(art.models).geometry, art.models, 15000)
    m.count = 0
    forest.add(m)
    return m
  })
  function update(obstacles) {
    const rand = random(seed),
      p = new T.Vector3(),
      sc = new T.Vector3(),
      color = new T.Color(),
      mat = new T.Matrix4()
    const occupied = obstacles.map((o) => [normalAt(o.x, o.z), o.clearance ** 2 / 10000])
    for (const inst of instances) inst.count = 0
    for (let i = 0; i < samples; i++) {
      const lon = 360 * rand() - 180,
        lat = Math.asin(2 * rand() - 1) / rad,
        k = surface.cell(lon, lat)
      const y = surface.height(lon, lat),
        w = surface.fertility[k],
        size = (0.86 + rand() * 2.16) * factor,
        v = rand()
      if (w < 0.28 || y > 6.36 || v > w * 0.98) continue
      const kind = treeType(surface.cover[k], rand())
      const a = rand(),
        r = rand()
      normalAt(lon, lat, p)
      if (occupied.some(([o, d]) => o.distanceToSquared(p) < d)) continue
      const inst = instances[kinds.indexOf(kind)]
      const c =
        kind === 'palm'
          ? 0x3c7b2c
          : kind === 'oak'
            ? r < 0.18
              ? 0xb88214
              : 0x648826
            : r < 0.62
              ? 0x285427
              : 0x396b2e
      color.setHex(c, T.LinearSRGBColorSpace).multiplyScalar(0.87 + r * 0.38)
      mat.compose(
        p.multiplyScalar(100 - 0.18 * factor + y),
        frameAt(lon, lat),
        sc.set(size * 0.93, size, size * 0.93),
      )
      mat.multiply(new T.Matrix4().makeRotationY(a * TAU))
      inst.setMatrixAt(inst.count, mat)
      inst.setColorAt(inst.count++, color)
    }
    for (const inst of instances) {
      inst.instanceMatrix.needsUpdate = true
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true
      inst.computeBoundingSphere()
    }
  }
  return { forest, update }
}

export { makeClouds } from './clouds.js'
