import { normalAt, wrap, rad } from './geography.js'
import { clamp, smooth } from './land.js'

export const globeLimits = { min: 0.6, max: 11 }
export const views = {
  trinara: ['Trinara', 24, 2, 1.15],
  americas: ['The Americas', -83, -8, 1.1],
  tala: ['Tala & Sunda', 128, -14, 1.86],
  lakes: ['The inland lakes', 24, 36, 1.94],
  gibraltar: ['Gibraltar', -6, 36, 3.9],
  'northern-lake': ['Northern Lake', 103, 64.5, 2.4],
  north: ['The Great Ice', -61, 80, 1.28],
  south: ['Southern Ocean', 122, -64, 1.1],
}
export function detailAt(zoom) {
  return {
    level:
      zoom < 0.93
        ? 'World'
        : zoom < 1.7
          ? 'Realms'
          : zoom < 3
            ? 'Cities'
            : zoom < 5.4
              ? 'Landmarks'
              : 'Routes',
    stride: zoom < 1.5 ? 4 : zoom < 3.2 ? 2 : 1,
    forest: smooth(0.76, 1.98, zoom),
    relief: smooth(0.6, 1.42, zoom),
    water: smooth(0.68, 1.42, zoom),
    roads: 0.38 * smooth(0.73, 1.3, zoom) + 0.62 * smooth(1.48, 5.4, zoom),
    cities: smooth(1.65, 2.12, zoom),
    landmarks: smooth(2.98, 3.68, zoom),
    detail: smooth(1.45, 5.4, zoom),
    // Scale down the symbols as the ground occupies more of the view.
    court: (0.03 + 1.6 * smooth(0.71, 1.14, zoom)) / Math.pow(Math.max(1, zoom), 0.86),
  }
}

// A tilted camera orbits the point under the centre of the viewport. Raising
// the orbit needs a closer framing, or the near limb would leave the window.
export const tiltLimit = (z) => clamp((z - 1) * 50, 0, 60)
export function orbitFrame({ lon, lat, bearing, tilt }) {
  const outward = normalAt(lon, lat)
  const east = normalAt(lon + 90, 0),
    north = normalAt(lon, lat + 90)
  const top = north.multiplyScalar(Math.cos(bearing * rad)).addScaledVector(east, Math.sin(bearing * rad))
  const up = top
    .clone()
    .multiplyScalar(Math.cos(tilt * rad))
    .addScaledVector(outward, Math.sin(tilt * rad))
  const eye = outward
    .clone()
    .multiplyScalar(Math.cos(tilt * rad))
    .addScaledVector(top, -Math.sin(tilt * rad))
  return { outward, up, eye }
}

// Invert the orthographic projection relative to the tangent frame at the
// focus. Outside the disk, use the closest point on the visible horizon.
function offset(view, x, y) {
  const t = view.tilt * rad,
    b = view.bearing * rad
  y += Math.sin(t)
  const d = Math.max(1, Math.hypot(x, y) / 0.99999)
  x /= d
  y /= d
  const depth = Math.sqrt(Math.max(0, 1 - x * x - y * y))
  const vertical = y * Math.cos(t) - depth * Math.sin(t)
  return [
    x * Math.cos(b) + vertical * Math.sin(b),
    vertical * Math.cos(b) - x * Math.sin(b),
    depth * Math.cos(t) + y * Math.sin(t),
  ]
}
function rotateLatitude([east, north, z], lat) {
  const a = lat * rad
  return {
    y: z * Math.sin(a) + north * Math.cos(a),
    longitude: Math.atan2(east, z * Math.cos(a) - north * Math.sin(a)) / rad,
  }
}
// Keep the geographic point under the pointer fixed through zoom, even if
// north is no longer at the top. Do not pan when the cursor is over space.
export function zoomGlobe(view, factor, dx = 0, dy = 0, radius = 1) {
  const zoom = clamp(view.zoom * factor, globeLimits.min, globeLimits.max)
  const next = { ...view, zoom, tilt: Math.min(view.tilt, tiltLimit(zoom)) }
  if (zoom === view.zoom || (!dx && !dy)) return next
  const x = dx / radius,
    y = -dy / radius
  if (Math.hypot(x, y + Math.sin(view.tilt * rad)) > 1) return next
  const point = rotateLatitude(offset(view, x, y), view.lat)
  const ratio = view.zoom / zoom
  const after = offset(next, x * ratio, y * ratio)
  const [, north, z] = after
  const a = Math.asin(clamp(point.y / Math.max(1e-6, Math.hypot(north, z)), -1, 1))
  const latitude = (a - Math.atan2(north, z)) / rad
  // At a pole two camera positions can project the same point.
  const second = wrap(latitude + (Math.PI - 2 * a) / rad)
  next.lat = clamp(
    Math.abs(second) <= 90 && Math.abs(second - view.lat) < Math.abs(latitude - view.lat) ? second : latitude,
    -90,
    90,
  )
  next.lon = wrap(view.lon + point.longitude - rotateLatitude(after, next.lat).longitude)
  return next
}
export function dragGlobe(view, dx, dy, radius) {
  const b = view.bearing * rad,
    v = dy / Math.cos(view.tilt * rad)
  const east = -dx * Math.cos(b) + v * Math.sin(b)
  const north = dx * Math.sin(b) + v * Math.cos(b)
  return {
    ...view,
    lon: wrap(view.lon + east / (radius * rad * Math.max(0.21, Math.cos(view.lat * rad)))),
    lat: clamp(view.lat + north / (radius * rad), -90, 90),
  }
}
export function interpolateView(start, end, t) {
  const a = 1 - (1 - t) ** 3
  const v = { ...end }
  for (const key of ['lon', 'bearing', 'yaw']) v[key] = wrap(start[key] + a * wrap(end[key] - start[key]))
  for (const key of ['x', 'z', 'pitch', 'lat', 'tilt']) v[key] = start[key] + a * (end[key] - start[key])
  v.zoom = start.zoom * (end.zoom / start.zoom) ** a
  return v
}

// A trackpad can send several events before the next paint. Integrate the
// accumulated target on the frame clock, independent of the last event time.
export function scrollStep(zoom, goal, elapsed) {
  const gap = Math.log(goal / zoom)
  if (Math.abs(gap) < 0.001) return goal
  return zoom * Math.exp(gap * (1 - Math.exp(-elapsed / 0.038)))
}
