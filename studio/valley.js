import * as T from './vendor/three.module.min.js'
import { TAU, noise, random, clamp } from './land.js'
import { Batch, house, temple, city, bridge, boat, tower, stone, roof, tone } from './mesh.js'

const crown = new T.IcosahedronGeometry(1)
export function tree(b, kind, c) {
  const r = b.rand
  if (kind === 'palm') {
    b.line([0, -0.08, 0], [0.103, 1.14, 0], 0.065, 0x6a4628, 0.55, 6)
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        f = (i % 3) * 0.08,
        tip = [0.1 + 0.63 * Math.sin(a), 0.92 + f, 0.63 * Math.cos(a)]
      const mid = [0.1 + 0.29 * Math.sin(a), 1.32 + f, 0.29 * Math.cos(a)]
      for (const s of [-1, 1]) {
        const side = [mid[0] + s * 0.105 * Math.cos(a), mid[1] - 0.08, mid[2] - s * 0.105 * Math.sin(a)]
        b.tri([0.1, 1.12, 0], side, mid, tone(c, 0.87))
        b.tri(mid, side, tip, tone(c, 0.72 + r() * 0.42))
      }
    }
  } else if (kind === 'pine') {
    b.tube(0, 0.32, 0, 0.041, 0.86, 0x42321d, 0.41, 5)
    for (let i = 0; i < 5; i++) {
      const y = 0.16 + 0.15 * i,
        rad = 0.247 - i * 0.038
      for (let j = 0; j < 9; j++) {
        const a = (j * TAU) / 9 + i,
          bx = rad * (0.84 + 0.27 * r())
        b.tri(
          [Math.sin(a) * bx, y - r() * 0.104, Math.cos(a) * bx],
          [Math.sin(a + 0.86) * rad, y - r() * 0.085, Math.cos(a + 0.86) * rad],
          [0, y + 0.48 - 0.05 * i, 0],
          tone(c, 0.59 + i * 0.119 + 0.29 * r()),
        )
      }
    }
  } else if (kind === 'oak') {
    b.tube(0, 0.27, 0, 0.074, 0.83, 0x543a24, 0.44, 6)
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 6,
        l = i === 6 ? 0 : 0.19,
        y = i === 6 ? 0.84 : 0.56 + 0.19 * r()
      const p = [Math.cos(a) * l, y, Math.sin(a) * l]
      if (i % 2 === 1) b.line([0, 0.23, 0], p, 0.044, 0x5c4331, 0.5, 5)
      b.put(crown, ...p, 0.264, 0.275, 0.25, tone(c, 0.73 + r() * 0.28 + y * 0.1), a)
    }
  } else b.rock(0, 0.22, 0, 0.74, 0.58, 0.52, c, [r() * 0.44, r() * 5, r() * 0.45])
}
export function cluster(b, kind, c, dy) {
  const r = b.rand
  if (kind === 'village') {
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        x = Math.cos(a) * Math.sqrt(i) * 1.24,
        z = Math.sin(a) * Math.sqrt(i) * 1.1
      b.at(x, dy(x, z), z, (a % 1) - 0.5, 0.72 + r() * 0.53, () => {
        if (i === 0) tower(b, 2.4, roof)
        else house(b, r() < 0.25 ? 0x79502c : c)
      })
    }
  } else
    for (let i = 0; i < 46; i++) {
      const a = TAU * r(),
        l = 4.8 * Math.sqrt(r()),
        x = l * Math.cos(a),
        z = l * Math.sin(a)
      const y = dy(x, z)
      if (isFinite(y))
        b.at(x, y, z, a, 0.84 + r() * 1.64, () => tree(b, i % 4 ? 'pine' : 'oak', tone(c, 0.7 + r() * 0.6)))
    }
}
export function buildModel(b, e, dy) {
  const c = parseInt(e.color?.slice(1), 16) || undefined
  switch (e.model) {
    case 'citadel':
      city(b, c)
      break
    case 'temple':
      temple(b, c)
      break
    case 'house':
      house(b, c)
      break
    case 'tower':
      tower(b, 3.8, c)
      break
    case 'bridge':
      bridge(b, c)
      break
    case 'boat':
      boat(b, c)
      break
    case 'grove':
    case 'village':
      cluster(b, e.model, c, dy)
      break
    case 'pine':
    case 'oak':
    case 'rock':
      tree(b, e.model, c)
      break
    case 'ruins':
      for (let i = 0; i < 9; i++) {
        const x = (i % 3) * 1.6 - 1.6,
          z = ((i / 3) | 0) * 1.5 - 1.5,
          h = 0.38 + b.rand() * 3
        b.tube(x, dy(x, z) + h * 0.5, z, 0.24, h, stone)
        b.box(x, dy(x, z), z, 0.7, 0.5, 0.7, stone)
        for (let j = 0; j < 4; j++)
          b.rock(
            x + b.rand(),
            dy(x, z),
            z + b.rand(),
            0.27,
            0.23,
            0.43,
            tone(stone, b.rand() * 0.35 + 0.6),
            b.rand() * 5,
          )
      }
      break
    case 'camp':
      for (let i = 0; i < 6; i++) {
        const x = 2 * Math.sin(i * 1.2),
          z = 2 * Math.cos(i * 1.2)
        b.tube(x, 0.69 + dy(x, z), z, 0.92, 1.94, c, 0.034, 8)
        b.box(x, dy(x, z) + 0.42, z + 0.639, 0.3, 0.76, 0.063, 0x473b2d)
      }
      b.oval(0, 0.3, 0, 0.3, 0.56, 0.26, 0x1ff7201)
      break
  }
}
export function setDressing(light, height) {
  // The paint layer is projected in XZ. Blue below water stores depth for the wave shader.
  const canvas = document.createElement('canvas'),
    s = 2048
  canvas.width = canvas.height = s
  const g = canvas.getContext('2d', { willReadFrequently: true })
  const tex = new T.CanvasTexture(canvas)
  tex.flipY = false
  light.U.atlas.value = tex
  const forest = new T.Group()
  const trees = ['pine', 'pine', 'oak', 'oak', 'rock'].map((kind, i) => {
    const b = new Batch(901 + i)
    tree(b, kind, 0xffffff)
    const m = b.mesh(light.model)
    const inst = new T.InstancedMesh(m.geometry, light.model, 12000)
    inst.count = 0
    forest.add(inst)
    return inst
  })
  const matrix = new T.Matrix4(),
    v = new T.Vector3(),
    color = new T.Color()
  // Only sculpting and switching regions change the depth data.
  let depth
  function draw(data, reshape) {
    const r = random(5746)
    for (const t of trees) t.count = 0
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, s, s)
    g.setTransform(s / 160, 0, 0, s / 160, s / 2, s / 2)
    function dot(x, z, rad, fill) {
      g.fillStyle = fill
      g.beginPath()
      g.ellipse(x, z, rad, rad, 0.1, 0, TAU)
      g.fill()
    }
    const blocked = new Uint8Array(800 * 800)
    function mask(x, z, radius, flag) {
      const size = Math.ceil(radius * 5)
      for (let j = -size; j <= size; j++)
        for (let i = -size; i <= size; i++) {
          if (i * i + j * j <= size * size)
            blocked[(Math.floor(z * 5) + 400 + j) * 800 + Math.floor(x * 5) + 400 + i] = flag
        }
    }
    for (const o of data.items) {
      const radius = ['Animals', 'People'].includes(o.category)
        ? 1.77
        : ({ citadel: 7.7, village: 5.1, house: 1, temple: 2.6, tower: 1, ruins: 2, camp: 2.6, grove: 4 }[
            o.model
          ] ?? 0.59)
      mask(o.x, o.z, radius * o.scale, 1)
      if (o.model === 'bridge') {
        for (let k = -10; k <= 10; k++)
          mask(o.x + Math.cos(o.angle) * k * o.scale, o.z - Math.sin(o.angle) * k * o.scale, 1 * o.scale, 1)
      }
    }
    // Terraced cropland.
    if (!data.biome || data.biome === 'valley')
      for (const [x, z, rot] of [
        [21, 2, -0.28],
        [-22, 10, 0.26],
        [20, -17, 0.42],
        [-12, 0, 0.33],
      ]) {
        for (let j = -2; j <= 2; j++)
          for (let i = -2; i <= 2; i++) {
            if (r() < 0.25) continue
            const u = x + i * 2.23 * Math.cos(rot) - j * 1.5 * Math.sin(rot),
              w = z + i * 2.23 * Math.sin(rot) + j * 1.5 * Math.cos(rot)
            if (height(u, w) < 0.8) continue
            g.save()
            g.translate(u, w)
            g.rotate(rot)
            g.globalAlpha = 0.6
            g.fillStyle = ['#b68834', '#dcc15a', '#989e31', '#898038', '#d8b456'][Math.floor(r() * 5)]
            g.fillRect(-1, -0.68, 2.12, 1.36)
            g.fillStyle = '#775b2e88'
            for (let j = 0; j < 7; j++) g.fillRect(-0.99 + j * 0.31, -0.68, 0.04, 1.36)
            g.restore()
            mask(u, w, 1.2, 1)
          }
      }
    for (const o of data.items.filter((o) => o.points)) {
      const path = new T.CatmullRomCurve3(
        o.points.map(([x, z]) => new T.Vector3(x, 0, z)),
        false,
        'centripetal',
      )
      g.beginPath()
      for (const p of path.getPoints(Math.min(1200, Math.ceil(path.getLength() * 6)))) {
        g.lineTo(p.x, p.z)
        mask(p.x, p.z, 0.47 * o.scale, 1)
      }
      g.strokeStyle = '#664729'
      g.lineJoin = g.lineCap = 'round'
      g.lineWidth = 0.56 * o.scale
      g.stroke()
      g.lineWidth = 0.455 * o.scale
      g.strokeStyle = o.color
      g.stroke()
    }
    const count = { dunes: 4200, glacier: 12000, steppe: 1700, mesa: 7100, flat: 0 }[data.biome] ?? 41000
    for (let i = 0; i < count; i++) {
      const x = r() * 130 - 65,
        z = r() * 130 - 65,
        y = height(x, z)
      if (y < 0.016 || y > 13) continue
      const key = (Math.floor(z * 5) + 400) * 800 + Math.floor(x * 5) + 400
      const bank = y < 0.55
      if (blocked[key]) continue
      const patch = noise(x * 0.143 + 57, z * 0.163) + noise(x * 0.42, z * 0.42) * 0.34
      const cliff = Math.abs(height(x + 0.27, z) - y) + Math.abs(height(x, z + 0.27) - y) > 0.29
      const rock = bank || cliff || r() < 0.022
      if (!rock && data.biome === 'dunes') continue
      if (!rock && patch < 0.02 - r() * 0.32) continue
      if (rock && r() < (bank ? 0.27 : cliff ? 0.85 : 0.86)) continue
      const size = rock
        ? bank
          ? 0.09 + r() * 0.54
          : 0.12 + r() * 0.83
        : (0.5 + r() ** 1.35 * 1.61) * (y > 8 ? 0.57 : 1)
      const oak = !rock && y < 6 && r() < 0.31 + noise(x * 0.235 + 5, z * 0.244) * 0.32
      const inst = trees[rock ? 4 : (oak ? 2 : 0) + (r() < 0.5 ? 1 : 0)]
      if (inst.count >= inst.instanceMatrix.count) continue
      const w = size * (0.81 + 0.38 * r())
      matrix
        .makeRotationY(r() * TAU)
        .scale(v.set(w, size, w))
        .setPosition(x, y - (rock ? 0.15 : 0.102) * size, z)
      const autumn = noise(x * 0.22 - 70, z * 0.22) + r() * 0.69 > 0.91
      const c = rock
        ? r() < 0.5
          ? 0x978264
          : 0x736757
        : oak
          ? autumn
            ? 0xd28219
            : r() < 0.5
              ? 0x88a037
              : 0x587221
          : r() < 0.5
            ? 0x22472d
            : 0x365820
      color.setHex(c, T.LinearSRGBColorSpace).multiplyScalar(0.69 + r() * 0.55)
      inst.setColorAt(inst.count, color)
      inst.setMatrixAt(inst.count++, matrix)
      if (!rock) {
        dot(x, z, 0.44 * size, '#1829085c')
        dot(x, z, 0.25 * size, '#0e201177')
      } else dot(x, z, 0.69 * size, '#473a29a8')
    }
    for (const inst of trees) {
      inst.instanceMatrix.needsUpdate = true
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true
      inst.computeBoundingSphere()
    }
    const pixels = g.getImageData(0, 0, s, s)
    if (reshape || !depth) {
      depth = new Uint8Array(s * s)
      for (let j = 0; j < s; j++)
        for (let i = 0; i < s; i++) {
          const y = height(((i + 0.5) * 160) / s - 80, ((j + 0.5) * 160) / s - 80)
          if (y < 0) depth[j * s + i] = 1 + clamp(1 + y * 0.45) * 254
        }
    }
    for (let i = 0; i < s * s; i++)
      if (depth[i]) {
        pixels.data[i * 4 + 2] = depth[i]
        pixels.data[i * 4 + 3] = 255
      }
    g.putImageData(pixels, 0, 0)
    tex.needsUpdate = true
  }
  return { forest, draw }
}
