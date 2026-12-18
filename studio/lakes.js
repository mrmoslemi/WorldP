import { mix, noise, smooth } from './land.js'
import { northernFront } from './glaciation.js'

// Each point is in the open water of one basin of the source atlas. The
// search limits guard against mistaking a passage to the ocean for a lake.
const basins = [
  // seed, survey bounds [west, south, east, north], adjoining realms, optional reshape
  [
    [16, 36],
    [-6, 29, 38, 47],
    ['aurelia', 'glaciera', 'tera'],
  ], // Piska
  [
    [35, 43],
    [26, 40, 43, 48],
    ['glaciera', 'tera'],
  ], // Black
  [
    [51, 41],
    [43, 34, 57, 52],
    ['glaciera', 'tera', 'torun'],
  ], // Caspian
  [[38, 22], [32, 13, 44, 31], ['aurelia']], // Rava
  [[100, 70], [69, 62, 142, 79], ['torun', 'karsen'], moveNorthernLake], // Northern Lake before its southward shift
]

// The small inland depressions have no full shoreline in the source grid.
// Each lobe is [longitude, latitude, long radius, short radius, tilt in degrees].
// Overlapping lobes form narrows, bays and long branching arms.
// prettier-ignore
const depressions = [
  ['sahul', [[137.1,-25.5,2.25,1.14,-67],[136.1,-24.3,1.57,.57,-19],[138.1,-23.9,1.65,.59,55],[138.3,-27.2,1.18,.59,-18]]],
  ['nareth', [[-87.1,43.72,2.49,.95,7],[-87.4,42.66,1.94,.76,83],[-86.34,44.36,1.18,.68,29]]],
  ['nareth', [[-82.8,43.68,1.71,.89,-63],[-81.45,42.17,1.98,.65,21],[-83.61,44.39,.8,.53,-6]]],
  ['nareth', [[-113.14,40.44,1.43,.67,-67],[-113.96,41.01,.92,.6,36]]],
  ['torun', [[75.94,46.21,2.45,.64,9],[73.95,45.68,1.06,.53,41],[78.44,46.04,1.04,.45,-14]]],
  ['torun', [[107.12,53.42,2.74,.61,46],[109.15,55.22,1.47,.5,68],[105.12,51.9,1.21,.43,19]]],
  ['aurelia', [[14.35,14.1,1.52,1.04,-53],[13.62,15.46,.94,.62,19],[15.42,13.69,.99,.52,48]]],
]
const shores = [...basins.map((b) => b[2]), ...depressions.map(([realm]) => [realm])]
export function lakeBordersRealm(id, realm) {
  return id && shores[id - 1].includes(realm)
}

function cutLake(field, lobes, id) {
  const { values } = field
  const rim = 1.15
  const axis = lobes.map(([x, z, a, b, angle]) => {
    const theta = (angle * Math.PI) / 180
    return { x, z, a, b, cos: Math.cos(theta), sin: Math.sin(theta) }
  })
  const bounds = ['x', 'z'].map((key) => [
    Math.min(...axis.map((v) => v[key] - v.a)) - rim,
    Math.max(...axis.map((v) => v[key] + v.a)) + rim,
  ])
  const extent = [bounds[0][0], bounds[1][0], bounds[0][1], bounds[1][1]]
  patch(field, extent, (k, x, z) => {
    const u = x + 0.21 * noise(x * 1.14, z * 1.48)
    const v = z + 0.18 * noise(x * 1.58 + 47, z * 1.32)
    let d = Infinity
    for (const l of axis) {
      const dx = u - l.x,
        dz = v - l.z
      d = Math.min(
        d,
        (Math.hypot((dx * l.cos + dz * l.sin) / l.a, (dz * l.cos - dx * l.sin) / l.b) - 1) * l.b,
      )
    }
    d += 0.083 * noise(x * 3.1, z * 2.7)
    if (d <= 0) {
      values[k] = -2.35 + d
    } else if (values[k] > 0 && d < rim) {
      // Expose a narrow beach that rises into the surrounding hills.
      values[k] = mix(0.56 + 0.48 * d, values[k], smooth(0, rim, d))
    }
  })
  // Include adjoining pockets of lower water from the original terrain.
  traceBasin(field, id, [lobes[0], extent])
}

function traceBasin(field, id, [[lon, lat], [west, south, east, north], , reshape]) {
  const { values, w, h, lakes } = field
  const col = (x) => Math.round(((180 + x) * w) / 360)
  const row = (z) => Math.round(((90 - z) * h) / 180)
  const seed = row(lat) * w + col(lon)
  if (values[seed] > 0) return
  const l = col(west),
    r = col(east),
    t = row(north),
    b = row(south)
  const cells = new Set([seed])
  for (const k of cells) {
    const i = k % w,
      j = Math.floor(k / w)
    if (i <= l || i >= r || j <= t || j >= b) return
    for (const next of [k - 1, k + 1, k - w, k + w, k - w - 1, k - w + 1, k + w - 1, k + w + 1])
      if (values[next] <= 0) cells.add(next)
  }
  // A stray gap in a different terrain save is not an inland lake.
  if (id <= basins.length && cells.size < Math.max(2, (w * h) / 10000)) return
  if (reshape) return reshape(field, cells, id)
  for (const k of cells) {
    lakes[k] = id
    // Keep fine inlets visible against the steep slopes of the land mesh.
    values[k] = Math.min(values[k], -2.7)
  }
}

// Keep the outline of the saved northern bays. Move them south by about
// six degrees, tapering the shift at the narrow eastern end. The former
// lake bed beyond this line returns to the continuous polar sheet.
function moveNorthernLake({ w, h, values, lakes }, cells, id) {
  const rim = new Map()
  for (const k of cells) {
    const i = k % w
    // Keep a dry divide above the Pacific inlet even on the wider original atlas.
    if ((i * 360) / w - 180 > 134) continue
    const lat = 90 - (Math.floor(k / w) * 180) / h
    rim.set(i, Math.max(rim.get(i) ?? -90, lat))
  }
  const west = Math.min(...rim.keys()),
    east = Math.max(...rim.keys())
  const reach = Math.ceil((2 * w) / 360)
  for (const [i, lat] of rim) {
    const x = (i * 360) / w - 180
    // Round off abrupt steps in the source cliffs and weather their foot.
    let sum = 0
    for (let d = -reach; d <= reach; d++) sum += rim.get(i + d) ?? lat
    const ridge = sum / (2 * reach + 1) + 0.85 * noise(0.37 * x, 15) + 0.38 * noise(1.34 * x, 3)
    const front = northernFront(x)
    const north = Math.max(front + 1.45, ridge - 5.85 + 2.85 * smooth(115, 129, x))
    // Let the lower shore run over the grassland side of the ice front.
    // The dry ridges between the bays carry the steppe and Gori sites.
    const inset = (Math.min(i - west, east - i) * 360) / w
    const taper = Math.sqrt(Math.min(1, inset / 4))
    const south = front - 0.56 - taper * (0.52 + 0.42 * noise(x * 0.75, 4))
    const tip = front + 0.56 + (north - front - 0.56) * taper
    // A single water interval on each meridian submerges every island.
    const first = Math.ceil(((90 - tip) * h) / 180)
    const last = Math.floor(((90 - south) * h) / 180)
    for (let j = first; j <= last; j++) {
      const k = j * w + i
      lakes[k] = id
      values[k] = -4.6
    }
  }
}

function patch({ w, h }, [west, south, east, north], visit) {
  const first = Math.ceil(((90 - north) * h) / 180),
    last = Math.floor(((90 - south) * h) / 180)
  const start = Math.ceil(((180 + west) * w) / 360),
    end = Math.floor(((180 + east) * w) / 360)
  for (let j = first; j <= last; j++)
    for (let i = start; i <= end; i++) visit(j * w + i, (i * 360) / w - 180, 90 - (j * 180) / h)
}

export function inlandWaters(field) {
  const { values } = field
  // Build out the Atlantic shoulder of Portugal and the Rif. The pass is
  // low in the middle, with a spur above each of its two shores.
  patch(field, [-10, 33.45, -1, 38.4], (k, x, z) => {
    const bend = z - 35.96
    const crag = 0.25 * noise(x * 1.35, z * 2.35) + 0.12 * noise(x * 3.1, z * 4)
    const west = -8.35 - 0.13 * bend - 0.11 * bend * bend + crag
    const east = -3.53 + 0.24 * bend * bend + 0.18 * bend + crag
    if (x >= west && x <= east) values[k] = Math.max(values[k], 1.74 + 0.44 * noise(x * 1.3, z) + 0.13 * bend)
  })
  // The old Toman channel was at sea level from Piska to the rift.
  // Lift its bed and let the existing river trace drain north over land.
  patch(field, [29, 13.1, 35.8, 31.4], (k, x, z) => {
    if (z < 31.05 + 0.28 * noise(x, 4) && (z <= 24 || x < 33.5) && values[k] <= 0)
      values[k] = 1.64 + 0.24 * noise(x, z)
  })
  // Trace the saved shorelines before laying down the ice. Only the single
  // connected northern lake stays open. Other Arctic channels still freeze.
  field.lakes = new Uint8Array(values.length)
  basins.forEach((basin, i) => traceBasin(field, i + 1, basin))
  depressions.forEach(([, lobes], i) => cutLake(field, lobes, basins.length + i + 1))
}

// Ease the ice cliffs down to the water along the northern shore.
export function gradeIceShore(field) {
  const { w, h, values, cover, lakes } = field
  const radius = Math.ceil((2 * h) / 180)
  patch(field, [66, 55, 145, 77], (k, x, z) => {
    if (cover[k] !== 3) return
    let d = radius * radius
    for (let j = -radius; j <= radius; j++)
      for (let i = -radius; i <= radius; i++) {
        if (lakes[k + j * w + i]) d = Math.min(d, i * i + j * j)
      }
    const edge = smooth(0, radius, Math.sqrt(d))
    values[k] = values[k] * edge + (1.15 + 0.52 * noise(x * 1.7, z * 2.3)) * (1 - edge)
  })
}
