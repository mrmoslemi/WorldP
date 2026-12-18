import * as T from './vendor/three.module.min.js'
import { TAU, random } from './land.js'

// A shared dynamic mesh. Each bird banks through a broad ellipse while
// articulated wing tips lag the shoulders on its intermittent downstrokes.
export function flock(material, height) {
  const rand = random(871)
  const birds = Array.from({ length: 11 }, (_, i) => ({
    x: (i < 6 ? -21 : 24) + rand() * 3 - 1.5,
    z: (i < 6 ? -6 : -23) + rand() * 3,
    r: 7 + rand() * 2,
    phase: rand() * 0.83 + i * 0.27,
    speed: i < 6 ? 0.29 : -0.27,
    offset: rand() * 1.25,
    wing: rand() * TAU,
  }))
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(birds.length * 9 * 8), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const colors = new T.BufferAttribute(new Float32Array(positions.array.length), 3)
  for (let i = 0; i < colors.count; i++) colors.setXYZ(i, 0.16, 0.126, 0.089)
  geo.setAttribute('position', positions)
  geo.setAttribute('color', colors)
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  function animate(seconds) {
    if (!mesh.visible) return
    let k = 0
    for (const bird of birds) {
      const theta = bird.speed * seconds + bird.phase,
        dx = Math.sin(theta),
        dz = Math.cos(theta)
      const x = bird.x + dx * bird.r,
        z = bird.z + dz * bird.r * 0.66
      const yaw = Math.atan2(dz, -dx * 0.66) + (bird.speed < 0 ? Math.PI : 0)
      const roll = 0.22 * Math.sign(bird.speed) + 0.11 * Math.sin(theta * 2)
      const y = Math.max(height(x, z) + 3, 9.3 + Math.sin(theta) + bird.offset)
      const beat = seconds * 13 + bird.wing,
        stroke = 0.22 + 0.76 * Math.max(0, Math.sin(0.28 * beat))
      const shoulder = 0.18 + stroke * Math.sin(beat) * 0.71,
        wrist = shoulder * 0.7 - 0.21 + Math.sin(beat - 0.97) * stroke * 0.61
      const ca = Math.cos(yaw),
        sa = Math.sin(yaw),
        cb = Math.cos(roll),
        sb = Math.sin(roll)
      function point(u, v, w) {
        const lateral = u * cb - v * sb
        return [x + lateral * ca + w * sa, y + u * sb + v * cb, z + w * ca - lateral * sa]
      }
      function tri(a, b, c) {
        for (const p of [a, b, c]) positions.setXYZ(k++, ...p)
      }
      const head = point(0, 0.036, 0.34),
        left = point(-0.086, 0, 0),
        right = point(0.086, 0, 0),
        tail = point(0, 0, -0.335)
      tri(left, head, right)
      tri(left, right, tail)
      for (const s of [-1, 1]) {
        const hinge = s === 1 ? right : left
        const u = (0.34 * Math.cos(shoulder) + 0.04) * s,
          v = 0.34 * Math.sin(shoulder)
        const mid = point(u, v, 0.111),
          back = point(u, v, -0.093),
          tip = point(u + s * 0.37 * Math.cos(wrist), v + 0.37 * Math.sin(wrist), -0.103)
        tri(hinge, mid, back)
        tri(hinge, back, tail)
        tri(mid, tip, back)
      }
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  }
  return { mesh, animate }
}
