import * as T from './vendor/three.module.min.js'
import { normalAt, rad } from './geography.js'
import { random, smooth } from './land.js'

// Loose rows of cumulus and wisps, mostly over the seas. Each group has
// its own wind speed, height and tilt relative to the local parallels.
const weather = [
  [-44, 29, 1.3, -0.25],
  [-37, -5, 0.66, 0.28],
  [-39, -27, 0.88, -0.43],
  [-9, -44, 1.3, 0.14],
  [22, -53, 0.78, 0.28],
  [58, -32, 1.24, -0.29],
  [81, -6, 0.93, 0.14],
  [89, 13, 0.67, -0.24],
  [60, 53, 0.66, 0.15],
  [105, -49, 1.45, 0.35],
  [142, 18, 0.9, -0.6],
  [162, -11, 0.87, 0.2],
  [-147, 46, 1.13, 0.37],
  [-113, 2, 0.81, -0.23],
  [-88, 25, 0.75, 0.21],
  [-118, -36, 1.33, 0.16],
  [161, -51, 1.42, 0.09],
  [182, 17, 1.15, 0.42],
  [1, 54, 0.85, -0.16],
  [-16, 2, 0.72, -0.22],
  [50, 3, 0.73, 0.61],
  [-164, -19, 1.15, 0.1],
  [130, 38, 0.68, 0.22],
  [-10, 29, 0.48, 0.45],
]

// All cloud particles share one batch. The centres sit on concentric shells
// so a bank foreshortens at the limb and rotates with the planet.
export function makeClouds(U) {
  const rand = random(72)
  const centers = [],
    uv = [],
    forms = [],
    wind = [],
    indices = []
  for (const [lon, lat, size, slant] of weather) {
    const speed = 0.08 + rand() * 0.1,
      seed = rand() * 6.28
    function puff(x, y, h, width, height, density) {
      const lat0 = lat + (y + x * slant) * size
      const axis = normalAt(lon + (x * size) / Math.cos(lat0 * rad), lat0)
      const p = axis.multiplyScalar(105 + h * size)
      const k = centers.length / 3,
        pattern = rand()
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        centers.push(p.x, p.y, p.z)
        uv.push(u, v)
        forms.push(width * size, height * size, density, pattern)
        wind.push(seed, speed)
      }
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
    // A broken veil under the denser sunlit turrets.
    for (let i = 0; i < 6; i++)
      puff(rand() * 18 - 9, rand() * 3 - 1.6, 0.12, 4 + rand() * 4, 0.6 + rand() * 1.4, 0.28)
    for (let lobes = 0; lobes < 5; lobes++) {
      const x = lobes * 3.08 - 6.16 + rand() * 2.2
      const y = rand() * 4 - 2
      const r = (1.03 + rand() * 0.66) * (1 - 0.061 * Math.abs(x))
      puff(x, y, 0.4, 5.6 * r, 2.5 * r, 0.59)
      for (let j = 0; j < 4; j++) {
        const span = (1.35 + rand() * 2.2) * r
        puff(
          x + rand() * 3.8 - 1.9,
          y + rand() * 1.8 - 0.9,
          0.2 + span * 0.57,
          span * 1.41,
          span * 1.03,
          0.82,
        )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(centers, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('form', new T.Float32BufferAttribute(forms, 4))
  geo.setAttribute('wind', new T.Float32BufferAttribute(wind, 2))
  geo.setIndex(indices)
  const uniforms = {
    time: U.time,
    grain: U.grain,
    sun: U.sun,
    night: U.night,
    lamp: U.lamp,
    opacity: { value: 1 },
    proximity: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      uniform float time,opacity,proximity;
      attribute vec4 form;
      attribute vec2 wind;
      varying vec2 v;
      varying float seed,strength;
      void main(){
        float angle=.102*(sin(wind.x+time*wind.y*.14)-sin(wind.x));
        vec3 p=position;
        p.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xz;
        vec4 base=modelViewMatrix*vec4(p,1.);
        float facing=normalize(mat3(viewMatrix)*p).z;
        float spread=1.-smoothstep(.54,.97,facing)*(.51+.45*proximity);
        strength=form.z*opacity*smoothstep(-.17,.17,facing)*spread;
        if(strength<.005){gl_Position=vec4(2.,2.,2.,1.);return;}
        v=uv;
        seed=form.w;
        base.xy+=uv*form.xy;
        gl_Position=projectionMatrix*base;
      }`,
    fragmentShader: `
      varying vec2 v;
      varying float seed,strength;
      uniform sampler2D grain;
      uniform vec3 lamp,sun;
      uniform float time,night;
      void main(){
        vec2 st=v*vec2(.069,.057)+vec2(seed,seed*.67);
        vec2 drift=time*vec2(.00032,-.00015);
        float body=texture2D(grain,st+drift).g-.5;
        float billow=texture2D(grain,st*2.85-drift).g-.5;
        float vapor=texture2D(grain,st*7.7+drift).b-.5;
        float fluff=body*.5+billow*.31+vapor*.2;
        float dist=length(v)+fluff;
        float alpha=1.-smoothstep(.34,.95,dist);
        vec3 n=normalize(vec3(v,sqrt(max(.0,1.-dot(v,v)))));
        float light=smoothstep(-.39,.86,dot(n,sun)+v.y*.3-fluff*.88);
        vec3 high=vec3(1.,.992,.96)*mix(vec3(1.),lamp,.23);
        vec3 low=vec3(.39,.58,.72);
        vec3 shade=mix(low,high,light)+.14*billow+.092*vapor;
        shade+=vec3(.16,.14,.12)*smoothstep(.47,.81,dist)*light;
        shade*=mix(vec3(1.),vec3(.29,.48,.74),night);
        gl_FragColor=vec4(shade,alpha*strength);
      }`,
  })
  const group = new T.Mesh(geo, mat)
  group.frustumCulled = false
  group.renderOrder = 10
  function update(cam, seconds, zoom, enabled) {
    group.visible = enabled && zoom < 6
    uniforms.opacity.value = (0.36 + 0.64 * smooth(0.6, 1, zoom)) * (1 - smooth(1.35, 6, zoom))
    uniforms.proximity.value = smooth(1.25, 3.8, zoom)
  }
  return { group, update }
}
