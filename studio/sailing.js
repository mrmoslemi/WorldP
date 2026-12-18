import { defaultShip, steamRange } from './ships.js'
import * as T from './vendor/three.module.min.js'
import { geographic, normalAt, rad } from './geography.js'

// Offshore approach points, in degrees east and north. Each end of a
// passage is a shared anchorage. Extra fixes are only for clearing land.
export const ports = {
  alba: { vela: [-10.4, 39], westLake: [2, 39], piska: [16.4, 36.4], hearth: [31, 43.5] },
  itza: { rivers: [-73, 35], gulf: [-90, 23], east: [-78, 26], cliffs: [-117, 29], vosk: [-100, 16] },
  kemet: { saltStair: [-19, 16], delta: [29, 33.2] },
  intara: {
    leaves: [-62, 9],
    rain: [-44.4, 1.8],
    east: [-34, -4.5],
    ivara: [-37, -19],
    south: [-46, -28],
    west: [-79.5, 6],
  },
  edo: { salina: [-13, 5], echo: [1, 3.8] },
  aksara: { beacon: [10.5, -15], cape: [21, -38], lucera: [50.4, -22], outer: [63, -10], horn: [53.3, 10] },
  aaren: { sarda: [30, 35.6], north: [38, 42.6], mirrors: [51, 40.5], sindar: [64.5, 23] },
  turan: { kora: [49.5, 48] },
  suyin: { varsha: [72.8, 10], velin: [82.6, 11.5], yun: [112, 16], jade: [127.9, 27.7], iro: [142.5, 34] },
  tala: {
    maro: [94, 4],
    mira: [111, -24],
    sunda: [111, -9.6],
    gate: [119, -14],
    luma: [111.4, 8.4],
    east: [126, 12],
    nacre: [150.5, -7],
    pearl: [154, -20],
  },
  gora: { ilmen: [147, 44] },
}
const { alba, itza, kemet, intara, edo, aksara, aaren, turan, suyin, tala, gora } = ports

// Share of fair-wind cruise maintained after course corrections, turns and checks.
const waters = [
  {
    label: 'Open sea',
    factor: 0.9,
    routes: {
      'Aksara – Intara': [aksara.beacon, intara.ivara],
      'Aksara – Suyin': [aksara.horn, suyin.varsha],
      'Alba – Itza': [alba.vela, itza.rivers],
      'Edo – Intara': [edo.salina, intara.east],
      'Itza – Intara': [itza.east, intara.leaves],
      'Itza – Kemet': [itza.rivers, kemet.saltStair],
      'Kemet – Intara': [kemet.saltStair, intara.rain],
      'Outer Isles – Varsha': [aksara.outer, suyin.varsha],
      'Southern crossing': [aksara.cape, intara.south],
      'Sunda – Outer Isles': [tala.maro, aksara.outer],
      'Suyin – Itza': [suyin.iro, itza.cliffs],
      'Suyin – Sunda': [suyin.velin, tala.maro],
      'Tala – Aksara': [tala.mira, aksara.lucera],
      'Tala – Intara': [tala.pearl, intara.west],
      'Tala – Itza': [tala.nacre, itza.vosk],
    },
  },
  {
    label: 'Coasts and lakes',
    factor: 0.7,
    routes: {
      'Aaren – Suyin': [aaren.sindar, suyin.varsha],
      'Aaren – Turan': [aaren.mirrors, turan.kora],
      'Aksara coast': [aksara.lucera, [52.7, -14], [51, -4], aksara.horn],
      'Aksara – Aaren': [aksara.horn, aaren.sindar],
      'Alba – Aaren': [alba.hearth, aaren.north],
      'Alba – Kemet': [alba.vela, [-18.8, 26], kemet.saltStair],
      'Alba – Kemet delta': [alba.piska, kemet.delta],
      'Cape – Lucera': [aksara.cape, [31, -33], [47, -28], aksara.lucera],
      'Eastern Intara': [intara.ivara, [-33, -12], intara.east],
      'Eastern passage': [tala.east, suyin.jade],
      'Edo – Aksara': [edo.echo, aksara.beacon],
      'Forest coast': [edo.salina, [-7, 2.4], edo.echo],
      'Gora – Suyin': [gora.ilmen, suyin.iro],
      'Itza Gulf': [itza.gulf, [-83, 21.7], [-79.8, 21.5], itza.east],
      'Itza coast': [itza.rivers, itza.east],
      'Ivara coast': [intara.south, [-39, -23], intara.ivara],
      'Kemet – Aaren': [kemet.delta, aaren.sarda],
      'Kemet – Edo': [kemet.saltStair, [-18.7, 10], edo.salina],
      'Lake Piska': [alba.westLake, [10, 38.5], [16, 38.75], alba.piska],
      'Mira – Sunda': [tala.mira, tala.sunda],
      'Northern Intara': [intara.rain, [-51, 7.8], intara.leaves],
      'Pacific isthmus': [itza.vosk, [-87, 8], intara.west],
      'Pearl Stair': [tala.nacre, tala.pearl],
      'Rain Stair': [intara.east, intara.rain],
      'Spice passage': [tala.maro, [96, -5], [105, -10], tala.sunda],
      'Suyin coast': [suyin.iro, suyin.jade, [122, 20], suyin.yun],
      'Suyin – Tala': [suyin.yun, tala.luma],
      'Tala coast': [tala.east, [146, 2], tala.nacre],
      'Velin coast': [suyin.varsha, [77, 5], [80, 4.7], [84, 6], suyin.velin],
      'West Cape': [aksara.beacon, [10, -26], [16, -36], aksara.cape],
      'Western Itza': [itza.cliffs, [-112, 20], itza.vosk],
    },
  },
  {
    label: 'Island channels',
    factor: 0.5,
    routes: {
      'Lucera – Outer Isles': [aksara.lucera, [60, -22.3], [63, -17], aksara.outer],
      'Pearl passage': [tala.sunda, tala.gate],
      'Sunda ports': [tala.luma, [116.5, 13], [120, 11.5], [124, 11.4], tala.east],
      // Thread the channel between the two exposed shelves.
      'Sunda strait': [
        tala.gate,
        [119, -11],
        [121, -10.25],
        [124, -9.24],
        [126.8, -8.56],
        [130, -3],
        [132.5, -1.7],
        [134, 1.2],
        tala.east,
      ],
    },
  },
]

// On the Earth-sized atlas, a degree along a great circle measures 60 nmi.
// Sum the actual legs before rounding the elapsed time to the nearest hour.
export function sailingTime(path, knots) {
  const miles = passageMiles(path)
  return elapsedTime(miles, miles / knots, 24)
}

function passageMiles(path) {
  let miles = 0
  for (let i = 1; i < path.length; i++) {
    miles += (normalAt(...path[i - 1]).angleTo(normalAt(...path[i])) * 60) / rad
  }
  return miles
}

function elapsedTime(miles, underway, watchHours) {
  // Count overnight breaks only between travel days, never after arrival.
  const breaks = Math.max(0, Math.ceil(underway / watchHours) - 1)
  const hours = Math.round(underway + breaks * (24 - watchHours))
  const days = Math.floor(hours / 24),
    remainder = hours % 24
  const duration = [days && days + 'd', remainder && remainder + 'h'].filter(Boolean).join(' ') || '0h'
  return { miles, hours, duration }
}

export const passages = Object.assign({}, ...waters.map(({ routes }) => routes))
export function estimateVoyage(route, ship) {
  const { miles, factor } = route
  const watchHours = ship.sailArea ? 24 : 8
  const cruise = ship.cruise * factor
  // One fuel load per voyage. Only the remaining distance uses backup power.
  const steamMiles = ship.fuel ? Math.min(miles, steamRange(ship, factor)) : 0
  const backupMiles = ship.fuel ? miles - steamMiles : 0
  const underway = (miles - backupMiles) / cruise +
    (backupMiles ? backupMiles / (ship.fuel.knots * factor) : 0)
  const knots = backupMiles ? miles / underway : cruise
  return {
    ...route, ship, knots, watchHours, steamMiles, backupMiles,
    ...elapsedTime(miles, underway, watchHours),
  }
}

export const voyages = waters.flatMap(({ label, factor, routes }) =>
  Object.entries(routes).map(([name, path]) => estimateVoyage({
    name,
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    water: label,
    factor,
    miles: passageMiles(path),
  }, defaultShip)),
)

// Interpolate in 3D so each leg follows the short great-circle arc, even
// between longitudes on opposite sides of the map seam.
const step = 0.08
export function passagePoints(path) {
  const points = [normalAt(...path[0])]
  for (const end of path.slice(1)) {
    const a = points.at(-1),
      b = normalAt(...end)
    const angle = a.angleTo(b)
    const axis = a.clone().cross(b).normalize()
    const n = Math.ceil(angle / (step * rad))
    for (let i = 1; i < n; i++) points.push(a.clone().applyAxisAngle(axis, (angle * i) / n))
    points.push(b)
  }
  return points
}

// Leave five degrees of open water between a course and the mapped ice.
// Bin ice once by degree. An extra 1.25° covers rounding to a bin centre,
// half an interval between checks and half a terrain cell.
const iceMargin = 5
const iceLimit = Math.cos((iceMargin + 1.25) * rad)
function iceTest({ w, h, cover }) {
  if (!cover) return () => false
  const rows = Array.from({ length: 181 }, () => [])
  const seen = new Uint8Array(181 * 360)
  for (let j = 0; j <= h; j++) {
    const y = Math.round((j * 180) / h)
    for (let i = 0; i < w; i++) {
      if (cover[j * w + i] !== 3) continue
      const x = Math.round((i * 360) / w) % 360
      const k = y * 360 + x
      if (seen[k]) continue
      seen[k] = 1
      rows[y].push(normalAt(x - 180, 90 - y))
    }
  }
  return (p, lat) => {
    const y = Math.round(90 - lat)
    for (let j = Math.max(0, y - 7); j <= Math.min(180, y + 7); j++) {
      for (const ice of rows[j]) if (p.dot(ice) > iceLimit) return true
    }
    return false
  }
}

// Check the complete course before adding it. A change to the coast must
// never leave two disconnected fragments in the water.
export function openPassages(surface, field) {
  const nearIce = iceTest(field)
  const open = new Map()
  for (const [name, path] of Object.entries(passages)) {
    const points = passagePoints(path)
    const blocked = points.some((p, i) => {
      const { x, z } = geographic(p)
      if (field.values[surface.cell(x, z)] >= 0) return true
      return (i % 8 === 0 || i === points.length - 1) && nearIce(p, z)
    })
    if (!blocked) open.set(name, points)
  }
  return open
}

// Small chart symbols make junctions legible until the model ships are large enough.
function portMarkers(harbors, uniforms) {
  const geo = new T.BufferGeometry().setFromPoints(
    Array.from(harbors, (point) => normalAt(...point).multiplyScalar(100.13)),
  )
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float scale, pixelRatio;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(2.4*scale,4.,9.)*pixelRatio;
      }`,
    fragmentShader: `
      uniform float scale;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        float ring=smoothstep(.19,.42,r)*(1.-smoothstep(.59,.82,r));
        vec3 color=mix(vec3(.02,.13,.19),vec3(1.,.88,.5),ring);
        gl_FragColor=vec4(color,(1.-smoothstep(.8,1.,r))*(1.-smoothstep(7.,11.,scale)));
      }`,
  })
  const markers = new T.Points(geo, mat)
  markers.renderOrder = 1
  return markers
}

// A single ribbon draw call for every lane. The ocean and land depth buffer
// handle occlusion. Arc length keeps dash spacing consistent around bends.
export function sailingRoutes(surface, field) {
  const pos = [],
    across = [],
    coord = [],
    lane = [],
    indices = []
  const harbors = new Set(),
    courses = new Map()
  for (const [name, points] of openPassages(surface, field)) {
    const path = passages[name],
      id = courses.size + 1
    // Keep a sparse centre line for placing names and times. Include the
    // midpoint of short passages, even for the little ferry across Lake Piska.
    const steps = 2 * Math.max(8, Math.ceil(points.length / 36))
    const samples = Array.from({ length: steps + 1 }, (_, i) =>
      points[Math.round((i * (points.length - 1)) / steps)].clone().multiplyScalar(100.09),
    )
    courses.set(name, { id, samples })
    harbors.add(path[0])
    harbors.add(path.at(-1))
    let length = 0
    for (let i = 0; i < points.length; i++) {
      const p = points[i].clone().multiplyScalar(100.09)
      const next = points[Math.min(i + 1, points.length - 1)]
      const side = next
        .clone()
        .sub(points[Math.max(i - 1, 0)])
        .cross(p)
        .normalize()
      const a = pos.length / 3
      if (i) {
        length += points[i - 1].distanceTo(points[i]) * 100.09
        indices.push(a - 2, a - 1, a, a, a - 1, a + 1)
      }
      for (const sign of [-1, 1]) {
        pos.push(p.x, p.y, p.z)
        across.push(side.x * sign, side.y * sign, side.z * sign)
        coord.push(sign, length)
        lane.push(id)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('across', new T.Float32BufferAttribute(across, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(coord, 2))
  geo.setAttribute('lane', new T.Float32BufferAttribute(lane, 1))
  geo.setIndex(indices)
  const uniforms = { scale: { value: 1 }, pixelRatio: { value: 1 }, focus: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      attribute vec3 across;
      attribute float lane;
      uniform float scale, focus;
      varying vec2 line;
      varying float highlight;
      void main(){
        highlight=lane==focus ? 1. : 0.;
        float width=clamp((2.5+1.4*highlight)/scale,.1,1.3);
        line=vec2(uv.x,uv.y*clamp(scale/(14.+4.*highlight),.13,2.1));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position+across*width,1.);
      }`,
    fragmentShader: `
      uniform float focus;
      varying vec2 line;
      varying float highlight;
      void main(){
        vec2 d=vec2(line.x,max(0.,abs(fract(line.y)-.5)-.19-.045*highlight)*5.6);
        float edge=length(d);
        float ink=1.-smoothstep(.65,1.,edge);
        float light=1.-smoothstep(.29,.61,edge);
        vec3 gold=mix(vec3(1.,.92,.61),vec3(1.,.73,.19),highlight);
        float opacity=focus>0. && highlight<.5 ? .68 : 1.;
        gl_FragColor=vec4(mix(vec3(.015,.13,.21),gold,light),opacity*ink*(.65+.35*light));
      }`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.visible = false
  const markers = portMarkers(harbors, uniforms)
  mesh.add(markers)
  const available = voyages.filter(({ name }) => courses.has(name))
  return {
    mesh,
    harbors,
    available,
    course: [],
    setShip(ship) {
      for (let i = 0; i < available.length; i++) available[i] = estimateVoyage(available[i], ship)
    },
    focus(name) {
      const current = courses.get(name)
      uniforms.focus.value = current?.id || 0
      this.course = current?.samples || []
    },
    labels(eye, project) {
      const labels = []
      for (const voyage of available) {
        const { id, samples } = courses.get(voyage.name)
        const selected = id === uniforms.focus.value
        const points = []
        for (const p of samples) if (p.dot(eye) > (selected ? 0 : 20)) points.push(project(p))
        if (points.length > 1) labels.push({ voyage, selected, points })
      }
      return labels
    },
    update(enabled, scale, pixelRatio = 1) {
      mesh.visible = enabled
      markers.visible = scale < 11
      uniforms.pixelRatio.value = pixelRatio
      uniforms.scale.value = scale
    },
  }
}
