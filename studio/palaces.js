import * as T from './vendor/three.module.min.js'
import { Batch, temple, tower, wallRing, dome, white, stone, gold, ink, tone } from './mesh.js'
import { TAU } from './land.js'
import { resident } from './realms.js'
import { audienceHall } from './provinces.js'
import { figure } from './figures.js'

function drum(b, y, h, r, c, n = 18) {
  b.tube(0, y + h / 2, 0, r, h, white, 0.98, n)
  b.tube(0, y + 0.04, 0, r * 1.05, 0.14, stone, 1, n)
  b.tube(0, y + h, 0, r * 1.06, 0.17, c, 1, n)
  b.tube(0, y + h + 0.09, 0, r * 1.05, 0.07, gold, 1, n)
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n
    b.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, 1, () => {
      b.box(0, y + h * 0.52, 0, r * 0.17, h * 0.65, 0.084, ink)
      b.box(0, y + h * 0.53, 0.043, r * 0.089, h * 0.51, 0.033, 0x1db9725)
      b.tube(r * 0.17, y + h * 0.5, -0.05, 0.064, h, gold, 0.85, 6)
    })
  }
}
function pagoda(b, c) {
  for (let i = 0; i < 5; i++) {
    const v = 1.6 + i * 1.48,
      r = 3.12 - 0.43 * i
    b.box(0, v + 0.5, 0, r * 1.32, 1, r * 1.32, 0xad281a)
    for (let j = -2; j <= 2; j++)
      for (const s of [-1, 1]) {
        b.box(j * r * 0.25, v + 0.47, s * r * 0.667, r * 0.164, 0.66, 0.1, 0x1d7a336)
        b.box(s * r * 0.667, v + 0.47, j * r * 0.25, 0.1, 0.66, r * 0.164, ink)
      }
    for (let j = 0; j < 4; j++)
      b.at(0, v + 1, 0, (j * Math.PI) / 2, 1, () => {
        for (let q = 0; q < 12; q++) {
          const edge = (k) => [r * k, 0.42 * k ** 6, r]
          const u = -1 + (2 * q) / 12,
            l = -1 + (2 * (q + 1)) / 12
          b.tri(edge(u), edge(l), [0, 1.08, 0], q % 2 ? c : tone(c, 0.85))
          b.line(edge(u), edge(l), 0.049, gold)
        }
      })
  }
  b.tube(0, 9.82, 0, 0.25, 1.8, gold, 0)
}

// In Ibara, gutters on the six outer drums feed a larger seventh vessel.
function rainCourt(b, c) {
  const copper = 0xd77a3b,
    dark = 0x5b2b1f
  const hall = () => {
    for (let j = 0; j < 12; j++) {
      const a = (TAU * j) / 12
      b.tube(Math.sin(a) * 1.44, 0.95, Math.cos(a) * 1.44, 0.115, 2.4, dark, 0.72, 7)
    }
    b.tube(0, 0.42, 0, 1.56, 0.66, c, 0.82, 12)
    b.tube(0, 0.78, 0, 1.53, 0.1, gold, 1, 12)
    drum(b, 1.8, 1.37, 1.78, c, 14)
    for (let j = 0; j < 2; j++) {
      const y = 3.12 + j * 0.99,
        r = 2.27 - j * 0.61
      b.tube(0, y + 0.61, 0, r, 1.28, j ? copper : c, 0.26, 16)
      b.tube(0, y, 0, r + 0.04, 0.13, gold, 1, 16)
      for (let q = 0; q < 16; q++) {
        const a = (q * TAU) / 16
        b.line(
          [r * Math.sin(a), y + 0.066, r * Math.cos(a)],
          [0.24 * r * Math.sin(a), y + 1.26, 0.24 * r * Math.cos(a)],
          0.047,
          j ? gold : copper,
        )
      }
    }
    b.tube(0, 5.55, 0, 0.39, 0.66, gold, 0.04)
    b.oval(0, 5.94, 0, 0.155, 0.155, 0.155, copper)
  }
  for (let j = 0; j < 6; j++) {
    const a = (TAU * (j + 0.5)) / 6
    b.at(4.85 * Math.sin(a), 0.83, 4.85 * Math.cos(a), a, j < 1 || j === 5 ? 0.58 : 0.76, hall)
  }
  b.at(0, 0.84, 0, 0, 1.56, hall)
  for (const s of [-1, 1])
    b.curve(
      [
        [s * 2.7, 5, 0.9],
        [s * 3, 2.35, 1.61],
        [s * 1.72, 0.98, 2.46],
      ],
      0.135,
      copper,
    )
}
function dawnCourt(b, c) {
  const pale = 0xc4e4ee
  function spire() {
    drum(b, 0, 4.5, 1.45, c, 8)
    b.tube(0, 4.65, 0, 1.99, 0.27, pale, 0.87, 8)
    b.tube(0, 5.86, 0, 1.75, 2.25, c, 0.37, 8)
    b.tube(0, 7.03, 0, 0.75, 0.19, pale, 1, 8)
    b.tube(0, 8.15, 0, 0.57, 2.22, 0x85e6ed, 0.55, 6)
    b.tube(0, 9.87, 0, 0.32, 1.3, 0xe2ffff, 0, 6)
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      b.line(
        [1.74 * Math.sin(a), 4.8, 1.74 * Math.cos(a)],
        [0.66 * Math.sin(a), 7, 0.66 * Math.cos(a)],
        0.045,
        gold,
      )
    }
  }
  b.at(0, 0.85, -0.9, 0, 1.03, spire)
  for (const s of [-1, 1]) {
    b.at(s * 3.17, 0.87, -1.34, 0, 0.84, spire)
    b.at(s * 2.45, 0.87, 2.47, 0, 0.53, spire)
    b.at(s * 4.62, 0.87, 1.85, 0, 0.44, spire)
    b.curve(
      [
        [s * 2, 1, 3],
        [s * 1.68, 4, 3],
        [0, 5.21, 3],
      ],
      0.32,
      pale,
    )
  }
  b.oval(0, 3.9, 3.08, 0.67, 0.67, 0.13, gold)
  b.oval(0, 3.9, 3.22, 0.47, 0.47, 0.1, 0x369f9b)
}

export function palace(r, material) {
  const b = new Batch(127 + r.index),
    c = parseInt(r.cloth.slice(1), 16)
  const color = r.id === 'glaciera' ? 0x497491 : c
  b.tube(0, -0.8, 0, 6.53, 2.4, stone, 0.95, 24)
  b.tube(0, 0.41, 0, 6.34, 0.32, white, 1, 24)
  b.tube(0, 0.64, 0, 5.74, 0.35, stone, 1, 22)
  b.tube(0, 0.81, 0, 5.73, 0.085, gold, 1, 22)
  b.tube(0, 0.874, 0, 5.48, 0.058, r.id === 'silva' ? 0x9b5631 : 0xd9b478, 1, 22)
  if (r.id === 'tera') {
    for (let i = 0; i < 4; i++)
      b.box(0, 0.12 + i * 0.25, 0, 12.41 - i * 0.39, 0.29, 10.94 - i * 0.29, i % 2 ? stone : white)
    b.at(0, 1.04, -0.65, 0, 1.02, () => audienceHall(b, true))
    for (let i = 0; i < 9; i++) b.box(0, 1 - i * 0.151, 4.12 + i * 0.3, 3.54, 0.21, 0.33, white)
    for (const s of [-1, 1]) {
      b.box(s * 4.74, 1.06, 0.28, 0.49, 0.11, 7.36, 0x0b7893)
      for (let j = 0; j < 4; j++) b.oval(s * 4.74, 1.16, j * 1.61 - 2.21, 0.206, 0.17, 0.24, gold)
    }
    return b.mesh(material)
  }
  wallRing(b, 5.94, 0.76, 18, color, false)
  if (r.index < 9)
    for (let s of [-1, 1]) {
      b.at(s * 3.65, 0.82, 1.45, 0, 0.77, () => tower(b, 4.1, color, false))
      b.at(s * 3.65, 0.82, -2.61, 0, 0.93, () => tower(b, 5.75, color, false))
      b.at(s * 2.08, 0.82, 3.8, 0, 0.56, () => temple(b, color))
      for (let j = 0; j < 4; j++) b.box(s * 1.48, 1.2 + j * 0.25, 4.39 - 0.35 * j, 0.21, 0.6, 0.4, gold)
    }
  for (let i = 0; i < 13; i++) b.box(0, 0.96 - i * 0.148, 3.21 + i * 0.301, 2.34, 0.23, 0.34, white)
  if (r.id === 'silva') rainCourt(b, c)
  else if (r.id === 'karsen') dawnCourt(b, c)
  else if (r.id === 'suyin') pagoda(b, color)
  else if (r.id === 'aurelia' || r.id === 'oraya') {
    for (let j = 0; j < 5; j++) {
      const w = 6.9 - j * 0.86,
        y = 1 + j * 0.82
      b.box(0, y, 0, w, 0.86, w, stone)
      b.box(0, y + 0.4, 0, w + 0.26, 0.12, w + 0.26, j % 2 ? color : gold)
      for (let k = -2; k <= 2; k++) b.box(k * w * 0.17, y, w * 0.5, 0.24, 0.53, 0.06, ink)
    }
    b.at(0, 4.86, 0, 0, 0.86, () => temple(b, color))
    if (r.id === 'oraya')
      for (let j = 0; j < 11; j++)
        b.at(0, 0, 0, (j * TAU) / 11, 1, () => b.oval(0, 8.52, 0.62, 0.48, 1.63, 0.37, color, [0.46, 0, 0]))
    else b.oval(0, 9.44, 0, 1.08, 1.08, 0.18, gold, 0, 24)
  } else if (r.id === 'glaciera' || r.id === 'nareth') {
    drum(b, 0.88, 4.13, 2.5, color)
    for (let i = 0; i < 5; i++) {
      const a = (TAU * i) / 5
      b.at(2.22 * Math.sin(a), 3.7, 2.22 * Math.cos(a), a, 0.87, () => tower(b, 2.1, color, false))
    }
    drum(b, 4.96, 2.5, 1.5, color, 12)
    b.tube(0, 8.89, 0, 1.78, 3, color, 0.02, 12)
    if (r.id === 'nareth')
      for (const s of [-1, 1]) {
        b.curve(
          [
            [s * 1.41, 4, 0],
            [s * 3.06, 5, 0],
            [s * 4.05, 9, 0],
          ],
          0.28,
          white,
        )
        for (let j = 0; j < 3; j++)
          b.line(
            [s * (3.28 + j * 0.2), 6 + j * 0.68, 0],
            [s * (4.68 + j * 0.33), 7.4 + j * 0.79, 0],
            0.22,
            white,
            0.05,
          )
      }
  } else {
    drum(b, 0.84, 2.41, 3.19, color, 20)
    drum(b, 3.29, 1.49, 2.43, color)
    if (r.id === 'torun') {
      b.tube(0, 6.42, 0, 3.32, 3.32, c, 0.12, 18)
      for (const s of [-1, 1])
        b.curve(
          [
            [s * 0.76, 1.6, 2.9],
            [s * 3.43, 4, 2.13],
            [s * 3.21, 6.5, 1.85],
            [s * 2.24, 8.3, 1.38],
          ],
          0.51,
          white,
          0.85,
        )
    } else if (r.id === 'sahul') {
      for (let i = 0; i < 11; i++)
        b.at(0, 4.69, 0, (i * TAU) / 11, 1, () => {
          b.oval(0, 1.22, 1.46, 1.06, 2.17, 0.77, i % 2 ? 0xffd5ba : white, [-0.62, 0, 0])
        })
      b.oval(0, 7.88, 0, 0.78, 0.78, 0.78, white)
    } else {
      dome(b, 0, 4.79, 0, 2.17, color)
      for (let i = 0; i < 9; i++)
        b.at(0, 0, 0, (i * TAU) / 9, 1, () => b.tube(0, 5, 2.51, 0.59, 4.1, 0x63dfd3, 0, 5, [-0.3, 0, 0]))
    }
  }
  const mesh = b.mesh(material)
  return mesh
}
export function king(r, material) {
  const b = new Batch()
  figure(b, resident(r))
  return b.mesh(material)
}
// Each house flies a woven standard with its own motif, border and two tails.
export function standard(r) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 160
  const g = canvas.getContext('2d')
  g.fillStyle = r.cloth
  g.fillRect(0, 0, 256, 160)
  g.strokeStyle = '#ffdf86'
  g.lineWidth = 7
  g.strokeRect(4, 4, 248, 152)
  g.fillStyle = '#ffebae'
  for (const side of [20, 134]) g.fillRect(0, side, 256, 6)
  g.save()
  g.translate(114, 80)
  g.lineWidth = 7
  g.strokeStyle = '#ffebae'
  g.lineCap = 'round'
  if (r.id === 'silva') {
    for (let j = 0; j < 2; j++) {
      g.beginPath()
      for (let q = 0; q <= 80; q++) {
        const t = q * 0.119,
          d = 3 + q * 0.49
        g.lineTo((j === 0 ? -1 : 1) * (39 - d * Math.cos(t)), d * Math.sin(t))
      }
      g.stroke()
    }
  } else if (r.id === 'sahul') {
    for (let j = -1; j <= 1; j++) {
      const x = j * 44
      g.beginPath()
      g.moveTo(x - 17, 24)
      g.lineTo(x - 17, -49 + Math.abs(j) * 22)
      g.quadraticCurveTo(x + 19, -21, x + 20, 24)
      g.closePath()
      g.fill()
    }
    g.beginPath()
    g.moveTo(-72, 38)
    g.quadraticCurveTo(0, 59, 72, 38)
    g.stroke()
  } else if (r.id === 'karsen') {
    g.rotate(Math.PI / 6)
    for (let i = 0; i < 6; i++) {
      g.rotate(TAU / 6)
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(0, 52)
      g.moveTo(-14, 28)
      g.lineTo(0, 40)
      g.lineTo(14, 28)
      g.stroke()
    }
  } else {
    const n = [12, 6, 8, 4, 7, 5, 9, 3, 10][r.index]
    g.beginPath()
    for (let j = 0; j < n * 2; j++) {
      const len = j % 2 ? 24 : 49
      g.lineTo(Math.sin((j * Math.PI) / n) * len, Math.cos((j * Math.PI) / n) * len)
    }
    g.closePath()
    g.fill()
    g.fillStyle = r.cloth
    g.beginPath()
    g.arc(0, 0, 13, 0, TAU)
    g.fill()
  }

  g.restore()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const cloth = new T.Mesh(
    new T.PlaneGeometry(5.5, 3.35, 20, 8),
    new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
  )
  const attr = cloth.geometry.attributes.position
  const orig = attr.array.slice()
  cloth.frustumCulled = false
  cloth.userData.wave = (time) => {
    for (let i = 0; i < attr.count; i++) {
      const x = orig[3 * i] + 2.75,
        y = orig[3 * i + 1],
        w = Math.sin(x * 1.52 - time * 2.23 + r.index)
      attr.setXYZ(i, x - 0.35 * Math.max(0, x - 3.1) * (1 - Math.abs(y) / 1.7), y + w * 0.095 * x, 0.43 * w)
    }
    attr.needsUpdate = true
  }
  return cloth
}
