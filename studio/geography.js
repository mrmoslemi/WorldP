import {realmById} from './realms.js'
import * as T from './vendor/three.module.min.js'
import { clamp, mix, ridge, noise } from './land.js'
import { item } from './world.js'
import { profile } from './figures.js'

export const rad = Math.PI / 180
export const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180
export const normalAt = (lon, lat, out = new T.Vector3()) =>
  out.set(
    Math.cos(lat * rad) * Math.sin(lon * rad),
    Math.sin(lat * rad),
    Math.cos(lat * rad) * Math.cos(lon * rad),
  )
export function geographic(v) {
  return { x: wrap(Math.atan2(v.x, v.z) / rad), z: Math.asin(clamp(v.y / v.length(), -1, 1)) / rad }
}
// Local +Y is the outward normal, +X is east and +Z points south.
export function frameAt(lon, lat) {
  return new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 - lat * rad, lon * rad, 0, 'YXZ'))
}
export function localPoint([lon, lat], x, z) {
  const a = Math.hypot(x, z) * 0.68 * rad
  if (!a) return { x: lon, z: lat }
  const t = Math.sin(a) / Math.hypot(x, z)
  return geographic(new T.Vector3(t * x, Math.cos(a), t * z).applyQuaternion(frameAt(lon, lat)))
}
export function shiftPath(points, start, end) {
  const q = new T.Quaternion().setFromUnitVectors(normalAt(start.x, start.z), normalAt(end.x, end.z))
  return points.map(([x, z]) => {
    const p = geographic(normalAt(x, z).applyQuaternion(q))
    return [p.x, p.z]
  })
}

export function projectItem(e, region) {
  if (!region) return e
  const center = e.pin ? { x: e.pin[0], z: e.pin[1] } : localPoint(region.anchor, e.x, e.z)
  const mapped = { ...e, ...center }
  if (e.points)
    mapped.points =
      e.globePath ||
      e.points.map(([x, z]) => {
        const p = localPoint(region.anchor, x, z)
        return [p.x, p.z]
      })
  return mapped
}
export function wholeWorld(data) {
  return {
    ...data.planet,
    items: [
      ...[data, ...data.regions].flatMap((region) => region.items.map((e) => projectItem(e, region))),
      ...data.planet.items,
    ],
  }
}

export function newPlanet() {
  const items = []
  const add = (category, model, name, x, z, scale, angle, label = true, extra = {}) => {
    const e = item(category, model, name, x, z, { angle, scale, label, ...extra })
    items.push(e)
  }
  // Additional editable miniatures are illustrative, not author-confirmed locations.
  add('Cities', 'village', 'Astera', 20, -26, 0.99, -0.35, true, { color: '#b94427' })
  add('Cities', 'citadel', 'Lucera', 47, -18, 0.61, -0.3, true, { color: '#b94428' })
  add('Cities', 'village', 'Cape Verde', -14, 15, 0.72, -0.13)
  add('Places', 'tower', 'Western Beacon', -9, 38, 1.07, 0.22, false)
  add('Places', 'tower', 'Aksara Gate', 40, -15, 0.82, -0.63, false)
  add('Places', 'temple', 'Northern Hall', 65, 40, 0.88, 0.17, false)
  add('Cities', 'village', 'Southern Isles', 114, -21, 1.3, -0.17)
  add('Places', 'temple', 'Island Temple', 141, 37, 1.1, 0.29)
  add('Cities', 'citadel', 'Eastern Court', 104, 32, 0.88, -0.36, true, { color: '#ad3723' })
  add('Cities', 'village', 'Red Cliffs', -111, 36, 1.24, 0.23)
  add('Places', 'temple', 'Sun Court', -56, -13, 1.05, 0.26)
  add('Cities', 'camp', 'Ice Camp', -67, -49, 1.15, 0.5)
  add('Places', 'tower', 'Northern Watch', -88, 50, 0.92, 0.24, false)
  for (const [x, z, a, s] of [
    [-21, -18, -0.21, 1.13],
    [67, -4, 0.56, 0.98],
    [-49, 29, 0.77, 1.05],
    [89, -38, -0.68, 1.22],
    [-147, 13, 0.44, 1.2],
    [-107, -20, -0.44, 1],
    [164, -31, 0.19, 0.99],
  ]) {
    add('Places', 'boat', 'Ocean sail', x, z, s, a, false)
  }
  for (const [name, x, z, a] of [
    ['giant-beaver', -88, 43, 1.2],
    ['doedicurus', -60, -29, -0.92],
    ['giant-ground-sloth', -57, -40, 1.2],
    ['short-faced-bear', 158, 58, -1.14],
    ['woolly-rhinoceros', 86, 56, -0.92],
    ['savarin', 51, 35, -1.2],
    ['martik', 55, 27, -0.8],
  ]) {
    const p = profile(name)
    add(p.category, p.model, p.name, x, z, 0.88, a, false, p)
  }
  // Cartographic embellishments live in the editable brush layer. The source
  // atlas stays independent, and Restore can remove these draft features.
  const marks = []
  const stroke = (tool, points, r, strength) => {
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        dx = points[j][0] - x,
        dz = points[j][1] - z
      const n = Math.ceil(Math.hypot(dx, dz) / (r * 0.6))
      for (let i = 0; i < n; i++)
        marks.push({ tool, x: x + (dx * i) / n, z: z + (dz * i) / n, r, strength, level: 0 })
    }
  }
  stroke(
    'mountains',
    [
      [28, 14],
      [26, 8],
      [26, 5],
      [23, 1],
      [25, -4],
      [27, -7],
      [30, -12],
      [31, -19],
    ],
    4.65,
    0.85,
  )
  stroke(
    'mountains',
    [
      [37, 10],
      [39, 7],
      [37, 2],
      [36, -3],
    ],
    3.75,
    0.78,
  )
  stroke(
    'mountains',
    [
      [-8, 31],
      [-5, 32],
      [1, 34],
      [6, 33],
      [11, 35],
    ],
    3.65,
    0.78,
  )
  stroke(
    'mountains',
    [
      [58, 36],
      [66, 33],
      [72, 34],
      [85, 30],
      [99, 28],
    ],
    3.38,
    0.55,
  )
  stroke(
    'mountains',
    [
      [-70, 7],
      [-76, -8],
      [-70, -20],
      [-69, -26],
      [-70, -41],
    ],
    3.2,
    0.53,
  )
  stroke(
    'mountains',
    [
      [-128, 58],
      [-116, 46],
      [-111, 39],
      [-109, 31],
    ],
    3.75,
    0.78,
  )
  stroke(
    'lake',
    [
      [31, 9],
      [30, 5],
      [31, 2],
      [32, 0],
      [31, -3],
      [31, -6],
    ],
    2.25,
    0.84,
  )
  stroke(
    'lake',
    [
      [31, -4],
      [32, -8],
      [33, -13],
      [34, -16],
      [32, -20],
      [32, -26],
    ],
    0.71,
    0.89,
  )
  stroke(
    'lake',
    [
      [31, 7],
      [33, 11],
      [35, 14],
      [33, 19],
      [32, 24],
      [31, 28],
      [31, 32],
    ],
    0.8,
    0.85,
  )
  return { items, marks, magnification: 1.1 }
}
const atlasLocations = {
  Fossara: [26, 24],
  Tovara: [46, 18],
  Vardena: [-4, 17],
  'Highland Court': [47, 40],
  'Rift Watch': [31.2, -11],
  'The Crossing': [42.7, -16],
  Edo: [12, 1.5],
  'Fossa Magna': [31, 1.6],
  Serrak: [41, 23],
  'Old pillars': [16, 46],
  Zuran: [9, 27],
  Ormez: [31, 32],
  Ormen: [37, 9],
  Sepenta: [35, 18],
  Ashir: [-8, 12],
  'Long horned buffalo': [23, -17],
  'Woolly mammoth': [14, 56],
  Shirdal: [36, 36],
  'Dire wolf': [66, 48],
  'Saber toothed cat': [28, -5],
}
const paths = {
  'Via Aksara': [
    [31, 1],
    [34, -3],
    [35, -8],
    [36, -11],
    [40, -16],
    [46, -16],
  ],
  'West road': [
    [26, 24],
    [20, 20],
    [13, 18],
    [6, 16],
    [-4, 17],
    [-14, 15],
  ],
  'Orchard road': [
    [6, 16],
    [11, 12],
    [13, 7],
    [16, 1],
    [20, -7],
    [20, -18],
    [20, -26],
  ],
  'Court road': [
    [43, 16],
    [46, 23],
    [46, 33],
    [47, 40],
  ],
}
// Migrate existing region files without changing their local coordinates or brush history.
export function prepareWorld(data) {
  data.regions ??= []
  if (!data.planet) {
    data.planet = newPlanet()
    for (const region of [data, ...data.regions]) {
      if (!region.items.some((e) => e.name === 'Fossara')) continue
      let stag = 0,
        boat = 0
      for (const e of region.items) {
        if (Object.hasOwn(atlasLocations, e.name)) e.pin = atlasLocations[e.name]
        if (e.name === 'Giant deer') e.pin = stag++ ? [1, 45] : [5, 49]
        if (e.name === 'Lake sail')
          e.pin = [
            [-12, -7],
            [49, -35],
            [57, 8],
            [-33, -39],
            [5, -41],
          ][boat++]
        if (e.points && Object.hasOwn(paths, e.name)) {
          e.globePath = paths[e.name]
          e.pin = e.globePath[0]
        }
      }
    }
  }
  for (const [i, region] of [data, ...data.regions].entries()) {
    region.anchor ??=
      region.items.some((e) => e.name === 'Fossara') || !i
        ? [29, 8]
        : [wrap(29 + 137 * i), 35 * Math.sin(3.8 * i)]
  }
  return data
}

// Paint a geodesic cap into an equirectangular field. One stroke spans both
// sides of the date line, and a polar cap can cover complete latitude rows.
export function stamp(field, m, onChange) {
  const { w, h, values, base, cover, native } = field
  const r = m.r * rad,
    ca = Math.cos(r),
    cy = Math.cos(m.z * rad),
    sy = Math.sin(m.z * rad)
  const row = ((90 - m.z) * h) / 180,
    extent = (m.r * h) / 180
  for (let j = Math.max(0, Math.ceil(row - extent)); j <= Math.min(h, Math.floor(row + extent)); j++) {
    const lat = Math.PI * (0.5 - j / h),
      k = Math.cos(lat) * cy,
      l = Math.sin(lat) * sy
    const span = (Math.acos(clamp((ca - l) / Math.max(k, 1e-14), -1, 1)) * w) / (2 * Math.PI)
    const x = ((m.x + 180) * w) / 360,
      first = Math.ceil(x - span)
    for (let i = first; i <= Math.min(Math.floor(x + span), first + w - 1); i++) {
      const off = j * w + ((i + w) % w)
      const d = Math.acos(clamp(l + k * Math.cos(((i - x) * 2 * Math.PI) / w), -1, 1)) / r
      if (d > 1) continue
      if(m.tool==='border'){
        if(values[off]>0){
          field.zones[off]=m.realm==='restore'?field.origin[off]:realmById.get(m.realm).index
          onChange?.(off)
        }
        continue
      }
      const f = (1 - d) ** 2 * (1 + 2 * d) * m.strength
      if (m.tool === 'raise' || m.tool === 'lower' || m.tool === 'mountains') {
        const lon = (i * 2 * Math.PI) / w,
          ring = (Math.cos(lat) * w) / (2 * Math.PI)
        const a = ring * Math.sin(lon),
          b = ring * Math.cos(lon)
        const jag =
          0.27 + 1.24 * ridge((a + j) * 0.124, (b + j) * 0.124) + 0.21 * noise(a * 0.22 + 12, b * 0.22)
        values[off] = clamp(
          values[off] + f * m.r * (m.tool === 'mountains' ? jag : m.tool === 'raise' ? 0.59 : -0.59),
          -4,
          21,
        )
      } else if (m.tool === 'level' || m.tool === 'lake' || m.tool === 'restore') {
        const goal = m.tool === 'lake' ? -3 : m.tool === 'level' ? m.level : base[off]
        values[off] = mix(values[off], goal, clamp(f * 3.1))
        if (m.tool === 'restore' && f > 0.06) cover[off] = native[off]
      } else if (f > 0.05) cover[off] = { grass: 1, sand: 2, snow: 3 }[m.tool]
      onChange?.(off)
    }
  }
}
