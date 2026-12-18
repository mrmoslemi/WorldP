import { north, vegetation } from './paleo-data.js'
import { clamp, mix } from './land.js'

function unpack(text, rows) {
  const values = new Uint8Array(720 * rows)
  const bytes = atob(text)
  let k = 0
  for (let i = 0; i < bytes.length; i += 2) {
    const end = k + bytes.charCodeAt(i)
    values.fill(bytes.charCodeAt(i + 1), k, end)
    k = end
  }
  if (k !== values.length) throw Error('Incomplete palaeoclimate data.')
  return values
}

const biomes = unpack(vegetation, 300)
const margin = unpack(north, 110)

export function biomeAt(x, z) {
  if (z < -60 || z > 90) return 0
  return biomes[clamp(Math.floor((90 - z) * 2), 0, 299) * 720 + ((Math.floor((x + 180) * 2) + 720) % 720)]
}

export function iceDistance(x, z) {
  const u = (x + 180) * 2 - 0.5,
    v = clamp((90 - z) * 2 - 0.5, 0, 108.99)
  const i = Math.floor(u),
    j = Math.floor(v)
  const a = (i + 720) % 720,
    b = (a + 1) % 720
  const row = 720 * j
  const s = mix(margin[row + a], margin[row + b], u - i)
  const t = mix(margin[row + a + 720], margin[row + b + 720], u - i)
  return (mix(s, t, v - j) - 80) / 8
}

// Use the revised ice front in North America. Elsewhere the source
// grid also marks isolated mountain glaciers beyond the polar sheets.
export function revisedNorthAmericanIce(x, z) {
  return x < -32 && z >= 38
}

// BIOME4 codes grouped for the miniature forest, terrain and canopy palettes.
// Dense tropical forest, seasonal woodland and scrub have separate tree mixes.
const coverByBiome = [
  0, 4, 4, 11, 10, 6, 10, 6, 6, 6, 6, 6, 7, 7, 8, 10, 8, 5, 5, 7, 8, 2, 9, 9, 9, 9, 9, 9, 3,
]
export function vegetationAt(x, z, altitude, depth, ripple) {
  if (depth >= 0) return 3
  const type = biomeAt(x, z)
  // Once the northern ice retreats, its old footprint is bare tundra
  // with open woodland farther down the valleys, never detached ice.
  if (type === 28 && revisedNorthAmericanIce(x, z))
    return depth < -3.2 && altitude < 5 && ripple > 0.12 ? 5 : 9
  const cover = coverByBiome[type]
  const southAmerica = x > -90 && x < -30 && z < 11
  // At this scale riverbanks can be smaller than a single grid cell. Keep a
  // narrow forest refuge at Ibara, the forest court in the book.
  if (Math.hypot((x - 11) / 2.5, (z - 5) / 2.3) < 1 + 0.18 * ripple) return 4
  if (southAmerica && z < -24 + ripple) {
    const coldEdge = -34.3 + 2.45 * ripple + 1.65 * Math.sin((x + 63) * 0.4) + Math.max(0, altitude - 2)
    if (z < coldEdge || depth > -1.9 + ripple * 0.52) return 9
    return 8
  }
  // Steppe pastures among the open woodland of Turan.
  if (z > 46 && z < 62 && x > 51 && x < 107 && ripple < 0.51 && cover !== 3) return 1
  if (depth > -1.9 + ripple * 0.52 && (z > 38 || (southAmerica && z < -11))) return 9
  if (cover === 3) return 3
  if (!cover) {
    // Newly exposed land that has no analogue in the model has no rainforest.
    if (z > 55 || z < -42) return 9
    if (Math.abs(z) < 24) return 7
    return 8
  }
  if (altitude > 5.9 && (cover === 4 || cover === 11)) return 5
  return cover
}

// RGB undergrowth and density of full-size trees for each atlas cover class.
export const palette = [
  [0.59, 0.65, 0.32, 0.46], // mixed
  [0.75, 0.69, 0.35, 0.04], // mammoth steppe
  [0.87, 0.7, 0.39, 0], // desert
  [0.84, 0.94, 1, 0], // land ice
  [0.24, 0.51, 0.23, 0.97], // tropical evergreen / semi-deciduous
  [0.49, 0.57, 0.4, 0.22], // open boreal
  [0.37, 0.52, 0.29, 0.6], // temperate or boreal conifer
  [0.72, 0.61, 0.28, 0.115], // dry tropical scrub and savanna
  [0.67, 0.59, 0.345, 0.035], // open grassland
  [0.59, 0.535, 0.403, 0], // cold steppe, tundra and rock
  [0.445, 0.56, 0.265, 0.58], // broadleaf and mixed woodland
  [0.535, 0.59, 0.24, 0.43], // seasonal tropical woodland
]

export function treeType(c, roll) {
  if (c === 4) return roll < 0.44 ? 'palm' : 'oak'
  if (c === 11 || c === 7) return 'oak'
  if (c === 10) return roll < 0.85 ? 'oak' : 'pine'
  if (c === 5 || c === 6) return 'pine'
  return roll < 0.42 ? 'oak' : 'pine'
}
