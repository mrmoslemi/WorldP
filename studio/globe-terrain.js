import { normalAt } from './geography.js'
import { roads } from './roads.js'
import * as T from './vendor/three.module.min.js'

// Reuse the full-resolution position, color and normal buffers at every
// distance. Only the triangle lists change. Keep estuaries, narrow islands,
// ice edges, rivers and borders at native resolution even on a distant globe.
export function overviewIndex({ w, h, values, river, cover, zones }, stride, tiles, buffer) {
  const cols = w / stride,
    rows = h / stride
  if (!Number.isInteger(cols) || !Number.isInteger(rows)) throw Error('Invalid globe grid stride')
  const blocks = stride > 1 ? new Uint8Array(cols * rows) : null
  const dry = 1,
    fine = 2
  if (blocks)
    for (let j = 0; j < h; j += stride) {
      for (let i = 0; i < w; i += stride) {
        const start = j * w + i
        const zone = zones?.[start],
          ice = cover?.[start] === 3
        let land = false,
          sea = false,
          keep = false
        for (let v = j; v <= j + stride; v++)
          for (let u = i; u <= i + stride; u++) {
            const k = v * w + (u === w ? 0 : u)
            if (values[k] > 0) land = true
            else sea = true
            if (land && (zone !== zones?.[k] || ice !== (cover?.[k] === 3) || river?.[k] > 0.22)) keep = true
          }
        blocks[(j / stride) * cols + i / stride] = land ? (sea || keep ? fine : dry) : 0
      }
    }
  // With two mixed resolutions, a fan along their shared edge uses every
  // vertex on the finer side. This avoids cracks, including at the date line.
  const row = w + 1
  let size = 0
  const indices = buffer ?? new Uint32Array(6 * w * h)
  function triangle(a, b, c) {
    indices[size++] = a
    indices[size++] = b
    indices[size++] = c
  }
  function quad(a, step) {
    const c = a + row * step
    triangle(a, c, a + step)
    triangle(a + step, c, c + step)
  }
  function side(mid, a, increment, split) {
    if (!split) return triangle(mid, a, a + stride * increment)
    for (let k = 0; k < stride; k++) triangle(mid, a + k * increment, a + (k + 1) * increment)
  }

  // Keep each 11.25° square contiguous. Adjacent squares in a visible row
  // can then be drawn with one call, without copying any vertices per frame.
  const sideLength = 64 / stride
  for (let y = 0; y < rows; y += sideLength)
    for (let x = 0; x < cols; x += sideLength) {
      const start = size
      const x1 = Math.min(cols, x + sideLength),
        y1 = Math.min(rows, y + sideLength)
      for (let j = y; j < y1; j++)
        for (let i = x; i < x1; i++) {
          const k = j * cols + i
          if (blocks && !blocks[k]) continue
          const a = (j * row + i) * stride
          if (!blocks || blocks[k] === fine) {
            for (let y = 0; y < stride; y++)
              for (let x = 0; x < stride; x++) {
                const p = (j * stride + y) * w + i * stride + x,
                  q = (p + 1) % w ? p + 1 : p + 1 - w
                if (values[p] > 0 || values[q] > 0 || values[p + w] > 0 || values[q + w] > 0)
                  quad(a + y * row + x, 1)
              }
            continue
          }
          const west = blocks[i ? k - 1 : k + cols - 1] === fine,
            east = blocks[i === cols - 1 ? k - cols + 1 : k + 1] === fine
          const north = blocks[k - cols] === fine,
            south = blocks[k + cols] === fine
          if (!west && !east && !north && !south) {
            quad(a, stride)
            continue
          }
          const mid = a + ((row + 1) * stride) / 2
          side(mid, a, row, west)
          side(mid, a + row * stride, 1, south)
          side(mid, a + (row + 1) * stride, -row, east)
          side(mid, a + stride, -1, north)
        }
      if (tiles && size > start) {
        const axis = normalAt(((x + x1) * 180) / cols - 180, 90 - ((y + y1) * 90) / rows)
        const radius = 7 + 108 * Math.hypot(((x1 - x) * Math.PI) / cols, ((y1 - y) * Math.PI) / (2 * rows))
        tiles.push({ start, count: size - start, volume: new T.Sphere(axis.multiplyScalar(104), radius) })
      }
    }
  return size === indices.length ? indices : indices.slice(0, size)
}
export function terrainLevels(field, mesh) {
  const full = mesh.geometry
  const levels = new Map()
  // Prepare each index once, before the first gesture. Reuse the native
  // triangle buffer for the full-detail tiles, and share attributes across tiers.
  const indices = full.index.array
  for (const stride of [4, 2, 1]) {
    const geometry = stride === 1 ? full : new T.BufferGeometry()
    const tiles = []
    for (const [name, attr] of Object.entries(full.attributes)) geometry.setAttribute(name, attr)
    geometry.boundingSphere = full.boundingSphere
    const sorted = overviewIndex(
      field,
      stride,
      tiles,
      stride === 1 ? indices : new Uint32Array(indices.length),
    )
    geometry.setIndex(new T.BufferAttribute(sorted, 1))
    levels.set(stride, { geometry, tiles })
  }
  // Material arrays make the renderer and raycaster honour geometry groups.
  mesh.material = [mesh.material]
  return (stride, frustum, eye) => {
    const { geometry, tiles } = levels.get(stride)
    mesh.geometry = geometry
    geometry.clearGroups()
    let range
    for (const { start, count, volume } of tiles) {
      // A mountain may still peek over the limb. Keep a margin for its summit.
      if (volume.center.dot(eye) < -42 - volume.radius || !frustum.intersectsSphere(volume)) continue
      if (range && range.start + range.count === start) range.count += count
      else {
        geometry.addGroup(start, count, 0)
        range = geometry.groups.at(-1)
      }
    }
  }
}

// Only switch the GPU buffer when the mountains button changes. The source
// survey and regional maps remain untouched.
export function mountainView(field, mesh) {
  const position = mesh.geometry.attributes.position
  const native = position.array
  let level
  return (mountains) => {
    if (mountains === (position.array === native)) return
    if (!level) {
      level = native.slice()
      const point = new T.Vector3()
      const { w, h, values } = field
      for (let j = 0; j <= h; j++)
        for (let i = 0; i <= w; i++) {
          const k = j * w + (i % w)
          if (values[k] <= 1.1) continue
          const offset = (j * (w + 1) + i) * 3
          point.fromArray(native, offset).setLength(101.1).toArray(level, offset)
        }
    }
    position.array = mountains ? native : level
    position.needsUpdate = true
  }
}

// Keep a stable random order for growth with zoom. Submit only trees on
// the visible hemisphere and inside the camera, including a canopy margin.
export function forestView(forest) {
  const rows = forest.children
    .filter((mesh) => mesh.count)
    .map((mesh) => {
      const matrices = mesh.instanceMatrix.array.slice(0, mesh.count * 16)
      const colors = mesh.instanceColor.array.slice(0, mesh.count * 3)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      return { mesh, matrices, colors, total: mesh.count }
    })
  const crown = new T.Sphere(new T.Vector3(), 5)
  return (density, frustum, eye, flatten) => {
    forest.visible = density > 0
    if (!forest.visible) return
    for (const { mesh, matrices, colors, total } of rows) {
      const target = mesh.instanceMatrix,
        tint = mesh.instanceColor
      let n = 0
      const limit = Math.round(total * density)
      for (let i = 0; i < limit; i++) {
        const point = crown.center.fromArray(matrices, 16 * i + 12)
        if (point.dot(eye) < -23 || !frustum.intersectsSphere(crown)) continue
        const src = i * 16,
          k = n * 16
        for (let j = 0; j < 16; j++) target.array[k + j] = matrices[src + j]
        if (flatten) {
          point.setLength(Math.min(101.02, point.length()))
          point.toArray(target.array, k + 12)
        }
        tint.setXYZ(n, colors[3 * i], colors[3 * i + 1], colors[3 * i + 2])
        n++
      }
      mesh.count = n
      if (n) {
        for (const attribute of [target, tint]) {
          attribute.clearUpdateRanges()
          attribute.addUpdateRange(0, n * attribute.itemSize)
          attribute.needsUpdate = true
        }
      }
    }
  }
}

// Blend the two sides of each frontier before drawing the fine gold line.
// This only changes its appearance. Territorial picking uses the original grid.
function borderCoverage(field, k, offsets) {
  const { w, zones } = field
  const id = zones[k]
  if (id < 0) return 0
  let other = -1
  for (const d of offsets)
    if (zones[k + d] >= 0 && zones[k + d] !== id) {
      other = zones[k + d]
      break
    }
  if (other < 0) return 0
  let total = 0,
    higher = 0
  const high = Math.max(id, other)
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      const zone = zones[k + x + w * y]
      if (zone !== id && zone !== other) continue
      const weight = (3 - Math.abs(x)) * (3 - Math.abs(y))
      total += weight
      if (zone === high) higher += weight
    }
  return higher / total
}

// Use the regional least-cost road planner on a crop of each territory.
// Everything stays on the globe's native grid, including the river crossings.
export function routeSurvey(field, realms, book) {
  const { w, h, values, zones, river } = field
  const lines = new Uint8Array((w + 1) * (h + 1) * 3)
  // Include one full triangle beyond the filter kernel on either side,
  // so interpolation through the interior never crosses a false frontier.
  const offsets = [-1, 1, -w, w, -2, 2, -2 * w, 2 * w, -3, 3, -3 * w, 3 * w]
  for (let k = w; k < values.length - w; k++) {
    const u = k % w
    if (zones[k] < 0) continue
    const n = (k + Math.floor(k / w)) * 3
    lines[n] = Math.round(255 * borderCoverage(field, k, offsets))
    if (u === 0) lines[n + 3 * w] = lines[n]
  }
  for (const r of realms) {
    const col = (x) => Math.round(((x + 180) / 360) * w)
    const row = (z) => Math.round(((90 - z) / 180) * h)
    const xs = r.places.map((s) => col(s.x)),
      ys = r.places.map((s) => row(s.z))
    const left = Math.max(0, Math.min(...xs) - 55),
      top = Math.max(0, Math.min(...ys) - 55)
    const width = Math.min(w, Math.max(...xs) + 56) - left,
      height = Math.min(h + 1, Math.max(...ys) + 56) - top
    const area = {
      w: width,
      sites: r.places,
      lon: (i) => ((i + left) * 360) / w - 180,
      lat: (j) => 90 - ((j + top) * 180) / h,
      values: new Float32Array(width * height),
      river: new Float32Array(width * height),
      at: (x, z) => (row(z) - top) * width + col(x) - left,
    }
    for (let j = 0; j < height; j++)
      for (let i = 0; i < width; i++) {
        const n = j * width + i,
          k = (j + top) * w + left + i
        if (zones[k] !== r.index) continue
        area.values[n] = values[k]
        area.river[n] = river?.[k] || 0
      }
    const route = roads(area, r.royalRoad)
    book?.set(r.slug, area.roads)
    const neighbors = [-1, 1, -width, width]
    for (let j = 0; j < height; j++)
      for (let i = 0; i < width; i++) {
        const n = j * width + i
        if (!route[n] || area.values[n] <= 0) continue
        const k = ((j + top) * (w + 1) + left + i) * 3
        // Bridge diagonals where the two centres lie on opposite triangles.
        let strength = route[n]
        if (strength < 1 && neighbors.filter((d) => route[n + d] === 1).length >= 2) strength = 0.72
        lines[k + 1] = Math.round(strength * 255)
        lines[k + 2] = Math.round((area.royal?.[n] || 0) * 255)
      }
  }
  return new T.BufferAttribute(lines, 3, true)
}
