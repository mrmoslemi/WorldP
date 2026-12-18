import * as T from './vendor/three.module.min.js'
import { Batch } from './mesh.js'
import { clamp, mix } from './land.js'
import { frameAt, normalAt, rad } from './geography.js'

// Store distance to each centreline in terrain coordinates. Both shoulders
// follow the ground exactly, including across tile joins and changes of LOD.
// The second channel carries royal stages or the current selection.
export function roadInk(field, roads) {
  const scale = field.table ? 4 : 2
  const w = field.w * scale,
    h = field.h * scale
  const data = new Uint8Array(w * h * 2)
  const texture = new T.DataTexture(data, w, h, T.RGFormat)
  texture.magFilter = texture.minFilter = T.LinearFilter
  const pixel = field.table
    ? ({ x, z }) => [(x / field.span + 0.5) * w - 0.5, (z / field.span + 0.5) * h - 0.5]
    : ({ x, z }) => [(x / 360 + 0.5) * w - 0.5, (0.5 - z / 180) * h - 0.5]

  function draw(selected) {
    data.fill(0)
    for (const road of roads) {
      const channel = Number(selected ? road === selected : road.royal)
      const points = road.points
      for (let i = 1; i < points.length; i++) {
        const [x, y] = pixel(points[i - 1]),
          [u, v] = pixel(points[i])
        const stretch = field.table ? 1 : Math.max(0.45, Math.cos(points[i].z * rad))
        const dx = (u - x) * stretch,
          dy = v - y
        const square = dx * dx + dy * dy || 1
        const radius = field.table ? 6 : 3.5
        const sx = Math.max(0, Math.ceil(Math.min(x, u) - radius / stretch))
        const sy = Math.max(0, Math.ceil(Math.min(y, v) - radius))
        const ex = Math.min(w - 1, Math.max(x, u) + radius / stretch)
        const ey = Math.min(h - 1, Math.max(y, v) + radius)
        for (let j = sy; j <= ey; j++)
          for (let k = sx; k <= ex; k++) {
            const a = (k - x) * stretch,
              b = j - y
            const t = clamp((a * dx + b * dy) / square)
            const d = Math.hypot(a - t * dx, b - t * dy)
            const n = (j * w + k) * 2 + channel
            data[n] = Math.max(data[n], Math.round(255 * (1 - d / radius)))
          }
      }
    }
    texture.needsUpdate = true
  }
  draw(null)
  return { texture, draw }
}

const styles = {
  edo: 'Rope',
  intara: 'Rope',
  tala: 'Rope',
  aaren: 'Stone',
  kemet: 'Stone',
  alba: 'Stone',
  suyin: 'Stone',
}

// Short stone viaducts, timber trestles and lashed planks share the same
// bank elevations. Every panel follows the rise and fall of the deck.
function deck(b, style, length, slope, cloth) {
  const rope = style === 'Rope',
    stone = style === 'Stone'
  const half = length / 2
  const width = stone ? 1.36 : 1.12
  const post = stone ? 0xdec599 : 0x542a18
  const rail = stone ? 0xffe6af : rope ? 0xf3bd6a : 0x9d5226
  const rise = stone ? 0.83 : rope ? 0.27 : 0.49
  const level = (x) => slope * x + 0.09 + rise * (1 - (x / half) ** 2)
  const n = 2 * Math.ceil(half / (stone ? 0.34 : 0.24))
  const step = length / n
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5) - half
    const y = level(x),
      tilt = Math.atan(slope - (2 * x * rise) / (half * half))
    const color = stone ? (i % 2 ? 0xd4ac74 : 0xebcc94) : i % 2 ? 0xbe7536 : 0xe7a454
    b.box(x, y, 0, step / Math.cos(tilt) + 0.015, 0.15, width, color, [0, 0, tilt])
    if (stone) {
      const depth = 0.17 + 0.62 * Math.pow(x / half, 4)
      b.box(x, y - depth * 0.5 - 0.07, 0, step + 0.02, depth, width * 0.95, post)
    }
  }
  for (const side of [-1, 1]) {
    const z = side * width * 0.46
    const count = 2 * Math.ceil(half / 0.78)
    let last, base
    for (let i = 0; i <= count; i++) {
      const x = (length * i) / count - half
      const end = i === 0 || i === count
      const y = level(x)
      const height = rope ? 0.38 + 0.88 * (x / half) ** 2 : end ? 0.85 : 0.45
      const top = [x, y + height, z],
        foot = [x, y + 0.07, z]
      if (end || !rope) {
        const depth = end || (!stone && i % 2 === 0) ? 1.2 : 0.12
        const r = end ? 0.18 : 0.097
        b.box(x, y + (height - depth) / 2, z, r, height + depth, r, post)
      } else b.line(foot, top, 0.029, rail, 1, 5)
      if (last) {
        b.line(last, top, stone ? 0.085 : 0.054, rail, 1, 6)
        b.line(base, foot, 0.065, post, 1, 5)
      }
      if (end) {
        b.box(x, y + height + 0.03, z, 0.24, 0.13, 0.24, cloth)
        b.tube(x, y + height + 0.18, z, 0.125, 0.19, 0xffcc56, 0.18, 6)
      }
      last = top
      base = foot
    }
  }
}

export function roadBridges(field, realm, routes, material, flat = false) {
  const table = field.table
  const b = new Batch()
  const style = styles[realm.slug] || 'Timber'
  const built = []
  for (const road of routes) {
    road.bridges = []
    for (const [left, right] of road.crossings) {
      const a = road.points[left],
        c = road.points[right]
      const x = (a.x + c.x) / 2,
        z = (a.z + c.z) / 2
      const dx = table ? c.x - a.x : (c.x - a.x) * Math.cos(z * rad) * 100 * rad
      const dz = table ? c.z - a.z : (a.z - c.z) * 100 * rad
      const size = table ? 1 : 0.43
      const length = Math.max(2.45, Math.hypot(dx, dz) / size + 0.4)
      const angle = Math.atan2(-dz, dx)
      const y = flat ? 1.1 : mix(a.y, c.y, 0.5)
      const point = table ? new T.Vector3(x, y, z) : normalAt(x, z).multiplyScalar(100 + y)
      const shared = built.find((p) => p.point.distanceTo(point) < 1.4 * size)
      if (shared) {
        road.bridges.push(shared)
        continue
      }
      const bridge = { point, angle, style, length }
      built.push(bridge)
      road.bridges.push(bridge)
      b.frame.identity()
      if (!table) b.frame.makeRotationFromQuaternion(frameAt(x, z))
      b.frame.setPosition(point)
      const slope = flat ? 0 : (c.y - a.y) / (size * length)
      b.at(0, 0, 0, angle, size, () => deck(b, style, length, slope, parseInt(realm.cloth.slice(1), 16)))
    }
  }
  return built.length ? b.mesh(material) : null
}

// Keep the taller canopy back from the shoulders. The end of a bridge
// needs a wider clearing because of the low viewing angle along a bank.
export function clearApproaches(map, fertility) {
  const scale = map.w / map.span
  function clear({ x, z }, radius) {
    const cell = map.at(x, z)
    const r = Math.ceil(radius * scale)
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) fertility[cell + i + j * map.w] = 0
  }
  for (const road of map.roads) {
    for (const point of road.points) clear(point, 1.65)
    for (const span of road.bridges) clear(span.point, span.length / 2 + 3.4)
  }
}

// Look across the deck. If a ridge is in front, try the other bank and
// raise the camera just enough to see the centre of the bridge.
export function bridgeView(map, span) {
  const { point, angle } = span
  let best
  for (const offset of [18, 198, -18, 162]) {
    const yaw = angle / rad + offset
    const dx = Math.sin(yaw * rad),
      dz = Math.cos(yaw * rad)
    let slope = 0
    for (let d = 0.8; d < 15; d += 0.3) {
      const y = map.reliefHeight[map.at(point.x + dx * d, point.z + dz * d)]
      slope = Math.max(slope, (y - point.y) / d)
    }
    const pitch = clamp(Math.atan(slope) / rad + 12, 34, 72)
    const shift = (point.y + 0.5) / Math.tan(pitch * rad)
    if (!best || pitch < best.pitch)
      best = { x: point.x - shift * dx, z: point.z - shift * dz, yaw: ((yaw + 540) % 360) - 180, pitch }
  }
  return best
}
