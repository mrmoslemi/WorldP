import { clamp, mix, noise, smooth } from './land.js'
import { iceDistance } from './paleo.js'

// Coordinate pairs in these profiles are degrees south, then degrees east.
// One continuous land interval per latitude leaves no tidal cuts in the cape.
function sample(path, s) {
  for (let i = 1; i < path.length; i++) {
    const [a, u] = path[i - 1],
      [b, v] = path[i]
    if (s <= b) return mix(u, v, clamp((s - a) / (b - a)))
  }
  return path.at(-1)[1]
}
const pacific = [
  [40, -73.15],
  [41.3, -73.4],
  [43, -74.7],
  [45.5, -75.1],
  [47, -74.4],
  [49.5, -75.7],
  [52, -75.1],
  [53.5, -74.1],
  [55, -72.6],
  [57.5, -71.4],
  [59.7, -72.3],
  [61, -74.5],
  [63, -77.3],
  [65.4, -76.3],
]
const atlantic = [
  [40, -56.36],
  [41.35, -57.37],
  [42, -58.63],
  [43.35, -59.25],
  [45, -60.4],
  [47.6, -59.2],
  [49.4, -56.6],
  [51.8, -56],
  [52.8, -57.2],
  [54, -60.4],
  [56, -62.2],
  [58.5, -61.3],
  [60, -59.6],
  [61.5, -56.2],
  [63, -54.4],
  [65.4, -55.2],
]

// Restore both missing stretches of the Central American isthmus. Each
// cross-section runs from a Pacific coast to a Caribbean coast, in latitude.
const isthmusSouth = [
  [-97, 17.1],
  [-94, 16],
  [-90, 13.4],
  [-87, 12.5],
  [-86, 10.45],
  [-84, 8.5],
  [-82.6, 8.1],
  [-81, 7.15],
  [-79.6, 7.65],
  [-78.5, 7.25],
  [-77.8, 5.6],
  [-75.2, 5.7],
]
const isthmusNorth = [
  [-97, 18.3],
  [-93, 18.1],
  [-89.1, 17.4],
  [-88.7, 16.3],
  [-86.3, 15.95],
  [-83.2, 15.3],
  [-82.8, 11.3],
  [-81.8, 10.7],
  [-80.9, 10.35],
  [-79.1, 10.9],
  [-77.4, 10.15],
  [-75.2, 9.3],
]

// A single southern margin across the Arctic Ocean, Beringia, the
// Labrador shelf and northern Alba. Use the same edge over water as
// over land, and keep the two ends of the date line at the same height.
const northernMargin = [
  [-180, 55.4],
  [-174, 54.6],
  [-167, 52.3],
  [-161, 53.1],
  [-153, 55.3],
  [-147, 56.7],
  [-142, 56],
  [-136, 53.6],
  [-132, 51.2],
  [-128, 48.7],
  [-123, 46.6],
  [-117, 45.3],
  [-111, 44.5],
  [-105, 45.6],
  [-101, 44.4],
  [-95, 43.6],
  [-89, 42.4],
  [-82, 42.9],
  [-75, 41.5],
  [-70, 39.6],
  [-66, 38.8],
  [-62, 39.6],
  [-56, 41.0],
  [-52, 41.4],
  [-49, 42.1],
  [-46.5, 45.1],
  [-44, 47.4],
  [-41.3, 51.8],
  [-38, 53.3],
  [-34, 55.8],
  [-29, 56.6],
  [-25, 55.2],
  [-21, 55.6],
  [-16, 53.7],
  [-12, 52.1],
  [-9, 50.2],
  [-5, 51.4],
  [1, 51.7],
  [7, 52.4],
  [12, 51.7],
  [17, 52.8],
  [22, 52.3],
  [27, 53.5],
  [34, 52.7],
  [38, 54.4],
  [43, 54.9],
  [49, 56.8],
  // The Ob, Yenisei and Lena lobes reach farther across the steppe.
  // Leave the intervening ridges above the winter towns clear.
  [54, 59],
  [59, 60.9],
  [61, 61.4],
  [64, 59.7],
  [68, 58.9],
  // The headlands above Winter Fold, Summer Stones, the Split Horn and
  // Aurora Steps reach under the new shore of the Northern Lake.
  [72, 62.4],
  [75, 63.95],
  [78, 62.6],
  [83, 60.45],
  [87, 59.65],
  [93, 61.5],
  [99, 59],
  [104, 58.3],
  [109, 61.8],
  [114, 64.2],
  [117, 62.9],
  [121, 60],
  [124, 61.4],
  [128, 64],
  [132, 62.9],
  [137, 58.5],
  [140, 58.8],
  [144, 61.8],
  [147, 63.4],
  [150, 61.6],
  [152, 59.7],
  [154, 54.2],
  [156, 50.7],
  [158, 49.7],
  [162, 52.6],
  [165, 55.6],
  [171, 56.8],
  [176, 55.2],
  [180, 55.4],
]
// Retreat of the Cordilleran and Laurentide fronts, in degrees north.
// Displace the entire edge, including the lobes from the climate grid.
// The Pacific end stays on the ocean side of the chart's cut.
const retreat = [
  [-180, 0],
  [-143, 0],
  [-132, 1.5],
  [-126, 2.7],
  [-121, 3.4],
  [-113, 5.7],
  [-106, 4.7],
  [-98, 5.3],
  [-92, 6.9],
  [-84, 6.0],
  [-77, 7.2],
  [-70, 6.2],
  [-62, 7.1],
  [-53, 6.0],
  [-49, 5.7],
  [-44, 1.7],
  [-40, 0],
  [180, 0],
]
function polarLimit(x) {
  // Sample the weathering on a ring so it repeats across the date line.
  const a = (x * Math.PI) / 180
  const u = Math.sin(a),
    v = Math.cos(a)
  const limit = sample(northernMargin, x) + 0.62 * noise(u * 32, v * 32) + 0.28 * noise(u * 103, v * 103)
  // Trace the 15 ka lobes before moving the front. Keep the southernmost
  // crossing on each meridian, so enclosed dry pockets cannot reappear.
  const shift = sample(retreat, x)
  for (let z = 38; z < limit; z += 0.125) {
    const lobe = iceDistance(x, z) + 2.85
    if (lobe < -1.6) continue
    const drift = noise(x * 0.35, z * 0.59) * 1.21 + noise(x * 1.7, z * 1.6) * 0.38
    if (lobe + drift >= 0) return z + shift
  }
  return limit + shift
}
// Cache the outline once, independently of the resolution of either mesh.
const polarEdge = Float32Array.from({ length: 1440 }, (_, i) => polarLimit(i / 4 - 180))
export function northernFront(x) {
  const u = (x + 180) * 4,
    left = Math.floor(u)
  return mix(polarEdge[(left + 1440) % 1440], polarEdge[(left + 1441) % 1440], u - left)
}

// Reshape only the display copy. From Tierra del Fuego the unbroken ice
// narrows over the strait before flaring into the Antarctic Peninsula.
export function shapeCoasts({ w, h, values, cover }) {
  for (let row = 0; row <= h; row++) {
    const s = (row * 180) / h - 90
    if (s >= -19 && s <= -5) {
      for (let i = Math.ceil((83 * w) / 360); i <= ((180 - 75.2) * w) / 360; i++) {
        const x = (i * 360) / w - 180
        const k = row * w + i
        const shore = 0.28 * noise(x * 1.7, s * 1.32)
        if (
          values[k] <= 0 &&
          -s >= sample(isthmusSouth, x) + shore &&
          -s <= sample(isthmusNorth, x) + shore
        ) {
          values[k] = 1.74 + 0.72 * noise(x * 0.68, s * 0.81)
        }
      }
    }
    if (s < 40 || s >= 65.4) continue
    const jag = noise(s * 1.1, 17) * 0.43 + noise(s * 2.35, 1) * 0.21
    const west = sample(pacific, s) + jag,
      east = sample(atlantic, s) - 0.85 * jag
    for (let i = 0; i < w; i++) {
      const x = (i * 360) / w - 180
      if (x < -91 || x > -22) continue
      const k = row * w + i
      const inside = x >= west && x <= east
      if (inside) {
        if (values[k] <= 0) values[k] = 1.1 + 0.58 * noise(x * 0.52, s * 0.48)
      } else {
        values[k] = -2.25
        cover[k] = 0
      }
    }
  }
}

// The exposed Pacific flank below High Lantern belongs entirely to the ice.
// The eastern edge follows the mountains, then turns across the Patagonian steppe.
const lantern = [
  [2, -78.6],
  [5, -77.7],
  [8, -76.3],
  [11, -73.3],
  [14, -70.2],
  [16, -66.8],
  [17, -66.35],
  [19.1, -66.25],
  [21.4, -66.8],
  [24.7, -67.7],
  [29, -68.5],
  [33, -69.4],
  [36, -69.9],
  [40, -70.4],
  [43, -69.45],
  [47, -69],
]
function andeanIce(x, s) {
  const edge = sample(lantern, s) + 0.4 * noise(x * 0.3, s * 1.4)
  const flank = Math.min((edge - x) * 1.5, s - 3.8 + 0.5 * noise(x, s))
  const shelf = s - 42.4 + 0.52 * noise(x * 0.55, s * 0.52) + 0.17 * noise(x * 1.8, s * 2.1)
  return Math.max(flank, shelf)
}

// Positive distances describe unclaimed ice. All consumers use the same
// margin, including point queries that do not have a mesh to sample.
export function sheetDepth(x, z) {
  if (z < -60) return -z - 52
  if (x > -91 && x < -29 && z < 0) return andeanIce(x, -z)
  // Both of the long southern islands, including their satellite islets.
  if ((x > 60 && x < 90 && z < -44) || (x > 160 && z < -31)) return 4.7
  // The Talai coast has two lobes separated by the Great Australian Bight.
  if (x > 110 && x < 156 && z < -27) {
    const edge = 32.25 + 0.95 * Math.sin((x - 119) * 0.45) + 0.62 * noise(x * 0.54, z * 0.8)
    return -z - edge
  }
  if (z < 38) return -10
  return z - northernFront(x)
}

// Sample the northern relief in a polar plane. Every meridian converges
// on the same point, without squeezing a row of noise into radial spikes.
function northernSurface(x, z, y, depth) {
  const angle = (x * Math.PI) / 180,
    radius = 90 - z
  const u = radius * Math.sin(angle),
    v = radius * Math.cos(angle)
  const inside = smooth(0, 7, depth)
  const basin = noise(0.135 * u, 0.135 * v)
  const wind = noise(0.38 * u + basin, 0.38 * v)
  const seams = 1 - Math.abs(noise(0.68 * u, 0.68 * v + wind * 0.5))
  const relief = 1.06 * basin + 0.57 * wind + 0.86 * seams ** 3 + 0.3 * noise(1.62 * u, 1.62 * v)
  const shelf = 3.12 + 3.1 * inside + 1.25 * smooth(0, 32, 32 - radius)
  const fissure = 1 - smooth(0, 0.12, Math.abs(noise(0.235 * u + 0.38 * basin, 0.235 * v)))
  const snow = shelf + relief * (1 - 0.39 * inside) - fissure * (0.78 - 0.48 * inside)
  // Preserve the mountains at the ice front. The interior covers the
  // former coastline, so submerged channels cannot cut through the sheet.
  const crest = Math.max(0, Math.min(11.6, y + 1.12) - snow)
  return snow + crest * (1 - smooth(1, 11, depth))
}

// Render a raised, scalloped ice front, gentler rolling interior and broken
// mountain spines. Keep rock relief under the ice visible in side views.
export function iceSurface(x, z, y, depth) {
  if (z >= 38) return northernSurface(x, z, y, depth)
  const cap = 1 - smooth(74, 89, Math.abs(z))
  const block = noise(x * 0.55, z * 0.7) * cap
  const fractures = noise(x * 2.6, z * 2.3) * cap
  const inside = smooth(0, 6.8, depth)
  const rim = 1 - inside
  const dome = 3.25 + 3.46 * inside + 1.24 * block + fractures * (0.38 + rim * 0.62)
  return Math.max(dome, Math.min(11.8, y + 1.26 + block * 0.76))
}
