import * as T from '../studio/vendor/three.module.min.js'
import { Batch } from '../studio/mesh.js'

// Local axes in metres. A person stands on y=0 looking along +z.
// Bodies are batched. The two moving jobs have articulated sleeves and hands.
const amber = 0xe6a13d,
  teal = 0x18766c,
  cinnabar = 0xb33928,
  indigo = 0x3e6289
const trim = 0xe5ac54,
  linen = 0xffe6b1,
  boot = 0x3b241d,
  ink = 0x202126,
  brass = 0xb87a31
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })
const body = (b, x, y, z, rx, ry, rz, c, rot) => b.oval(x, y, z, rx, ry, rz, c, rot, 14)
function coat(b, c, skin, i, bend) {
  const scarf = i % 2 ? 0xf0cd91 : 0xe9ddb7
  for (const s of [-1, 1]) {
    const x = s * 0.127,
      z = s * 0.065
    b.oval(x, 0.062, z + 0.05, 0.088, 0.062, 0.157, boot)
    b.line([x, 0.061, z], [x, 0.38, z], 0.081, 0x56382a, 1.08)
    b.tube(x, 0.345, z, 0.094, 0.035, brass)
    b.line([x, 0.36, z], [x * 0.87, 0.83, 0], 0.075, 0x413331, 1.35)
  }
  b.tube(0, 0.733, 0, 0.273, 0.469, c, 0.65, 18)
  b.tube(0, 0.52, 0, 0.279, 0.041, trim, 0.973, 18)
  b.tube(0, 0.56, 0, 0.264, 0.017, linen, 1, 18)
  for (let j = 0; j < 20; j++) {
    let a = (j * Math.PI) / 10
    b.line(
      [0.27 * Math.sin(a), 0.542, 0.27 * Math.cos(a)],
      [0.18 * Math.sin(a), 0.965, 0.18 * Math.cos(a)],
      0.011,
      c,
      0.5,
    )
  }
  b.tube(0, 0.98, 0, 0.197, 0.082, boot, 1, 18)
  b.box(0, 0.978, 0.2, 0.102, 0.069, 0.021, trim)
  body(b, 0, 1.204, bend * 0.44, 0.235, 0.293, 0.154, c, [bend, 0, 0])
  for (const s of [-1, 1]) {
    body(b, s * 0.185, 1.35, bend, 0.097, 0.097, 0.115, c)
    b.line([s * 0.127, 1.415, bend + 0.097], [0, 1.218, bend + 0.135], 0.016, trim)
    b.line([s * 0.17, 1.37, bend - 0.079], [s * 0.238, 0.586, -0.155], 0.025, scarf, 1.2)
  }
  b.box(-0.168, 1.166, bend * 0.42 - 0.164, 0.11, 0.44, 0.054, scarf, [bend, 0, 0.075])
  body(b, 0, 1.394, bend, 0.214, 0.06, 0.162, scarf)
  b.tube(0, 1.459, bend, 0.072, 0.149, skin)
  const head = bend * 1.72
  body(b, 0, 1.595, head, 0.116, 0.16, 0.13, skin, [bend * 2, 0, 0])
  body(b, 0, 1.629, head - 0.046, 0.132, 0.138, 0.119, ink)
  for (let s of [-1, 1]) {
    b.oval(0.111 * s, 1.566, head, 0.025, 0.039, 0.025, skin)
    b.oval(0.044 * s, 1.606 - bend * 0.22, head + 0.119, 0.017, 0.007, 0.009, ink)
    b.oval(0.044 * s, 1.63 - bend * 0.22, head + 0.115, 0.026, 0.008, 0.008, boot)
  }
  b.oval(0, 1.568 - bend * 0.2, head + 0.127, 0.024, 0.038, 0.027, skin)
  if (i % 3 !== 1) body(b, 0, 1.509 - bend * 0.22, head + 0.055, 0.105, 0.093, 0.092, boot)
  else b.oval(0, 1.524 - bend * 0.21, head + 0.108, 0.032, 0.006, 0.007, boot)
  body(b, 0, 1.725, head - 0.018, 0.152, 0.093, 0.158, scarf)
  for (let j = 0; j < 3; j++)
    body(b, 0, 1.668 + j * 0.027, head, 0.155 - j * 0.002, 0.042, 0.154, j === 1 ? c : scarf, [
      bend * 0.6,
      0,
      j % 2 ? 0.13 : -0.11,
    ])
  b.oval(0.018, 1.69, head + 0.154, 0.02, 0.02, 0.009, trim)
  b.line([0.07, 1.685, head - 0.135], [0.14, 1.298, -0.137], 0.055, scarf, 0.65)
}
function observer(b, c, skin) {
  // Sight tube with a flared brass objective, held in both hands.
  b.line([0.04, 1.607, 0.13], [0.04, 1.65, 0.78], 0.041, boot, 1.86, 14)
  for (const z of [0.16, 0.24, 0.53, 0.74, 0.79]) {
    const y = 1.6 + 0.066 * z
    b.line([0.04, y, z - 0.02], [0.04, y, z + 0.02], 0.042 + 0.059 * z, trim, 1, 14)
  }
  b.line([0.04, 1.653, 0.81], [0.04, 1.653, 0.819], 0.071, ink, 1, 14)
  for (let s of [-1, 1]) {
    const elbow = [s * 0.259, 1.225, s < 0 ? 0.29 : 0.17],
      hand = [s < 0 ? -0.023 : 0.093, 1.59, s < 0 ? 0.49 : 0.25]
    b.line([s * 0.193, 1.345, 0], elbow, 0.093, c, 0.84, 10)
    b.oval(...elbow, 0.078, 0.079, 0.077, c)
    b.line(elbow, hand, 0.075, c, 0.65, 10)
    b.oval(...hand, 0.049, 0.062, 0.047, skin)
  }
}
// Keepers carry a hooded spare. The captain and relief worker hold
// the dispatch board clear of the two writing desks.
function attendant(b, skin, c, lamp) {
  for (const s of [-1, 1]) {
    const elbow = [s * 0.265, 1.05, 0.12],
      hand = [s * (lamp ? 0.117 : 0.19), 1.19, 0.34]
    b.line([s * 0.18, 1.35, 0], elbow, 0.088, c, 0.86)
    b.oval(...elbow, 0.079, 0.079, 0.079, c)
    b.line(elbow, hand, 0.071, c, 0.73)
    b.oval(...hand, 0.056, 0.049, 0.053, skin)
  }
  if (lamp) {
    b.tube(0, 1.19, 0.36, 0.116, 0.246, 0xffb445, 0.8, 12)
    b.tube(0, 1.04, 0.36, 0.15, 0.067, brass)
    b.tube(0, 1.34, 0.36, 0.151, 0.084, brass, 0.37)
    for (const s of [-1, 1]) b.line([s * 0.093, 1.04, 0.41], [s * 0.093, 1.33, 0.41], 0.014, boot)
  } else {
    b.box(0, 1.18, 0.31, 0.39, 0.287, 0.067, boot, [-0.18, 0, 0])
    b.box(0, 1.19, 0.269, 0.36, 0.24, 0.019, linen, [-0.18, 0, 0])
  }
}
function desk(b) {
  b.box(0, 0.986, 0.465, 0.852, 0.075, 0.49, 0x754028)
  for (const x of [-0.339, 0.339])
    for (const z of [0.283, 0.659]) {
      b.box(x, 0.49, z, 0.056, 0.98, 0.061, boot)
      b.tube(x, 0.099, z, 0.054, 0.072, brass)
    }
  b.box(0, 0.24, 0.465, 0.702, 0.061, 0.052, 0x673420)
  b.box(0, 1.03, 0.451, 0.518, 0.01, 0.329, linen)
  for (let j = 0; j < 6; j++)
    b.box(-0.03, 1.036, 0.35 + j * 0.035, 0.35 - (j % 3) * 0.045, 0.003, 0.006, boot)
  for (let x of [-0.25, 0.25]) b.line([x, 1.052, 0.273], [x, 1.052, 0.63], 0.029, 0xe3bd82)
  b.tube(0.338, 1.08, 0.55, 0.054, 0.102, ink, 0.68)
  b.tube(0.338, 1.134, 0.55, 0.045, 0.02, trim)
}
function joints(g, c, skin, scribe, side, deskIndex) {
  const material = (color) => new T.MeshStandardMaterial({ color, roughness: 0.84 })
  const m = material(c),
    s = material(skin)
  function segment(r, mat) {
    const o = new T.Mesh(new T.CylinderGeometry(0.8 * r, r, 1, 10), mat)
    g.add(o)
    const v = new T.Vector3(),
      y = new T.Vector3(0, 1, 0)
    return (p, q) => {
      o.position.copy(p).lerp(q, 0.5)
      v.subVectors(q, p)
      o.scale.y = v.length()
      o.quaternion.setFromUnitVectors(y, v.normalize())
    }
  }
  function ball(r, mat) {
    const o = new T.Mesh(new T.SphereGeometry(r, 10, 8), mat)
    g.add(o)
    return o.position
  }
  const arms = [-1, 1].map((sign) => {
    const a = segment(0.089, m),
      b = segment(0.073, m),
      joint = ball(0.073, m),
      hand = ball(0.056, s)
    const p = new T.Vector3(sign * 0.206, 1.351, scribe ? 0.123 : 0)
    const away = new T.Vector3(),
      axis = new T.Vector3()
    return (x, y, z) => {
      hand.set(x, y, z)
      axis.subVectors(hand, p).normalize()
      away.set(sign * 0.65, -1, -0.28)
      away.addScaledVector(axis, -axis.dot(away)).normalize()
      joint
        .copy(p)
        .lerp(hand, 0.52)
        .addScaledVector(away, Math.sqrt(Math.max(0.003, 0.358 ** 2 - p.distanceToSquared(hand) / 4)))
      a(p, joint)
      b(joint, hand)
    }
  })
  let pen = scribe ? segment(0.012, material(ink)) : null
  const p = new T.Vector3(),
    q = new T.Vector3()
  return (angle, f) => {
    if (scribe) {
      const writing = f.writing && (deskIndex === null || f.desk === deskIndex)
      const stroke = writing ? 0.064 * Math.sin(6 * f.time) : 0
      const x = 0.056 + stroke,
        z = 0.437 + (writing ? 0.021 * Math.sin(f.time * 12) : 0)
      arms[0](-0.186, 1.075, 0.387)
      arms[1](x, 1.124, z)
      pen(p.set(x - 0.052, 1.034, z + 0.049), q.set(x + 0.117, 1.326, z - 0.108))
    } else {
      // The crank lies on +z in station coordinates, behind the operator.
      arms[side > 0 ? 1 : 0](side * 0.254 + 0.254 * Math.sin(angle), 1.16 + 0.254 * Math.cos(angle), 0.425)
      arms[side > 0 ? 0 : 1](-side * 0.288, 0.958, 0.117)
    }
  }
}
export function staff(root, mode) {
  const people = new T.Group()
  people.position.y = 0.65
  root.add(people)
  const batch = new Batch(),
    actions = []
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x160f0c,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  })
  function worker(i, role, x, z, rotation, side = 1) {
    const skin = [0xad613d, 0xc58254, 0x97512d, 0xe4a372][i % 4]
    const color = [amber, indigo, teal, cinnabar, 0x9b5431, 0x714e81][role]
    const scale = role === 2 ? 1 : [0.958, 0.996, 0.966, 0.936][(i + 2) % 4]
    batch.at(x, 0, z, rotation, scale, () => {
      coat(batch, color, skin, i, role === 1 ? 0.123 : 0)
      if (role === 1) desk(batch)
      if (role >= 4) attendant(batch, skin, color, role === 4)
      if (role === 0 || role === 3) observer(batch, color, skin)
    })
    let shadow = new T.Mesh(new T.CircleGeometry(0.33, 24), shadowMat)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(x, 0.012, z)
    shadow.scale.x = 1.25
    people.add(shadow)
    if (role === 1 || role === 2) {
      const pivot = new T.Group()
      pivot.position.set(x, 0, z)
      pivot.rotation.y = rotation
      pivot.scale.setScalar(scale)
      people.add(pivot)
      const move = joints(pivot, color, skin, role === 1, side, mode === 2 ? Number(x > 0) : null)
      actions.push((f) =>
        move(
          mode === 1
            ? (-f.values[side < 0 ? 0 : 1] * Math.PI) / 4
            : mode === 0
              ? (-f.values[1] * 1.17) / 0.32
              : side < 0
                ? f.shown
                  ? 0.79
                  : -0.79
                : f.drumAngle,
          f,
        ),
      )
    }
  }
  if (mode === 1)
    for (const side of [-1, 1]) {
      let k = side < 0 ? 0 : 5
      worker(k, 0, side * 3.86, -1.34, Math.PI, side)
      worker(k + 1, 1, side * 3.38, 1.03, -side * 0.27, side)
      worker(k + 2, 2, side * 1.684, 1.57, Math.PI, side)
      worker(k + 3, 3, side * 2.52, -0.432, 0, side)
    }
  else if (mode === 2) {
    worker(0, 0, -5.58, -1.34, Math.PI)
    worker(1, 0, -4.75, -1.34, Math.PI)
    worker(2, 1, -3.18, 0.97, 0.15)
    worker(3, 1, 3.18, 0.97, -0.15)
    worker(4, 2, 0.254, 1.55, Math.PI)
    worker(5, 2, -1.584, 1.55, Math.PI, -1)
    worker(6, 3, 4.59, 0.83, 0)
    worker(7, 3, 5.51, 0.83, 0)
    worker(8, 4, -4.76, 0.94, 1.07)
    worker(9, 4, 4.34, -1.42, 0.32)
    worker(10, 5, -2.16, -1.39, 1.48)
    worker(11, 5, 2.24, -1.39, -1.48)
  } else {
    worker(0, 0, -3.49, -1.25, Math.PI)
    worker(1, 1, -3.35, 0.96, 0.29)
    worker(2, 2, 0.254, 1.55, Math.PI)
    worker(3, 3, 3.46, 0.53, 0)
  }
  people.add(batch.mesh(cloth))
  return (frame) => actions.forEach((move) => move(frame))
}
