import { byId } from './atlas-data.js'
import { wrap } from './geography.js'

// Survey coordinates use the Aren orientation. The Pacific meets the
// short edges. Each orientation uses the very same terrain and place data.
export const width = 2000,
  height = 2340,
  margin = 80
export const left = margin,
  top = margin,
  right = width - margin,
  bottom = height - margin
const [meridian, home] = byId.get('tera').center
export const seam = -153,
  southCut = -86,
  northCut = 83

// Monotone cubic interpolation, with harmonic means for the shared slopes.
// Keep the continental bands nearly linear. Ease out to the ice cuts and
// take up the difference in longitude in the two stretches of open ocean.
function axis(ticks) {
  const slopes = ticks.slice(1).map(([v, u], i) => (u - ticks[i][1]) / (v - ticks[i][0]))
  const tangent = ticks.map((_, i) => {
    const a = slopes[i - 1] ?? slopes[0],
      b = slopes[i] ?? slopes.at(-1)
    return (2 * a * b) / (a + b)
  })
  const curves = ticks.slice(1).map(([y, b], i) => {
    const [x, a] = ticks[i],
      length = y - x
    return { x, y, a, b, length, m: tangent[i], n: tangent[i + 1] }
  })
  function forward(v) {
    for (let i = 0; i < curves.length; i++) {
      if (v > curves[i].y) continue
      const { x, a, b, length, m, n } = curves[i],
        t = (v - x) / length
      return a + (b - a) * t * t * (3 - 2 * t) + length * t * (1 - t) * ((1 - t) * m - t * n)
    }
    return ticks.at(-1)[1]
  }
  // Rasterization needs an inverse for every pixel. Tabulate the one
  // dimensional inverse once, including the exact two endpoints.
  const low = ticks[0][1],
    span = ticks.at(-1)[1] - low
  const n = 16384
  const samples = new Float64Array(n + 1)
  samples[0] = ticks[0][0]
  samples[n] = ticks.at(-1)[0]
  for (let i = 1; i < n; i++) {
    const target = low + (span * i) / n
    let lo = samples[i - 1],
      hi = samples[n]
    for (let j = 0; j < 30; j++) {
      const m = (lo + hi) * 0.5
      if (forward(m) < target) lo = m
      else hi = m
    }
    samples[i] = (lo + hi) * 0.5
  }
  function inverse(t) {
    const u = Math.min(n, Math.max(0, ((t - low) * n) / span))
    const i = Math.min(n - 1, Math.floor(u))
    return samples[i] + (samples[i + 1] - samples[i]) * (u - i)
  }
  return { forward, inverse }
}

// Reduce the empty Pacific at both ends to keep the sheet close to square.
const east = axis([
  [seam, top],
  [-125, 143],
  [-82, 414],
  [-40, 692],
  [0, 926],
  [meridian, 1285],
  [112, 1695],
  [150, 1953],
  [175, 2110],
  [seam + 360, bottom],
])
// Thin the ice margins without clipping the Northern Lake, the southern
// islands, or either end of the ice bridge. Values are in paper units.
const north = axis([
  [southCut, left],
  [-76, 126],
  [-67, 181],
  [-52, 352],
  [-22, 658],
  [0, 883],
  [home, 1220],
  [42, 1354],
  [54, 1550],
  [65, 1756],
  [72, 1853],
  [northCut, right],
])

export function project(lon, lat) {
  const x = north.forward(Math.max(southCut, Math.min(northCut, lat)))
  const y = east.forward(lon - 360 * Math.floor((lon - seam) / 360))
  return [x, y]
}
export const longitude = (y) => wrap(east.inverse(y))
export const latitude = (x) => north.inverse(x)
export function unproject(x, y) {
  if (x < left || x > right || y < top || y > bottom) return null
  return [longitude(y), latitude(x)]
}

export const vara = project(meridian, home)

const unchanged = (x, y) => [x, y]
export function layout(northUp) {
  return {
    northUp,
    width: northUp ? height : width,
    height: northUp ? width : height,
    onPage: northUp ? (x, y) => [y, width - x] : unchanged,
    onSurvey: northUp ? (x, y) => [width - y, x] : unchanged,
  }
}
