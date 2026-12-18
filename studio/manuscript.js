import { kingdoms } from './atlas-data.js'
import { width as surveyWidth, project, margin } from './projection.js'
import { pen, frame, graticule, engravings, court } from './chart-ink.js'
import { surveyTerrain } from './chart-terrain.js'
import { random } from './land.js'
const ink = '#352717',
  russet = '#70351a',
  gold = '#eac27a',
  cream = '#f8e5ac',
  navy = '#102f3e'
// Positions for the large inscriptions. Seats follow their coordinates.
const names = {
  nareth: [1091, 167],
  oraya: [633, 597],
  glaciera: [1590, 967],
  silva: [797, 900],
  aurelia: [1133, 986],
  azer: [571, 1316],
  tera: [1009, 1351],
  torun: [1505, 1393],
  suyin: [1303, 1614],
  karsen: [1673, 1847],
  sahul: [703, 1997],
}
// Long inscriptions need open water on a different side of their
// landmarks when we read the page from the north.
const northNames = {
  sahul: [2104, 1202],
  tera: [1346, 1050],
  torun: [1388, 513],
  karsen: [1990, 478],
}
function vessel(c, x, y, s, mirror = false) {
  const { pose, path, line, circle } = pen(c)
  pose(x, y, 0, s, () => {
    if (mirror) c.scale(-1, 1)
    for (let j = 0; j < 4; j++) line(-40 + j * 5, 4 + j * 3, 40 - j * 7, j * 3 + 4, '#a8c7b2', 0.86)
    path('M-42 -15 L-24 -6L31 -9L47 -20L35 -2L25 3L-25 3Z', '#af582f', navy, 2)
    line(-33, -7, 34, -5, cream, 2)
    for (let j = 0; j < 6; j++) circle(j * 8 - 21, -3, 1.57, navy)
    for (const [x, h, w] of [
      [-21, 42, 19],
      [2, 62, 27],
      [24, 38, 16],
    ]) {
      line(x, -8, x, -h, ink, 2.4)
      line(x, -h + 6, x + 18, -8, cream, 0.7)
      path('M' + x + ' -' + h + 'l-17 2 6 3 -6 3 17 -2Z', '#da7140', ink, 1)
      pose(x, -h + 11, 0, w / 27, () => {
        path('M-14 0Q-25 18 -15 34Q-3 29 13 32Q8 15 15 -2Z', cream, ink, 1.5)
        for (let i = -9; i < 11; i += 5) path('M' + i + ' 2q-7 12 -3 26', null, '#b98b51', 1)
        line(-18, 0, 18, -2, ink, 2)
        circle(-5, 14, 4.4, '#b56e29')
      })
    }
  })
}
function seaMarks(c, { onPage, northUp }) {
  const { pose, type, star } = pen(c)
  vessel(c, ...onPage(1079, northUp ? 531 : 577), 1.04, true)
  vessel(c, ...onPage(602, 853), 0.74)
  vessel(c, ...onPage(502, 1447), 0.76, true)
  vessel(c, ...onPage(northUp ? 959 : 1028, northUp ? 1980 : 1933), 0.75, true)
  vessel(c, ...onPage(1289, 2127), 1.12)
  vessel(c, ...onPage(978, 249), 0.67)
  const words = [
    ['Ocean of Sunset', 1123, 699, 24, -0.12],
    ['Sea of the Cape', 466, 900, 19, -0.37],
    ['Southern Sea', 330, 1643, 21, -1.45],
    ['Sea of Sails', 1034, 1834, 20, 0.17],
    ['Ocean of Sunrise', northUp ? 1140 : 1074, 2052, 28, -0.11],
    ['The Great Ice', 1742, 965, 26, Math.PI / 2],
    ['Southern Ice', 130, 1318, 23, -Math.PI / 2],
  ]
  for (const [text, x, y, size, angle] of words)
    pose(...onPage(x, y), northUp ? 0 : angle, 1, () => {
      const frost = text.includes('Ice')
      type(
        text,
        0,
        0,
        size,
        frost ? '#385361' : '#c3dace',
        frost ? 5 : 2.8,
        true,
        frost ? '#edf0dfb8' : '#143a4ab0',
        3,
      )
    })
  for (const [x, y, s] of [
    [501, 766, 6],
    [948, 657, 4],
    [1004, 470, 7],
    [479, 1002, 6],
    [1062, 1998, 5],
    [1160, 1899, 6],
    [823, 2077, 4],
    [1178, 2124, 7],
    [1440, 2108, 7],
    [466, 1523, 4],
    [869, 328, 5],
    [411, 721, 7],
  ])
    star(...onPage(x, y), s, gold)
}

function labels(c, world, places, { onPage, onSurvey, northUp, width, height }) {
  const at = (x, y) => world.at(...onSurvey(x, y))

  const { pose, circle, line, box, type } = pen(c)
  const blocks = [],
    avoid = (x, y, w, h) => blocks.push([x - w / 2, y - h / 2, x + w / 2, y + h / 2])
  function caption(t, x, y, size, sp = 0, ital = false, shade = ink) {
    type(t, x, y, size, shade, sp, ital, '#ffe9b8cb', 4.2)
  }
  // Inland names follow the long axis of each lake. Reserve the ink
  // before laying out the neighbouring cities, passes and shrines.
  for (const [text, x, y, size, bearing, spacing] of [
    ['Lake Piska', 1268, 1028, 15, 1.46, 1.1],
    ['Black Lake', 1368, 1155, 14, 1.53, 0.38],
    ['Caspian Lake', 1343, 1267, 14, 0.18, 0.52],
    ['Lake Rava', 1111, 1173, 13, -0.39, 0.28],
    ['Northern Lake', 1755, 1618, 21, Math.PI / 2, 2.1],
  ]) {
    const [u, v] = onPage(x, y)
    const angle = northUp ? bearing + (bearing < 0 ? Math.PI / 2 : -Math.PI / 2) : bearing
    const w = text.length * (size * 0.52 + spacing),
      h = size + 3
    const a = Math.abs(Math.cos(angle)),
      b = Math.abs(Math.sin(angle))
    avoid(u, v, w * a + h * b, w * b + h * a)
    pose(u, v, angle, 1, () => type(text, 0, 0, size, '#edf6d9', spacing, true, '#0d4356eb', 3.3))
  }
  avoid(...onPage(621, 1866), 36, 39)
  type('Sunda Shelf', ...onPage(714, 1602), 19, cream, 1.4, true, navy, 3.5)
  avoid(...onPage(714, 1602), 129, 24)
  caption('Gibraltar', ...onPage(1270, 866), 15, 0, true)
  avoid(...onPage(1270, 866), 69, 18)
  avoid(...onPage(1755, 1619), northUp ? 343 : 50, northUp ? 50 : 343)
  avoid(...onPage(1034, 1834), 153, 41)
  avoid(...onPage(1123, 699), 242, 48)
  const main = []
  for (const r of kingdoms) {
    const [x, y] = onPage(...project(...r.center))
    const [u, v] = northUp && northNames[r.id] ? northNames[r.id] : onPage(...names[r.id])
    const b = x,
      d = y + (r.id === 'tera' ? 18 : 16)
    const big = r.id === 'tera'
    const size = big ? 34 : r.id === 'silva' || r.id === 'sahul' ? 25 : 28
    const name = r.people.toUpperCase()
    c.font = size + 'px Book'
    c.letterSpacing = '3px'
    const w = c.measureText(name).width
    avoid(u, v + 8, w + 10, size + 27)
    avoid(x, y - 20, 43, 46)
    avoid(b, d, r.seat.length * 10.4 + 4, 21)
    main.push(() => {
      pose(x, y, 0, big ? 0.69 : 0.81, () => court(c, r, 0, 0))
      caption(r.seat, b, d, big ? 23 : 19, 0.1, true)
      if (world.elev[at(u, v)] <= 0) {
        type(name, u, v, size, cream, 3, false, navy, 3.5)
        type(r.name.toUpperCase(), u, v + size * 0.81, 15, gold, 2.6, false, navy, 3)
      } else {
        caption(name, u, v, size, 3)
        caption(r.name.toUpperCase(), u, v + size * 0.81, 14.5, 2.7, false, russet)
      }
    })
  }
  for (const p of places) {
    if (p.kind === 'palace') continue
    const { u: x, v: y } = p
    if (p.kind === 'city') {
      circle(x, y, 5.6, '#ffe9bf', ink, 1.6)
      circle(x, y, 2.9, '#802c1e')
    } else pose(x, y, Math.PI / 4, 1, () => box(-3.3, -3.3, 6.6, 6.6, ink, '#ffeabb', 1.25))
    avoid(x, y, 12, 12)
  }
  for (const draw of main) draw()
  // Keep the large inscriptions off the remaining toponyms. If a small
  // site needs a distant caption, add a fine leader from the marker.
  const sorted = places
    .filter((p) => p.kind !== 'palace')
    .sort((a, b) => (a.kind === 'city' ? 0 : 1) - (b.kind === 'city' ? 0 : 1))
  for (const p of sorted) {
    const size = p.kind === 'city' ? 18 : 15
    c.font = (p.kind === 'city' ? '' : 'italic ') + size + 'px Book'
    c.letterSpacing = '0px'
    const w = c.measureText(p.name).width + 6,
      h = size + 3
    let best = null,
      score = 1e6
    for (const dist of [0, 12, 25, 41, 59, 80, 100, 130, 165]) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ]) {
        const x = p.u + dx * (10 + w * 0.5 + dist * 0.65),
          y = p.v + dy * (7 + h * 0.5 + dist * 0.68)
        const a = x - w * 0.5,
          b = y - h * 0.5
        if (a < margin + 7 || a + w > width - margin - 7 || b < margin + 7 || b + h > height - margin - 7)
          continue
        if (blocks.some(([l, t, r, d]) => a < r && a + w > l && b < d && b + h > t)) continue
        const k = at(x, y)
        const cost =
          dist +
          Math.abs(dy) * 2 +
          Math.abs(dy * dx) * 8 +
          (world.owner[k] === p.realm.index ? 0 : world.elev[k] <= 0 ? 3 : 12)
        if (cost >= score) continue
        best = [x, y, dist]
        score = cost
      }
      if (best) break
    }
    if (!best) continue
    const [x, y, dist] = best
    avoid(x, y, w, h)
    const water = world.elev[at(x, y)] <= 0
    if (dist >= 12) {
      const theta = Math.atan2(y - p.v, x - p.u)
      line(p.u + 7 * Math.cos(theta), p.v + 7 * Math.sin(theta), x, y, '#523d2eb3', 1)
    }
    type(
      p.name,
      x,
      y,
      size,
      water ? '#ffe9b7' : ink,
      0,
      p.kind !== 'city',
      water ? '#0c3044e6' : '#fbe6b9db',
      3.65,
    )
  }
}
// The expensive terrain survey is shared. Repaint the type and the
// miniatures in page coordinates so they stay upright after a turn.
export function makeChart(canvas, field) {
  const world = surveyTerrain(field)
  const scale = innerWidth < 850 ? 1.7 : 2.5
  return (page) => drawChart(canvas, world, scale, page)
}
function drawChart(canvas, world, scale, page) {
  const { width, height, onPage, northUp } = page
  canvas.width = width * scale
  canvas.height = height * scale
  const c = canvas.getContext('2d')
  c.scale(scale, scale)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const places = kingdoms.flatMap((r) =>
    r.places.map((p) => {
      const [u, v] = onPage(...project(p.x, p.z))
      return { ...p, u, v, realm: r }
    }),
  )
  frame(c, page)
  c.save()
  c.beginPath()
  c.rect(margin, margin, width - 2 * margin, height - 2 * margin)
  c.clip()
  c.save()
  if (northUp) {
    c.translate(0, surveyWidth)
    c.rotate(-Math.PI / 2)
  }
  c.drawImage(world.paint, margin, margin)
  graticule(c, world, page)
  c.restore()
  engravings(
    c,
    world,
    places.map((p) => [p.u, p.v, p.kind === 'palace' ? 21 : 5]),
    page,
  )
  seaMarks(c, page)
  labels(c, world, places, page)
  c.restore()
  // Fine rag paper fibre across the ink, gilding and outer frame.
  const grain = document.createElement('canvas')
  grain.width = grain.height = 512
  const brush = grain.getContext('2d'),
    g = brush.createImageData(512, 512),
    rand = random(808)
  for (let i = 0; i < g.data.length; i += 4) {
    const tone = rand() * 255
    g.data[i] = g.data[i + 1] = g.data[i + 2] = tone
    g.data[i + 3] = 255
  }
  brush.putImageData(g, 0, 0)
  c.globalAlpha = 0.115
  c.globalCompositeOperation = 'soft-light'
  c.fillStyle = c.createPattern(grain, 'repeat')
  c.fillRect(0, 0, width, height)
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
}
