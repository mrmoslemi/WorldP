import { boat, gold, house, ink, stone, tone, tower, white } from './mesh.js'
import { TAU } from './land.js'

const lapis = 0x103da8,
  tile = 0x06859b,
  rose = 0xbb5940,
  pool = 0x097684

// The two opposed heads support a single cedar beam. Each double capital
// sits on a fluted shaft with a bell-shaped foot.
function pillar(b, carved) {
  b.box(0, 0.12, 0, 0.81, 0.24, 0.81, stone)
  b.tube(0, 0.39, 0, 0.41, 0.33, white, 0.64, 12)
  b.tube(0, 2.4, 0, 0.246, 3.8, white, 0.86, 12)
  for (const y of [0.6, 4.14, 4.36]) b.tube(0, y, 0, 0.285, 0.11, gold, 1, 12)
  b.tube(0, 4.25, 0, 0.254, 0.12, lapis)
  if (carved) {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      b.tube(0.223 * Math.sin(a), 2.36, 0.223 * Math.cos(a), 0.032, 3.39, stone, 0.8, 5)
    }
    for (const s of [-1, 1]) {
      b.oval(0, 4.65, s * 0.28, 0.27, 0.29, 0.42, ink)
      b.oval(0, 4.77, s * 0.64, 0.23, 0.24, 0.21, ink)
      b.oval(0, 4.65, s * 0.79, 0.14, 0.099, 0.12, gold)
      for (const sign of [-1, 1]) {
        b.line([0.11 * sign, 4.9, s * 0.64], [0.33 * sign, 5.17, s * 0.74], 0.078, gold, 0.08)
        b.oval(0.102 * sign, 4.8, s * 0.82, 0.037, 0.035, 0.029, gold)
      }
    }
  } else b.box(0, 4.65, 0, 0.77, 0.56, 0.95, ink)
}

// A stepped royal audience hall. The western residences repeat the outline
// at courtyard scale without the twins' upper pavilion.
export function audienceHall(b, royal = false) {
  for (let n = 0; n < 3; n++)
    b.box(0, 0.24 + n * 0.39, 0, 9.3 - n * 0.32, 0.5, 6.65 - n * 0.38, n === 1 ? stone : white)
  b.box(0, 2.96, -0.56, 6.18, 3.65, 3.09, 0xd19c56)
  b.box(0, 3.06, 1.02, 2.09, 3.66, 0.12, lapis)
  b.box(0, 2.68, 1.1, 1.3, 2.98, 0.12, ink)
  for (const s of [-1, 1]) {
    b.box(s * 0.74, 2.93, 1.21, 0.094, 3.46, 0.15, gold)
    for (let i = 0; i < 3; i++) b.box(s * (1.55 + i * 0.54), 3.12, 1.015, 0.31, 1.69, 0.095, ink)
  }
  for (const z of [-2.27, 0, 2.27])
    for (const x of [-3.76, -1.92, -0.96, 0.96, 1.92, 3.76]) {
      if (!z && Math.abs(x) < 3) continue
      b.at(x, 1.18, z, 0, 1, () => pillar(b, royal && z > 0))
    }
  b.box(0, 6.14, 0, 9.38, 0.34, 6.21, ink)
  b.box(0, 6.54, 0, 9.22, 0.51, 6.12, lapis)
  b.box(0, 6.88, 0, 9.54, 0.18, 6.42, gold)
  b.box(0, 7.03, 0, 9.68, 0.16, 6.48, tile)
  for (const s of [-1, 1]) {
    for (let i = -9; i <= 9; i++) {
      b.box(i * 0.48, 6.51, s * 3.077, 0.155, 0.155, 0.08, gold, [0, 0, Math.PI / 4])
      b.box(i * 0.48, 6.06, s * 3.142, 0.18, 0.24, 0.22, white)
    }
    for (let i = -4; i <= 4; i++) b.box(s * 4.44, 7.25, i * 0.66, 0.4, 0.43, 0.38, lapis)
    for (let j = 0; j < 8; j++) {
      b.box(s * (3.74 - j * 0.353), 0.09 + j * 0.145, 3.81, 0.39, 0.23 + j * 0.29, 1.24, white)
      b.box(s * (3.74 - j * 0.353), 0.28 + j * 0.28, 4.44, 0.37, 0.34, 0.15, j % 2 ? stone : gold)
    }
  }
  b.box(0, 1.114, 3.72, 1.88, 0.33, 1.49, white)
  // Lapis inlay on the roofs is visible from the atlas camera.
  b.box(0, 7.127, 0, 8.29, 0.07, 5.67, lapis)
  if (royal) {
    for (const x of [-2.35, -0.9, 0.9, 2.35])
      for (const z of [-1.6, 0.93]) {
        b.box(x, 8.05, z, 0.37, 2, 0.37, white)
        b.box(x, 8.89, z, 0.56, 0.18, 0.56, gold)
      }
    b.box(0, 9.13, -0.31, 6.46, 0.38, 4, lapis)
    b.box(0, 9.42, -0.31, 6.68, 0.19, 4.21, gold)
    b.box(0, 9.55, -0.31, 6.21, 0.11, 3.8, lapis)
    for (const s of [-1, 1]) {
      for (let i = -4; i <= 4; i++) b.box(i * 0.62, 9.76, -0.31 + 1.78 * s, 0.32, 0.35, 0.32, white)
      for (let i = -2; i <= 2; i++) b.box(s * 2.88, 9.76, i * 0.6 - 0.31, 0.32, 0.35, 0.32, white)
      for (let i = 0; i < 8; i++)
        b.at(s * 1.35, 9.69, -0.31, (i * TAU) / 8, 1, () => b.oval(0, 0, 0.52, 0.18, 0.07, 0.56, gold))
      b.tube(s * 1.35, 9.76, -0.31, 0.31, 0.11, tile)
    }
    // Winged sun above the entrance.
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        b.box(
          s * (0.6 + i * 0.32),
          8.43 + i * 0.084,
          1.37,
          0.28,
          0.91 - i * 0.072,
          0.12,
          i % 2 ? gold : 0xe9a322,
          [0, 0, -0.45 * s],
        )
      }
    b.oval(0, 8.44, 1.45, 0.72, 0.72, 0.14, gold, 0, 18)
    b.oval(0, 8.44, 1.56, 0.48, 0.48, 0.1, 0xc33418, 0, 18)
  }
}

function lionGate(b) {
  b.box(0, 0, 0, 7.9, 1.8, 4.5, stone)
  for (let i = 0; i < 6; i++) b.box(0, i * 0.15, 3.6 - i * 0.26, 3.3, 0.21, 0.33, white)
  for (const s of [-1, 1]) {
    const x = s * 2.52
    b.box(x, 3.6, 0, 2.43, 5.6, 3.62, white)
    b.box(x, 3.45, 1.82, 1.71, 4.6, 0.13, lapis)
    b.box(x, 5.96, 0, 2.61, 0.24, 3.85, gold)
    for (let j = -1; j <= 1; j++) b.box(x + j * 0.78, 6.66, 1.49, 0.48, 0.62, 0.48, stone)
    b.oval(x, 3.86, 2.13, 0.94, 1.15, 0.51, 0x79301b)
    b.oval(x, 3.96, 2.49, 0.66, 0.72, 0.45, gold)
    b.oval(x, 3.67, 2.82, 0.42, 0.27, 0.29, white)
    b.oval(x, 3.78, 3.06, 0.15, 0.09, 0.053, ink)
    for (const d of [-1, 1]) {
      b.oval(x + d * 0.56, 4.55, 2.47, 0.21, 0.21, 0.19, gold)
      b.oval(x + d * 0.27, 4.1, 2.89, 0.089, 0.067, 0.052, ink)
    }
  }
  b.box(0, 5.43, 0, 3.1, 0.8, 2.96, lapis)
  b.box(0, 5.89, 0, 3.2, 0.16, 3.18, gold)
  b.oval(0, 5.52, 1.55, 0.47, 0.47, 0.11, gold)
}

function shrine(b, tiers) {
  for (let i = 0; i < tiers; i++) {
    const width = 3.36 - (i * 1.94) / tiers,
      y = 0.56 + i * 1.04
    b.box(0, y, 0, width, 1.1, width, i % 2 ? rose : 0xe29b60)
    b.box(0, y + 0.38, 0, width + 0.38, 0.17, width + 0.38, white)
    b.box(0, y + 0.52, 0, width + 0.5, 0.13, width + 0.5, i % 2 ? tile : gold)
    for (let k = 0; k < 4; k++)
      b.at(0, y, 0, (k * TAU) / 4, 1, () => {
        b.box(0, -0.12, width * 0.5, 0.5, 0.73, 0.12, ink)
        for (const s of [-1, 1]) {
          b.tube(s * width * 0.346, -0.06, width * 0.49, 0.125, 0.86, white)
          b.oval(s * width * 0.46, 0.75, width * 0.46, 0.16, 0.26, 0.16, gold)
        }
      })
  }
  const h = tiers * 1.04
  b.tube(0, h + 0.34, 0, 1, 0.52, tile, 0.84, 8)
  for (let i = 0; i < 10; i++)
    b.at(0, h + 0.65, 0, (i * TAU) / 10, 1, () =>
      b.oval(0, 0.14, 0.51, 0.28, 0.61, 0.29, gold, [-0.42, 0, 0]),
    )
  b.tube(0, h + 1.36, 0, 0.23, 1.4, gold, 0.09)
}

function monsoonCourt(b, style) {
  const well = style === 'stepwell'
  b.box(0, -0.65, 0, 8.65, 1.5, 8.49, tone(rose, 0.8))
  b.box(0, 0.16, 0, 8.68, 0.14, 8.5, white)
  b.box(0, 0.27, well ? 0.68 : 3, 8.48, 0.1, well ? 6.6 : 2.33, pool)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const offset = 1.36 + i * 0.32,
        y = 0.32 + 0.13 * i
      b.box(offset * sign, y, 0.68, 0.34, 0.3, 6.72, i % 2 ? 0xe59865 : rose)
      if (well) b.box(0, y, 0.68 + offset * sign * 0.83, offset * 2, 0.3, 0.35, i % 2 ? 0xe59865 : rose)
    }
    b.box(4.05 * sign, 0.93, 0, 0.54, 1.43, 8.37, rose)
    for (let i = -4; i <= 4; i++) b.tube(4.05 * sign, 2.26, 0.92 * i, 0.13, 1.41, white)
    b.box(4.05 * sign, 3, 0, 0.8, 0.18, 8.31, tile)
    for (const z of [-3.27, 3.46]) b.at(3.84 * sign, 1.34, z, 0, 0.37, () => shrine(b, 3))
  }
  b.box(0, 0.98, -3.45, 8.53, 1.61, 1.63, rose)
  if (well) {
    b.at(0, 1.74, -3.24, 0, 0.82, () => shrine(b, 4))
    for (let i = 0; i < 8; i++)
      b.at(0, 0.41, 0.68, (i * TAU) / 8, 1, () =>
        b.oval(0, 0.08, 0.43, 0.17, 0.19, 0.42, 0xf5a8b8, [-0.5, 0, 0]),
      )
    b.oval(0, 0.52, 0.68, 0.37, 0.26, 0.37, gold)
  } else {
    b.box(0, 0.86, -1.19, 6.6, 1.34, 4.58, rose)
    for (let i = 0; i < 7; i++) b.box(0, 1.42 - i * 0.17, 1.18 + i * 0.18, 4, 0.22, 0.24, white)
    b.at(0, 1.52, -1.17, 0, 1, () => shrine(b, style === 'harbor' ? 4 : 6))
    for (const s of [-1, 1]) {
      b.at(s * 2.78, 1.52, -0.35, 0, 0.52, () => shrine(b, 3))
      if (style === 'harbor') b.at(s * 1.5, 0.47, 3.19, -0.18, 1.18, () => boat(b, s < 0 ? lapis : tile))
    }
  }
}

function sailCourt(b, c) {
  const mast = 0x6a3719
  for (let j = 0; j < 28; j++) {
    const a = (j * TAU) / 28
    b.tube(Math.sin(a) * 5.17, 1.53, Math.cos(a) * 5.17, 0.145, 1.63, mast, 0.85, 7)
  }
  b.tube(0, 2.21, 0, 5.63, 0.32, 0xc78644, 0.98, 28)
  b.tube(0, 2.39, 0, 5.65, 0.093, gold, 1, 28)
  b.tube(0, 2.462, 0, 5.46, 0.06, 0x986039, 1, 28)
  b.tube(0, 0.04, 0, 5.57, 1.59, stone, 0.95, 28)
  b.tube(0, 0.86, 0, 5.34, 0.15, gold, 1, 28)
  b.tube(0, 3.18, 0, 3.75, 1.42, white, 1, 22)
  for (let i = 0; i < 22; i++) {
    const t = (i * TAU) / 22
    b.at(3.75 * Math.sin(t), 3.2, 3.75 * Math.cos(t), t, 1, () => {
      b.box(0, 0, 0, 0.49, 1.22, 0.19, lapis)
      b.box(0, 0.61, 0, 0.57, 0.11, 0.25, gold)
    })
  }
  for (const s of [-1, 1]) b.at(s * 2.35, 0.96, 4.14, 0.28 * s, 0.86, () => boat(b, s < 0 ? tile : rose))
  b.tube(0, 4.14, 0, 3.79, 0.16, 0x9c5e33, 1, 22)
  for (let j = 0; j < 20; j++) {
    const a = (j * TAU) / 20
    b.at(5.2 * Math.sin(a), 2.51, 5.2 * Math.cos(a), a, 1, () => {
      b.tube(0, 0.34, 0, 0.071, 0.7, gold, 1, 6)
      b.box(0, 0.64, -0.09, 1.68, 0.084, 0.085, 0xd18d37)
    })
  }
  for (let j = -1; j <= 1; j++) {
    const h = j === 0 ? 6.7 : 4.7
    b.at(j * 2.82, 3.99, j * 0.19, -0.24 + j * 0.33, 1, () => {
      b.tube(-0.86, h * 0.48, 0, 0.09, h * 1.17, mast, 0.64, 9)
      b.oval(-0.86, h * 1.07, 0, 0.16, 0.16, 0.16, gold)
      // Convex woven canopies. Gild each rib and hem individually.
      const sail = (t, u) => [
        -0.92 + 0.19 * t + u * (2.47 - 1.6 * t * t) + 0.47 * Math.sin(t * 3.1),
        t * h + 0.67 * u * u,
        0.5 - 0.99 * t + 0.96 * Math.sin(u * Math.PI) * Math.sin(t * 3),
      ]
      for (let a = 0; a < 15; a++)
        for (let q = 0; q < 6; q++) {
          const lo = a / 15,
            hi = (a + 1) / 15,
            l = q / 6,
            r = (q + 1) / 6
          const A = sail(lo, l),
            B = sail(lo, r),
            C = sail(hi, r),
            D = sail(hi, l)
          const col = q % 3 === 0 ? 0xffdda0 : q % 3 === 1 ? c : 0x14b7bc
          b.tri(A, B, C, col)
          b.tri(A, C, D, col)
          if (!q || q === 3) b.line(A, D, 0.044, gold)
          if (q === 5) b.line(B, C, 0.065, gold)
          if (a === 14) b.line(D, C, 0.055, gold)
        }
    })
  }
  for (const s of [-1, 1]) b.at(s * 3.27, 2.4, 2.88, 0, 0.49, () => tower(b, 3.3, c, false))
}
export function provincialModel(b, style) {
  if (style === 'sails') return b.at(0, 0, 0, 0, 0.87, () => sailCourt(b, 0x087d9a))
  if (style === 'gate') return lionGate(b)
  if (style !== 'satrap') return monsoonCourt(b, style)
  b.tube(0, -0.56, 0, 5.56, 1.6, stone, 0.93, 20)
  b.tube(0, 0.28, 0, 5.23, 0.18, white, 1, 20)
  b.at(0, 0.37, -0.81, 0, 0.78, () => audienceHall(b))
  for (let i = -3; i <= 3; i++) {
    if (!i) continue
    b.at(Math.sin(i * 0.41) * 4.27, 0.37, Math.cos(i * 0.41) * 4.27, i * 0.41, 0.94, () =>
      house(b, i % 2 ? rose : tile),
    )
  }
}
