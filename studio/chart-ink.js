import { left as L, right as R, top as T, bottom as B, project } from './projection.js'
import { random, noise, TAU } from './land.js'
const ink = '#342d27',
  gold = '#c28a3e',
  cream = '#fae5ab',
  blue = '#163b52',
  brown = '#763821'
export function pen(c) {
  function pose(x, y, a, s, fn) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(s, s)
    fn()
    c.restore()
  }
  function path(d, fill, stroke, w = 1) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  function line(a, b, x, y, color = ink, w = 1) {
    c.beginPath()
    c.moveTo(a, b)
    c.lineTo(x, y)
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  function box(x, y, w, h, fill, stroke, l = 1) {
    if (fill) {
      c.fillStyle = fill
      c.fillRect(x, y, w, h)
    }
    if (stroke) {
      c.lineWidth = l
      c.strokeStyle = stroke
      c.strokeRect(x, y, w, h)
    }
  }
  function circle(x, y, r, fill, stroke, w = 1) {
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = w
      c.stroke()
    }
  }
  function type(t, x, y, size, fill, spacing = 0, ital = false, halo = '', thick = 0) {
    c.font = (ital ? 'italic ' : '') + size + 'px Book'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.letterSpacing = spacing + 'px'
    if (halo) {
      c.lineWidth = thick
      c.strokeStyle = halo
      c.strokeText(t, x + spacing / 2, y)
    }
    c.fillStyle = fill
    c.fillText(t, x + spacing / 2, y)
  }
  function star(x, y, r, color = cream, n = 4) {
    pose(x, y, 0, r, () => {
      c.beginPath()
      for (let j = 0; j < 2 * n; j++) {
        const a = (j * Math.PI) / n,
          s = j % 2 ? 0.28 : 1
        c.lineTo(Math.cos(a) * s, Math.sin(a) * s)
      }
      c.closePath()
      c.fillStyle = color
      c.fill()
    })
  }
  function sun(x, y, r, rising = false) {
    pose(x, y, 0, r / 30, () => {
      if (rising) c.scale(1, -1)
      for (let i = 0; i < 32; i++)
        pose(0, 0, (i * Math.PI) / 32, 1, () => {
          path('M17 0L' + (i % 4 ? (i % 2 ? 25 : 32) : 43) + ' 0L17 2Z', i % 2 ? brown : gold)
        })
      circle(0, 0, 18, cream, brown, 1.8)
      circle(0, 0, 14, rising ? '#d29634' : '#b45330', brown)
      line(-47, 0, 47, 0, brown, 2)
      box(-49, -21, 98, 20.2, '#efd398')
      for (let i = 0; i < 3; i++) line(-40 + 9 * i, -4 - 4 * i, 40 - 9 * i, -4 - 4 * i, brown, 1.1)
    })
  }
  return { pose, path, line, box, circle, type, star, sun }
}
export function frame(c, { width, height, northUp }) {
  const { pose, line, circle, box, type, star, sun } = pen(c)
  // Narrow gilded rules leave the entire survey clear for the geography.
  const parchment = c.createLinearGradient(0, 0, width, height)
  for (const [stop, hue] of [
    [0, '#bd8846'],
    [0.19, '#f1d59d'],
    [0.48, '#f6dfad'],
    [0.77, '#eac386'],
    [1, '#b77d39'],
  ])
    parchment.addColorStop(stop, hue)
  box(0, 0, width, height, parchment)
  for (const [inset, weight, color] of [
    [2, 4, ink],
    [6, 2, cream],
    [16, 16, blue],
    [16, 1, gold],
    [25, 2, ink],
    [29, 1, brown],
    [62, 1.5, brown],
    [67, 2, ink],
    [76, 2, brown],
    [79, 2, cream],
  ])
    box(inset, inset, width - 2 * inset, height - 2 * inset, null, color, weight)
  const cx = width / 2,
    cy = height / 2
  const edges = northUp ? ['NORTH', 'EAST', 'SOUTH', 'WEST'] : ['SUNSET', 'NORTH', 'SUNRISE', 'SOUTH']
  for (const [title, x, y, angle, length] of [
    [edges[0], cx, 0, 0, width],
    [edges[1], width, cy, Math.PI / 2, height],
    [edges[2], cx, height, Math.PI, width],
    [edges[3], 0, cy, -Math.PI / 2, height],
  ]) {
    pose(x, y, angle, 1, () => {
      const end = length / 2 - L
      for (let i = -end; i <= end; i += 5) {
        const major = i % 50 === 0
        line(i, 68, i, major ? 75 : 71, brown, major ? 1.7 : 0.95)
        if (major) star(i, 16, i % 200 === 0 ? 6.8 : 3.8, cream)
      }
      const lower = y === height
      pose(0, 46, lower ? Math.PI : 0, 1, () => {
        type(title, 0, 1.5, 25, ink, 5)
        for (const sign of [-1, 1]) {
          line(144 * sign, 0, (end - 17) * sign, 0, '#996532', 1)
          star((end - 13) * sign, 0, 5, brown)
          if (title === 'NORTH' || title === 'SOUTH') star(102 * sign, 0, 11, blue, 8)
          else sun(105 * sign, lower ? 3 : -3, 11, title === 'SUNRISE' || title === 'EAST')
        }
      })
    })
  }
  for (const x of [46, width - 46])
    for (const y of [46, height - 46]) {
      circle(x, y, 24, blue, ink, 2)
      circle(x, y, 21, null, gold, 1.5)
      star(x, y, 19, cream, 8)
      circle(x, y, 5, gold, brown)
    }
}
export function graticule(c, world, { northUp }) {
  const { pose, line, path } = pen(c),
    rand = random(384286)
  c.save()
  for (let i = 0; i < 6400; i++) {
    const x = rand() * (R - L - 12) + L + 6,
      y = rand() * (B - T - 12) + T + 6,
      k = world.at(x, y)
    if (world.elev[k] >= 0 || world.coast[k] < 6) continue
    c.globalAlpha = 0.11 + rand() * 0.21
    pose(x, y, northUp ? Math.PI / 2 : 0, 0.4 + rand() * 0.62, () => {
      path('M-6 0 Q-3 1 0 -1 Q3 1 6 0', null, '#9cc8bd', 0.94)
      if (rand() < 0.25) line(-4, 2, 2, 2, '#aed4be', 0.82)
    })
  }
  c.globalAlpha = 1
  c.setLineDash([4, 6])
  for (let z = -80; z <= 80; z += 10) {
    const [x] = project(0, z)
    line(x, T, x, B, z === 0 ? '#f5d39983' : '#efdcac45', z === 0 ? 1.6 : 1)
  }
  for (let lon = 0; lon < 360; lon += 15) {
    const [, y] = project(lon, 0)
    line(L, y, R, y, '#efdcac45')
  }
  c.restore()
}
export function engravings(c, m, avoid, { onPage }) {
  const { pose, path, line, circle } = pen(c),
    rand = random(90806)
  const queue = []
  for (let y = T + 12; y < B - 8; y += 5)
    for (let x = L + 6; x < R - 7; x += 5) {
      const u = x + rand() * 5,
        v = y + rand() * 5,
        k = m.at(u, v)
      const [X, Y] = onPage(u, v)
      if (m.elev[k] <= 0 || m.coast[k] < 4 || m.channel[k] > 0.46) continue
      const h = m.elev[k],
        t = m.biome[k],
        r = rand()
      if (t === 3) {
        const front = Math.min(m.border[k], m.coast[k])
        if (front < 26 && r < 0.24) {
          // Clusters of short parallel cuts near the advancing ice.
          pose(X, Y, 0.42 + 0.54 * noise(X * 0.05, Y * 0.06), 0.7 + 0.4 * r, () => {
            path('M-3 5L-1 1L0 -5L-4 1Z M0 6L2 1L3 -3L0 1Z M3 5L5 0L3 2Z', '#46758980')
            line(-4, 0, -1, -5, '#fffbed', 1)
          })
        } else if (r < 0.055) {
          c.globalAlpha = 0.42
          line(X - 2, Y + 2, X + 1, Y - 2, '#6291a0', 0.73)
          line(X + 0.5, Y + 2, X + 3, Y - 0.6, '#6291a0', 0.73)
          c.globalAlpha = 1
        }
        continue
      }
      if (avoid.some(([u, v, w]) => Math.abs(X - u) < w && Math.abs(Y - v) < w)) continue
      if (h > 4.05 && r < 0.28) {
        queue.push([X, Y, 'peak', 0.4 + rand() * 0.39 + Math.min(0.7, (h - 4) * 0.13)])
      } else if ([4, 5, 6, 10, 11].includes(t) && r < (t === 4 ? 0.62 : t === 11 ? 0.36 : 0.29))
        queue.push([X, Y, t === 4 || t === 11 ? 'grove' : 'pine', 0.62 + rand() * 0.76])
      else if (t === 2 && r < 0.066) queue.push([X, Y, 'dune', 0.56 + rand() * 0.66])
      else if (r < 0.09) queue.push([X, Y, 'grass', 0.6 + rand() * 0.55])
    }
  queue.sort((a, b) => a[1] - b[1])
  for (const [x, y, t, s] of queue)
    pose(x, y, 0, s, () => {
      if (t === 'peak') {
        const h = 14 + rand() * 8
        path('M-12 0L-6 -7L-3 -9L0 -' + h + 'L5 -11L7 -9L12 0Z', '#f4e3b5', '#453b31', 1.25)
        path('M0 -' + h + 'L5 -11L7 -9L12 0L2 -3L-2 -6L1 -8Z', '#76614b')
        path('M0 -' + h + 'L4 -11L0 -13L-2 -9L-4 -9Z', '#fff2cd')
        for (let i = 1; i < 6; i++) line(i * 0.95, -13 + i * 2, i * 1.95, -7 + i * 1.48, '#493928', 0.82)
        for (let i = 1; i <= 3; i++) line(-i * 2 - 1, -9 + i * 2, -i * 2 - 4, -3 + i, '#ab8655', 0.7)
      } else if (t === 'pine') {
        line(0, 0, 0, -6, ink, 0.96)
        path('M0 -11L3 -5L1 -5L4 -2L-4 -2L-1 -5L-3 -5Z', '#35584a', '#1a3e35', 0.64)
        line(-0.7, -8, -2, -4, '#a2ab76', 0.8)
      } else if (t === 'grove') {
        line(0, 0, 0, -6, '#473820', 1)
        circle(0, -5, 3.8, '#30553b', '#264332', 0.75)
        circle(-1.3, -6, 2.4, '#839657')
      } else if (t === 'dune') {
        path('M-9 0 Q-2 -2 1 -6 Q4 -2 9 0L1 -2Z', '#ad6c37', '#81431e', 0.64)
        path('M-3 2Q3 -1 6 2', null, '#9d5730', 0.69)
      } else {
        path('M-3 -3L-1 0M0 -4L0 0M1 0L3 -2', null, '#756333a0', 0.82)
      }
    })
}
export function court(c, r, x, y) {
  const { pose, path, line, box, circle, star } = pen(c)
  const tone = [
    '#ae5420',
    '#29786e',
    '#155881',
    '#45577b',
    '#915744',
    '#ab3423',
    '#ae5437',
    '#384d79',
    '#4f7547',
    '#883c30',
    '#357c89',
  ][r.index]
  const orren = r.id === 'tera'
  pose(x, y, 0, orren ? 1.32 : 1, () => {
    c.shadowColor = '#ffeabc'
    c.shadowBlur = 6
    function turret(x, y, w, kind) {
      const h = w * 1.2
      box(x - w / 2, y - h, w, h, '#efd59a', ink, 1.35)
      box(x + w * 0.12, y - h + 1, w * 0.3, h - 2, '#ae793d')
      for (let i = -1; i <= 1; i++)
        line(x + i * w * 0.25, y - h * 0.72, x + i * w * 0.25, y - h * 0.4, ink, 1.3)
      pose(x, y - h, 0, w / 16, () => {
        if (kind === 1) path('M-10 0L-7 -4L-12 -4Q-4 -7 0 -14Q4 -7 12 -4L7 -4L10 0Z', tone, ink, 1.4)
        else if (kind === 2) path('M-10 0L0 -17L10 0Z', tone, ink, 1.4)
        else if (kind === 3)
          path('M-10 0L-10 -5L-7 -5L-7 -2L-2 -2L-2 -6L2 -6L2 -2L7 -2L7 -5L10 -5L10 0Z', tone, ink, 1.3)
        else path('M-8 0 Q-12 -7 -3 -12 L0 -16L3 -12 Q12 -7 8 0Z', tone, ink, 1.3)
        line(-10, 0, 10, 0, ink, 1.6)
        line(-6, -3, -1, -10, cream, 1.1)
      })
    }
    const kind = [3, 2, 0, 2, 0, 1, 1, 2, 3, 2, 2][r.index]
    line(0, -10, 0, -48, ink, 1.45)
    path('M0 -48Q7 -52 17 -46L12 -43L17 -39Q5 -45 0 -41Z', tone, ink, 1)
    c.shadowBlur = 0
    turret(-14, -4, 10, orren ? 0 : kind)
    turret(14, -4, 10, orren ? 0 : kind)
    box(-18, -10, 36, 9, cream, ink, 1.3)
    turret(0, -2, 17, kind)
    path('M-4 -1V-9Q0 -17 4 -9V-1Z', ink)
    line(-23, -1, 23, -1, ink, 2.2)
    circle(0, 0, 4.2, ink, cream, 1.2)
    star(0, 0, 3.7, cream)
  })
}
