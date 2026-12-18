import * as T from './vendor/three.module.min.js'
import { TAU, random } from './land.js'
const shapes = new Map()
const get = (key, make) => {
  if (!shapes.has(key)) shapes.set(key, make())
  return shapes.get(key)
}
const up = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  n = new T.Vector3()
const mat = new T.Matrix4(),
  normal = new T.Matrix3(),
  q = new T.Quaternion(),
  scale = new T.Vector3()
export const rgb = (c) =>
  Array.isArray(c)
    ? c
    : [((c >> 16) & 255) / 255 + (c > 0xffffff ? 1 : 0), ((c >> 8) & 255) / 255, (c & 255) / 255]
export const tone = (c, k) => rgb(c).map((i) => i * k)

// Bake repeated parts into one indexed, vertex-coloured mesh per selectable object.
export class Batch {
  constructor(seed) {
    this.pos = []
    this.norm = []
    this.col = []
    this.indices = []
    this.frame = new T.Matrix4()
    this.rand = random(seed)
  }
  at(x, y, z, angle, s, draw) {
    const was = this.frame
    this.frame = was
      .clone()
      .multiply(new T.Matrix4().makeRotationY(angle).scale(v.setScalar(s)).setPosition(x, y, z))
    draw()
    this.frame = was
  }
  put(shape, x, y, z, w, h, d, c, rot) {
    q.identity()
    if (typeof rot === 'number') q.setFromAxisAngle(up, rot)
    else if (Array.isArray(rot)) q.setFromEuler(new T.Euler(...rot))
    else if (rot) q.copy(rot)
    mat.compose(v.set(x, y, z), q, scale.set(w, h, d)).premultiply(this.frame)
    normal.getNormalMatrix(mat)
    const { position, normal: ns } = shape.attributes,
      [r, g, b] = rgb(c),
      start = this.pos.length / 3
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mat)
      n.fromBufferAttribute(ns, i).applyMatrix3(normal).normalize()
      this.pos.push(v.x, v.y, v.z)
      this.norm.push(n.x, n.y, n.z)
      this.col.push(r, g, b)
    }
    const idx = shape.index
    for (let j = 0; j < (idx?.count ?? position.count); j++)
      this.indices.push(start + (idx ? idx.array[j] : j))
  }
  box(x, y, z, w, h, d, c, rot) {
    this.put(
      get('b', () => new T.BoxGeometry()),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      rot,
    )
  }
  oval(x, y, z, w, h, d, c, rot, k = 10) {
    this.put(
      get('o' + k, () => new T.SphereGeometry(1, k, Math.ceil(k * 0.66))),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      rot,
    )
  }
  rock(x, y, z, w, h, d, c, rot) {
    this.put(
      get('r', () => new T.DodecahedronGeometry(1)),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      rot,
    )
  }
  tube(x, y, z, r, h, c, top = 1, k = 10, rot = 0) {
    this.put(
      get('c' + k + '/' + top, () => new T.CylinderGeometry(top, 1, 1, k)),
      x,
      y,
      z,
      r,
      h,
      r,
      c,
      rot,
    )
  }
  line(a, b, r, c, top = 1, k = 6) {
    const dir = new T.Vector3().subVectors(v.fromArray(b), n.fromArray(a)),
      l = dir.length()
    this.tube(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      l,
      c,
      top,
      k,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    )
  }
  curve(points, r, c, k = 0.85) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))).getPoints(points.length * 2)
    for (let i = 1; i < path.length; i++) {
      this.line(path[i - 1].toArray(), path[i].toArray(), r, c, k)
      r *= k
    }
  }
  tri(a, b, c, color) {
    const start = this.pos.length / 3,
      [r, g, l] = rgb(color)
    const norm = new T.Triangle(...[a, b, c].map((p) => new T.Vector3(...p)))
      .getNormal(n)
      .transformDirection(this.frame)
    for (const pt of [a, b, c]) {
      v.fromArray(pt).applyMatrix4(this.frame)
      this.pos.push(v.x, v.y, v.z)
      this.norm.push(norm.x, norm.y, norm.z)
      this.col.push(r, g, l)
    }
    this.indices.push(start, start + 1, start + 2)
  }
  mesh(material) {
    const g = new T.BufferGeometry()
    for (const [key, arr] of [
      ['position', this.pos],
      ['normal', this.norm],
      ['color', this.col],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, 3))
    g.setIndex(this.indices)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return new T.Mesh(g, material)
  }
}

export const white = 0xefd9ae,
  stone = 0xb99d74,
  roof = 0x216774,
  gold = 0x1d68c24,
  ink = 0x37302a
export function house(b, c = 0xa44920, detail = true) {
  const wall = tone(white, 0.76 + b.rand() * 0.29)
  b.box(0, -0.07, 0, 1, 1.56, 0.8, wall)
  for (const s of [-1, 1]) {
    b.box(0, 0.88, s * 0.245, 1.19, 0.084, 0.68, c, [s * 0.695, 0, 0])
    b.tri([s * 0.5, 1.1, 0], [s * 0.5, 0.68, 0.44], [s * 0.5, 0.68, -0.44], wall)
    if (detail) {
      b.box(s * 0.3, 0.42, 0.403, 0.135, 0.18, 0.018, ink)
      b.box(s * 0.504, 0.48, 0, 0.012, 0.22, 0.11, ink)
      b.box(s * 0.3, 0.43, -0.402, 0.14, 0.16, 0.02, ink)
    }
  }
  b.box(0, 0.25, 0.404, 0.2, 0.52, 0.026, ink)
  if (detail) {
    b.box(0.32, 1.02, -0.16, 0.145, 0.49, 0.14, stone)
    b.box(0, 0.32, 0.418, 0.14, 0.2, 0.025, 0x1d18f39)
    b.box(0, 0.7, 0, 1.045, 0.055, 0.85, 0x764722)
  }
}
export function dome(b, x, y, z, r, c) {
  b.tube(x, y, z, r, 0.22 * r, white, 1, 20)
  b.tube(x, y + 0.13 * r, z, r * 1.04, r * 0.066, gold, 1, 20)
  b.oval(x, y + 0.24 * r, z, r, 0.87 * r, r, c, 0, 22)
  b.tube(x, y + 1.04 * r, z, r * 0.55, 0.56 * r, c, 0, 20)
  b.tube(x, y + 1.38 * r, z, r * 0.07, r * 0.62, gold, 0, 8)
  b.oval(x, y + 1.28 * r, z, r * 0.12, r * 0.12, r * 0.12, gold)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    b.line(
      [x + Math.cos(a) * r * 0.574, y + 0.95 * r, z + Math.sin(a) * r * 0.574],
      [x, y + 1.32 * r, z],
      r * 0.016,
      gold,
    )
  }
}
function pennant(b, x, y, z, s, c) {
  b.at(x, y, z, 0, s, () => {
    b.tube(0, 0.85, 0, 0.026, 1.7, gold)
    b.tri([0, 1.64, 0], [0, 0.91, 0], [1.44, 1.34, 0.3], c)
    b.tri([0, 1.57, 0.01], [0, 1.46, 0.01], [1.34, 1.345, 0.31], gold)
  })
}
export function tower(b, h = 3, c = roof, flag = true) {
  b.tube(0, h * 0.5 - 1, 0, 0.56, h + 2, white, 0.76, 12)
  for (const y of [h * 0.57, h - 0.38, h]) b.tube(0, y, 0, 0.52, 0.095, stone, 1, 12)
  for (let j = 0; j < 7; j++) {
    const a = (j * TAU) / 7
    b.box(0.423 * Math.sin(a), h - 0.207, 0.423 * Math.cos(a), 0.106, 0.266, 0.04, ink, a)
  }
  b.tube(0, h + 0.64, 0, 0.63, 1.21, c, 0.09, 12)
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8,
      dx = Math.sin(a),
      dz = Math.cos(a)
    b.box(dx * 0.457, h * 0.69, dz * 0.457, 0.104, 0.52, 0.034, ink, a)
    b.box(dx * 0.474, h * 0.69, dz * 0.474, 0.062, 0.395, 0.035, 0x17a4921, a)
    b.box(dx * 0.497, h * 0.29, dz * 0.497, 0.13, 0.36, 0.047, ink, a)
  }
  for (let j = 0; j < 2; j++) b.tube(0, h + 0.092 + j * 0.178, 0, 0.628 - j * 0.082, 0.045, gold, 1, 12)
  b.tube(0, 0.35, 0, 0.622, 0.22, stone)
  b.tube(0, 0.69, 0, 0.56, 0.14, white)
  b.tube(0, h * 0.54, 0, 0.529, 0.083, c)
  b.tube(0, h + 1.4, 0, 0.09, 0.47, gold, 0.12)
  if (flag) pennant(b, 0, h + 1.24, 0, 0.52, 0xc43212)
}
export function temple(b, c = roof) {
  for (let i = 0; i < 4; i++) b.box(0, i * 0.16 - 0.54, 0, 3.8 - i * 0.16, 1.21, 3.45 - i * 0.14, stone)
  b.box(0, 1.51, 0, 2.4, 2.24, 2.24, white)
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.646
      b.tube(x, 1.53, side * 1.32, 0.1, 2.1, white, 0.78)
      b.tube(x, 2.45, side * 1.32, 0.132, 0.16, gold)
      b.box(x * 0.78, 1.53, side * 1.13, 0.32, 1.36, 0.1, ink)
      for (let j = 0; j < 3; j++) b.box(x * 0.78, 1.19 + 0.23 * j, side * 1.19, 0.12, 0.17, 0.028, 0x1744315)
      b.oval(x * 0.78, 2.19, side * 1.13, 0.16, 0.23, 0.05, ink)
      b.box(side * 1.206, 1.6, x * 0.65, 0.05, 1.14, 0.28, ink)
    }
    b.box(0, 2.04, side * 1.41, 0.4, 1.03, 0.026, 0x9b221b)
    b.box(0, 2.04, side * 1.43, 0.164, 0.164, 0.02, gold, [0, 0, 0.785])
    for (let i = -6; i <= 6; i++) b.box(i * 0.22, 2.566, side * 1.455, 0.1, 0.094, 0.038, 0xa37e3c)
    b.box(0, 1.69, side * 1.42, 0.4, 0.073, 0.03, gold)
  }
  b.box(0, 2.62, 0, 3.08, 0.27, 2.91, white)
  b.box(0, 2.8, 0, 3.16, 0.13, 3.02, c)
  b.tube(0, 3.04, 0, 1.23, 0.41, white, 1, 16)
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24
    b.box(1.216 * Math.sin(a), 3, 1.216 * Math.cos(a), 0.128, 0.19, 0.04, ink, a)
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      b.tube(1.32 * s, 2.92, 1.26 * t, 0.17, 0.27, white)
      b.tube(1.32 * s, 3.28, 1.26 * t, 0.21, 0.53, c, 0.014, 7)
      b.oval(1.32 * s, 3.59, 1.26 * t, 0.056, 0.073, 0.056, gold)
    }
  dome(b, 0, 3.22, 0, 1.36, c)
}
export function wallRing(b, r, h, k, c, keep) {
  const l = 2 * r * Math.tan(Math.PI / k)
  for (let i = 0; i < k; i++) {
    const a = (TAU * i) / k
    b.at(r * Math.sin(a), h, r * Math.cos(a), a, 1, () => {
      if (i !== 0) {
        b.box(0, -2.62, 0, l + 0.034, 5.25, 0.39, stone)
        b.box(0, -0.18, 0, l + 0.05, 0.2, 0.48, white)
        b.box(0, -1.34, 0, l + 0.05, 0.095, 0.46, white)
        for (let j = -1; j <= 1; j++) {
          b.box(j * 0.57, -0.72, 0.197, 0.09, 0.364, 0.02, ink)
          b.box(j * 0.57, -0.72, 0.211, 0.047, 0.236, 0.017, 0x16b3819)
        }
        b.box(0, -3.04, 0.184, 0.236, 3.24, 0.27, stone)
        const count = Math.ceil(l / 0.43)
        for (let j = 0; j < count; j++)
          b.box(((j + 0.5) * l) / count - l / 2, 0.095, 0, 0.225, 0.21, 0.34, white)
      } else {
        b.box(0, 0.04, 0, l, 0.67, 0.8, white)
        b.box(0, 0.37, 0, l + 0.2, 0.13, 0.86, c)
        b.box(0, -0.84, 0, l, 1.5, 0.23, ink)
        for (const s of [-1, 1]) b.box(s * (l * 0.25 + 0.28), -2.44, 0, l * 0.5 - 0.55, 5, 0.69, stone)
      }
      if (i % 2 === 0 || i === k - 1) {
        b.at(l * 0.49, 0, 0, 0, 1, () => {
          b.tube(0, -2.4, 0, 0.53, 5.98, white, 0.98, 9)
          b.tube(0, 0.47, 0, 0.59, 0.13, stone, 1, 9)
          b.tube(0, 1.06, 0, 0.666, 1.09, c, 0.03, 9)
          b.box(0, 0.14, 0.504, 0.12, 0.34, 0.031, ink)
          b.tube(0, -1.34, 0, 0.55, 0.09, white)
          b.tube(0, 0.575, 0, 0.63, 0.084, 0xd4b885)
          b.tube(0, 1.661, 0, 0.067, 0.265, gold, 0.016)
          b.box(0, -0.651, 0.511, 0.263, 0.734, 0.039, 0x992d21)
          b.box(0, -0.683, 0.534, 0.13, 0.13, 0.023, gold, [0, 0, 0.785])
          b.box(0, -0.951, 0.534, 0.263, 0.06, 0.02, gold)
          if (keep || i % 4 === 0) pennant(b, 0, 1.36, 0, 0.62, 0xab281a)
        })
      }
    })
  }
}
export function city(b, c = roof) {
  b.tube(0, -2.25, 0, 7.36, 3.05, stone, 0.99, 20)
  wallRing(b, 7.24, -0.12, 20, c, false)
  b.tube(0, -1.27, 0, 4.52, 3.98, white, 0.98, 16)
  wallRing(b, 4.34, 1.13, 16, c, true)
  for (const [r, y, count, s] of [
    [6.5, -0.74, 30, 1],
    [5.33, -0.74, 25, 1.03],
    [3.54, 0.69, 17, 1.04],
  ]) {
    for (let i = 1; i < count; i++) {
      const a = (i * TAU) / count
      b.at(r * Math.sin(a), y, r * Math.cos(a), a, s, () => {
        const h = b.rand() * 0.72
        b.box(0, h / 2, 0, 1, h + 0.25, 0.8, stone)
        b.at(0, h, 0, 0, 1, () => house(b, b.rand() < 0.68 ? 0xa64c27 : c))
      })
    }
  }
  b.tube(0, 0.75, 0, 2.83, 1.61, stone, 1, 12)
  b.at(0, 1.48, -0.55, 0, 1.42, () => temple(b, c))
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI + 0.46 * (i - 2.5)
    b.at(Math.sin(angle) * 3.66, 1.31, Math.cos(angle) * 3.66, angle, 0.71, () =>
      tower(b, i % 2 ? 6.2 : 4.7, c, i % 2 === 0),
    )
  }
  for (const side of [-1, 1]) {
    b.at(side * 2.56, 0.8, -1.96, 0, 1.1, () => tower(b, 6.36, c))
    b.at(side * 1.92, 1, 1.44, 0, 0.862, () => tower(b, 4.56, c))
    b.at(side * 3.47, 1, -0.05, 0, 0.82, () => temple(b, c))
    b.at(side * 5.36, -0.5, -2, 0, 0.86, () => tower(b, 4.1, c))
  }
  for (let i = 0; i < 21; i++) b.box(0, 1.74 - i * 0.128, 1.52 + 0.295 * i, 1.51, 0.22, 0.33, white)
}
export function bridge(b, c = stone) {
  const l = 18,
    h = 3.45
  for (let i = -3; i <= 3; i++) {
    const x = i * 3
    b.box(x, h * 0.5 - 1.6, 0, 0.59, h + 3, 0.96, c)
    b.tube(x, 0.05, 0.48, 0.36, 0.83, c, 0.74, 8)
    b.box(x, h + 0.23, 0, 0.47, 0.77, 1.23, white)
    for (const sign of [-1, 1]) {
      b.box(x, 1.61, 0.456 * sign, 0.38, 3.31, 0.385, c)
      b.box(x, 3.07, 0.59 * sign, 0.48, 0.21, 0.28, white)
      b.tube(x, h + 0.66, 0.5 * sign, 0.157, 0.37, white, 0.6)
      b.oval(x, h + 0.9, 0.5 * sign, 0.11, 0.14, 0.11, gold)
    }
    if (Math.abs(i) === 3) {
      for (const s of [-1, 1]) b.at(x, h, s * 0.65, 0, 0.68, () => tower(b, 1.51, roof))
    }
    if (i === 3) continue
    for (let j = 0; j < 20; j++) {
      const a = ((j + 0.5) / 20) * Math.PI
      const y = 1.36 * Math.sin(a)
      b.box(x + 1.5 - 1.36 * Math.cos(a), h - 0.96 + y * 0.5, 0, 0.184, 1.72 - y, 0.88, c)
      b.box(x + 1.5 - 1.35 * Math.cos(a), h - 1.8 + y, 0, 0.245, 0.31, 0.99, white, [0, 0, Math.PI * 0.5 - a])
    }
  }
  b.box(0, h, 0, l, 0.23, 1.23, c)
  for (const s of [-1, 1]) b.box(0, h + 0.21, s * 0.526, l, 0.31, 0.14, white)
}
export function boat(b, c = 0xf6e1bb) {
  b.oval(0, 0.05, 0, 1.21, 0.27, 0.39, 0x6a3e26)
  b.box(0, 0.25, 0, 1.77, 0.07, 0.45, stone)
  b.tube(-0.24, 1, 0, 0.035, 1.81, ink)
  b.tri([-0.22, 1.85, 0], [-0.22, 0.5, 0], [0.96, 0.5, 0], c)
  b.tri([-0.3, 1.62, 0], [-1.09, 0.5, 0], [-0.31, 0.5, 0], c)
  pennant(b, -0.24, 1.56, 0, 0.28, 0xb73719)
}
