import * as T from './vendor/three.module.min.js'
import { atmosphereNoise } from './land.js'

// All custom materials shade in display space, including the mirrored view.
const common = `
varying vec3 P, V, C;
uniform vec3 sun,ambient,haze,light;
uniform mat4 sunMatrix,mirrorMatrix;
uniform sampler2D grain,depthMap,mirror,atlas;
uniform float time,night,reflection;
uniform vec4 brush;
float n(vec2 p){return texture2D(grain,p).g;}
float f(vec2 p){return texture2D(grain,p).r;}
float cloud(vec2 p){
  return n(p)*.18+n(p*.45)*.26+n(p*.21)*.47+n(p*2.7)*.09;
}
float shadow(vec3 p){
  vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
  vec2 sz=1./vec2(textureSize(depthMap,0));
  float lit=0.;
  float epsilon=clamp(.65*length(vec2(dFdx(q.z),dFdy(q.z))),.00032,.00089);
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    float blocker=texture2D(depthMap,q.xy+vec2(float(i),float(j))*sz*.88).x;
    lit+=smoothstep(-.00016,.00004,blocker-q.z+epsilon);
  }
  return mix(lit/9.,1.,smoothstep(.44,.5,max(abs(q.x-.5),abs(q.y-.5))));
}
vec3 fog(vec3 col){
  float dist=length(P-cameraPosition);
  float nearD=max(0.,dist-12.);
  float air=1.-exp(-.0010*nearD-.000033*nearD*nearD);
  air+=.065*smoothstep(65.,125.,dist)*smoothstep(26.,5.,P.y);
  float moisture=cloud(P.xz*vec2(.007,.012)+P.y*.022+time*.00066);
  float hazeLayer=1.-smoothstep(.0,4.7,abs(P.y+8.*(moisture-.5)-10.));
  air+=.29*smoothstep(.35,.68,moisture)*hazeLayer*smoothstep(72.,121.,dist);
  vec3 sky=mix(haze,vec3(.87,.916,.936)*(1.-.84*night),smoothstep(114.,240.,dist)*.83);
  return mix(col,sky,clamp(air,0.,1.));
}
`
const vertex = `
attribute vec3 color;
varying vec3 P,V,C;
void main(){
  vec4 p=vec4(position,1.);
  vec3 norm=normal;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    norm=mat3(instanceMatrix)*normal;
  #endif
  P=(modelMatrix*p).xyz;
  V=normalize(mat3(modelMatrix)*norm);
  C=color;
  #ifdef USE_INSTANCING_COLOR
    C*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const terrain = `
vec3 surface(inout vec3 N){
  vec2 uv=P.xz+P.y*vec2(.34,.48);
  float broad=cloud(uv*.046);
  float fine=n(uv*.094)-.5;
  float noise=n(uv*.32)-.5;
  float crag=n(uv*.013)-.5;
  float elev=P.y+crag*4.+fine*.8;
  float slope=1.-max(0.,N.y);
  float stone=smoothstep(.115,.36,slope+.082*fine+.075*noise+.16*crag+smoothstep(6.,16.,elev)*.16);
  vec3 grass=mix(vec3(.24,.35,.08),vec3(.86,.74,.34),clamp(.46+C.x*.36+crag*.3+fine*.13,0.,1.));
  grass=mix(grass,vec3(.35,.52,.16),max(0.,-C.y));
  vec3 rock=mix(vec3(.19,.178,.169),vec3(.62,.58,.505),clamp(.46+crag*.53+fine*.57+.06*sin(P.y*21.+fine*7.),0.,1.));
  vec3 ground=mix(grass,rock,stone);
  ground=mix(ground,vec3(.83,.71,.49),max(C.y,1.-smoothstep(.07,.55,P.y+fine*.12)));
  float snow=max(C.z,smoothstep(11.,17.,elev+3.*crag-8.*slope+fine*3.));
  ground=mix(ground,vec3(.96,.975,1.),snow);
  vec4 detail=texture2D(atlas,P.xz/160.+.5);
  float mapped=step(max(abs(P.x),abs(P.z)),79.9);
  ground=mix(ground,detail.rgb,detail.a*.88*mapped*step(.01,detail.r));
  N=normalize(N+vec3(fine,noise,crag)*(.17+.34*stone));
  return ground*(.86+.25*broad+.155*fine+.125*noise+.075*crag);
}`
const solid = `
void main(){
  if(reflection>.5 && P.y<-.01)discard;
  vec3 N=normalize(V);
  if(!gl_FrontFacing)N=-N;
  vec3 base;
  float shine=0.;
  #ifdef GROUND
    base=surface(N);
  #else
    base=C;
    if(base.r>1.3){base.r-=1.;shine=1.;}
    vec2 plane=vec2(dot(P.xz,vec2(.82,.58)),P.y);
    float stone=smoothstep(.55,.75,base.r)*smoothstep(.33,.51,base.g)*(1.-shine);
    vec2 blocks=plane*vec2(2.6,6.6);
    blocks.x+=.5*mod(floor(blocks.y),2.);
    vec2 border=abs(fract(blocks)-.5);
    float mortar=smoothstep(.421,.5,max(border.x,border.y));
    float textureScale=1.-smoothstep(18.,66.,distance(cameraPosition,P));
    base*=.917+.143*n((P.xz+P.y)*.19)-.18*stone*mortar*textureScale;
    base*=1.+(f(floor(blocks)/512.)-.5)*.11*textureScale*stone;
  #endif
  float diff=dot(N,sun);
  float lit=shadow(P+N*.04);
  float m=clamp(diff*.85+.16,0.,1.);
  vec3 shade=ambient*(.84+.16*N.y);
  #ifndef GROUND
    shade+=ambient*.44*max(0.,dot(N,normalize(cameraPosition-P)))*(1.-smoothstep(3.,16.,distance(cameraPosition,P)));
  #endif
  vec3 col=base*(shade+light*lit*m);
  col+=vec3(1.,.75,.41)*shine*(.16+night*.77+lit*pow(max(0.,dot(normalize(cameraPosition-P+sun*distance(P,cameraPosition)),N)),18.));
  col*=mix(.76,1.05,smoothstep(.32,.68,n(P.xz*.0033)));
  #ifdef GROUND
    float d=distance(P.xz,brush.xy)/max(.001,brush.z);
    if(brush.z>0. && d<1.014) col=mix(col,vec3(1.,.85,.48),d<.975?.16:.93);
  #endif
  gl_FragColor=vec4(fog(col),1.);
}`
const water = `
void main(){
  vec2 v=P.xz*vec2(.047,.23);
  float a=n(v+vec2(.003,.011)*time);
  float b=n(v*.52-vec2(.004,.007)*time);
  vec3 N=normalize(vec3((a-.5)*.084,1.,(b-.5)*.11));
  vec3 eye=normalize(cameraPosition-P);
  vec4 q=mirrorMatrix*vec4(P,1.);
  vec2 uv=q.xy/q.w*.5+.5+N.xz*vec2(.078,.22);
  vec3 mirrorColor=texture2D(mirror,clamp(uv,.001,.999)).rgb;
  float shore=texture2D(atlas,P.xz/160.+.5).b*step(max(abs(P.x),abs(P.z)),79.9);
  float shallows=smoothstep(.1,.94,shore+(a-.5)*.085);
  vec3 sea=mix(vec3(.01,.34,.43),vec3(.26,.8,.755),shallows);
  sea+=vec3(.021,.046,.054)*(n(P.xz*.024)*2.-1.+b-.5);
  float lit=shadow(P);
  sea*=ambient+light*(.3+.59*lit);
  float fresnel=.14+.58*pow(1.-max(.0,dot(N,eye)),2.);
  vec3 col=mix(fog(sea),mirrorColor,fresnel);
  float glint=pow(max(0.,dot(reflect(-eye,N),normalize(vec3(-.57,.35,-.65)))),16.);
  col+=(.87+glint*3.)*vec3(1.,.89,.7)*lit*smoothstep(.704,.87,.55*a+.45*b)*(1.-night);
  col+=light*vec3(.86,.95,1.)*smoothstep(.925,.992,shore+.13*(a-.5))*.66;
  float d=distance(P.xz,brush.xy)/max(.001,brush.z);
  if(brush.z>0. && d<1.014) col=mix(col,vec3(1.,.85,.48),d<.975?.16:.93);
  col=mix(col,haze*1.12,smoothstep(120.,200.,length(cameraPosition-P)));
  gl_FragColor=vec4(col,1.);
}`
const sky = `
void main(){
  vec3 dir=normalize(P-cameraPosition);
  float h=max(.0,dir.y);
  vec2 uv=dir.xz/(h+.16)*.104+time*.00024;
  float c=smoothstep(.4,.60,cloud(uv))*smoothstep(-.04,.12,dir.y);
  vec3 high=mix(vec3(.28,.61,.8),vec3(.022,.035,.113),night);
  vec3 color=mix(haze*1.14,high,smoothstep(-.13,.46,dir.y));
  float stars=step(.992,f(dir.xy*.8))*night*smoothstep(-.04,.1,dir.y);
  color=mix(color+stars,mix(vec3(1.,.94,.83),haze,.48-c*.48)*(1.-.9*night),c*.86);
  gl_FragColor=vec4(color,1.);
}`
export function lighting(renderer, scene) {
  const size = Math.min(3072, renderer.capabilities.maxTextureSize)
  const target = new T.WebGLRenderTarget(size, size)
  target.depthTexture = new T.DepthTexture(size, size)
  const mirror = new T.WebGLRenderTarget(768, 512)
  const mirrorCam = new T.PerspectiveCamera()
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide })
  const sunCam = new T.OrthographicCamera(-55, 55, 55, -55, 1, 230)
  const U = {}
  for (const [key, value] of Object.entries({
    grain: atmosphereNoise(),
    atlas: null,
    time: 0,
    depthMap: target.depthTexture,
    mirror: mirror.texture,
    sunMatrix: new T.Matrix4(),
    mirrorMatrix: new T.Matrix4(),
    reflection: 0,
    night: 0,
    ambient: new T.Color(),
    light: new T.Color(),
    haze: new T.Color(),
    sun: new T.Vector3(),
    brush: new T.Vector4(),
  }))
    U[key] = { value }
  const mat = (frag, props = {}) =>
    new T.ShaderMaterial({ uniforms: U, vertexShader: vertex, fragmentShader: common + frag, ...props })
  const land = mat(terrain + solid, { defines: { GROUND: 1 } })
  const model = mat(solid, { side: T.DoubleSide })
  const ocean = new T.Mesh(new T.PlaneGeometry(390, 390), mat(water))
  ocean.geometry.rotateX(-Math.PI / 2)
  const dome = new T.Mesh(
    new T.SphereGeometry(480, 32, 12),
    mat(sky, { side: T.BackSide, depthWrite: false }),
  )
  dome.renderOrder = -5
  scene.add(ocean, dome)
  function setTime(hour) {
    const t = hour === 'sunset' ? 1 : hour === 'night' ? 2 : 0
    U.night.value = t === 2 ? 1 : 0
    U.sun.value.set(-0.86, t === 1 ? 0.36 : 0.92, 0.44).normalize()
    U.ambient.value.setRGB(
      ...[
        [0.505, 0.555, 0.65],
        [0.51, 0.425, 0.515],
        [0.162, 0.24, 0.425],
      ][t],
    )
    U.light.value.setRGB(
      ...[
        [0.91, 0.735, 0.488],
        [1.37, 0.64, 0.31],
        [0.22, 0.31, 0.52],
      ][t],
    )
    U.haze.value.setRGB(
      ...[
        [0.604, 0.749, 0.839],
        [0.99, 0.649, 0.465],
        [0.117, 0.174, 0.31],
      ][t],
    )
  }
  setTime('day')
  function shadows(center) {
    const at = new T.Vector3(center.x * 0.77, 4, center.z * 0.77)
    sunCam.position.copy(at).addScaledVector(U.sun.value, 105)
    sunCam.lookAt(at)
    sunCam.updateMatrixWorld()
    U.sunMatrix.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse)
    ocean.visible = dome.visible = false
    scene.overrideMaterial = depth
    renderer.setRenderTarget(target)
    renderer.render(scene, sunCam)
    scene.overrideMaterial = null
    ocean.visible = dome.visible = true
    renderer.setRenderTarget(null)
  }
  function reflect(camera, look) {
    dome.position.copy(camera.position)
    mirrorCam.copy(camera)
    mirrorCam.position.y *= -1
    mirrorCam.lookAt(look.x, -look.y, look.z)
    mirrorCam.updateMatrixWorld()
    U.mirrorMatrix.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse)
    ocean.visible = false
    U.reflection.value = 1
    renderer.setRenderTarget(mirror)
    renderer.render(scene, mirrorCam)
    renderer.setRenderTarget(null)
    ocean.visible = true
    U.reflection.value = 0
  }
  return { U, model, land, shadows, reflect, setTime }
}
