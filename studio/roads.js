import { clamp, mix, noise, smooth } from './land.js'
import { normalAt, rad } from './geography.js'

// A travel day includes overnight rest. The extra time on high ground is
// based on the atlas relief, whose vertical exaggeration rules out using
// the displayed slope as a real gradient. Use the same sphere as the ships.
export const dailyPace = { foot: 30, horse: 60 }

export function roadTime(points) {
  let km = 0,
    effort = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const distance = normalAt(a.x, a.z).angleTo(normalAt(b.x, b.z)) * ((60 * 1.852) / rad)
    const pass = smooth(3, 7, (a.y + b.y) / 2)
    km += distance
    effort += distance * (1 + pass * 0.6)
  }
  return {
    km: Math.round(km),
    foot: Math.ceil(effort / dailyPace.foot),
    horse: Math.ceil(effort / dailyPace.horse),
  }
}

// Match the diagonal used by terrainGrid. Use the same interpolation for
// river banks, terrain under each bridge, and the label anchors.
export function gridValue(data, w, x, z) {
  const i = Math.floor(x),
    j = Math.floor(z)
  const k = j * w + i,
    a = x - i,
    b = z - j
  if (a === 0 && b === 0) return data[k]
  return a + b < 1
    ? data[k] * (1 - a - b) + data[k + 1] * a + data[k + w] * b
    : data[k + w + 1] * (a + b - 1) + data[k + 1] * (1 - b) + data[k + w] * (1 - a)
}

// Cut a narrow shelf through the exaggerated relief. Nearby centreline
// samples set the grade and a soft shoulder blends into the hillside.
// Only the display copy changes. Keep the town platforms and shoreline.
export function gradeRoads(map) {
  const { w, span, values, reliefHeight, sites } = map
  const scale = w / span
  const sum = new Float32Array(values.length)
  const weights = new Float32Array(values.length)
  const nearest = new Float32Array(values.length).fill(Infinity)
  const radius = Math.ceil(1.95 * scale)
  for (const { points } of map.roads) {
    for (const p of points) {
      const x = w / 2 + p.x * scale,
        z = w / 2 + p.z * scale
      for (let j = Math.floor(z) - radius; j <= z + radius; j++)
        for (let i = Math.floor(x) - radius; i <= x + radius; i++) {
          const k = j * w + i
          const d2 = ((i - x) ** 2 + (j - z) ** 2) / (scale * scale)
          if (d2 >= 1.95 ** 2 || !(values[k] > 0) || map.edges[k] > 0) continue
          const weight = (1 - d2 / 1.95 ** 2) ** 2
          nearest[k] = Math.min(nearest[k], d2)
          weights[k] += weight
          sum[k] += weight * p.y
        }
    }
  }
  for (let k = 0; k < weights.length; k++) {
    if (!weights[k]) continue
    const x = ((k % w) - w / 2) / scale,
      z = (Math.floor(k / w) - w / 2) / scale
    if (sites.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 1)) continue
    const shoulder = smooth(0.65, 1.8, Math.sqrt(nearest[k]))
    reliefHeight[k] = mix(sum[k] / weights[k], reliefHeight[k], shoulder)
  }
  for (const { points } of map.roads)
    for (const p of points) p.y = gridValue(reliefHeight, w, w / 2 + p.x * scale, w / 2 + p.z * scale)
}

// Find complete bank-to-bank crossings on the final, smoothed line.
// A road skirting a bank, or ending on a quay, does not need a bridge.
export function riverSpans(points, riverAt) {
  const spans = []
  const river = points.map(riverAt)
  for (let i = 1; i < points.length; i++) {
    if (river[i - 1] >= 0.4 || river[i] < 0.4) continue
    const left = i - 1
    let peak = river[i]
    while (i < points.length && river[i] >= 0.4) peak = Math.max(peak, river[i++])
    if (i === points.length || peak < 0.58) continue
    spans.push([left, i])
  }
  return spans
}

function searchGrid({ w, values, river, lat, table }) {
  const cost = new Int32Array(values.length)
  const back = new Int32Array(values.length)
  const friction = new Uint8Array(values.length)
  const steps = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]
  const across = [],
    diagonal = []
  for (let j = 0; j < values.length / w; j++) {
    // Longitude contracts towards the poles. The regional table is already projected.
    across.push(!table && lat ? Math.max(0.3, Math.cos(lat(j) * rad)) : 1)
    diagonal.push(Math.hypot(1, across[j]))
  }
  for (let k = 0; k < values.length; k++) {
    if (values[k] <= 0.2) continue
    const rolling = noise((k % w) * 0.067, Math.floor(k / w) * 0.067)
    friction[k] = Math.round(14 + rolling * 3 + Math.max(0, values[k] - 3) * 2 + (river?.[k] || 0) * 26)
  }
  return function search(start, targets) {
    if (!friction[start]) return []
    cost.fill(2147483647)
    cost[start] = 0
    const queue = [[start]]
    const paths = []
    const remaining = new Set(targets)
    for (let d = 0; d < queue.length; d++) {
      if (!queue[d]) continue
      for (const k of queue[d]) {
        if (cost[k] !== d) continue
        if (remaining.delete(k)) {
          const cells = [k]
          while (cells.at(-1) !== start) cells.push(back[cells.at(-1)])
          paths.push({ cost: d, cells: cells.reverse(), end: k })
          if (!remaining.size) return paths
        }
        const col = k % w,
          row = Math.floor(k / w)
        for (let i = 0; i < steps.length; i++) {
          const to = k + steps[i]
          if (!friction[to] || cost[to] <= d || Math.abs(col - (to % w)) > 1) continue
          // Do not jump diagonally across water, ice or a foreign border.
          if (i >= 4) {
            const dx = (to % w) - col
            if (!friction[k + dx] || !friction[to - dx]) continue
          }
          const length = i < 2 ? across[row] : i < 4 ? 1 : diagonal[row]
          const next =
            d +
            Math.round((friction[k] + friction[to]) * 0.5 * length + Math.abs(values[k] - values[to]) * 26)
          if (next >= cost[to]) continue
          cost[to] = next
          back[to] = k
          ;(queue[next] ??= []).push(to)
        }
      }
    }
    return paths
  }
}

// Lay the royal stages first. Connect each island independently and add
// a direct local road where going via other towns would be a long detour.
function links(map, ends, itinerary) {
  const search = searchGrid(map)
  const stops = itinerary?.map((name) => map.sites.findIndex((s) => s.name === name)) || []
  const choices = []
  for (let i = 0; i < ends.length - 1; i++) {
    for (const path of search(ends[i], ends.slice(i + 1))) {
      const j = ends.indexOf(path.end)
      if (j <= i) continue
      const royal = stops.findIndex(
        (a, n) => (a === i && stops[n + 1] === j) || (a === j && stops[n + 1] === i),
      )
      const reverse = royal >= 0 && stops[royal] === j
      choices.push({
        from: reverse ? j : i,
        to: reverse ? i : j,
        cells: reverse ? path.cells.reverse() : path.cells,
        cost: path.cost,
        order: royal,
        royal: royal >= 0,
      })
    }
  }
  choices.sort((a, b) => Number(b.royal) - Number(a.royal) || a.order - b.order || a.cost - b.cost)
  const distances = ends.map((_, i) => ends.map((_, j) => (i === j ? 0 : Infinity)))
  return choices.filter(({ from, to, cost, royal }) => {
    if (!royal && distances[from][to] <= cost * 1.62) return false
    for (let a = 0; a < ends.length; a++)
      for (let b = 0; b < ends.length; b++)
        distances[a][b] = Math.min(
          distances[a][b],
          distances[a][from] + cost + distances[to][b],
          distances[a][to] + cost + distances[from][b],
        )
    return true
  })
}

function dry(map, a, b) {
  const { w, values } = map
  const n = Math.ceil(2 * Math.hypot(b.x - a.x, b.z - a.z))
  for (let i = 0; i <= n; i++) {
    const t = i / (n || 1)
    const x = mix(a.x, b.x, t),
      z = mix(a.z, b.z, t)
    if (!(values[Math.round(z) * w + Math.round(x)] > 0.2 && gridValue(values, w, x, z) > 0.1)) return false
  }
  return true
}

function curve(map, cells) {
  let line = cells.map((k) => ({ x: k % map.w, z: Math.floor(k / map.w) }))
  for (let pass = 0; pass < 4; pass++) {
    const next = [line[0]]
    for (let i = 1; i < line.length - 1; i++) {
      const a = line[i - 1],
        p = line[i],
        b = line[i + 1]
      const q = { x: (a.x + p.x + b.x) / 3, z: (a.z + p.z + b.z) / 3 }
      next.push(dry(map, next.at(-1), q) && dry(map, q, b) ? q : p)
    }
    next.push(line.at(-1))
    line = next
  }
  return line
}

// Buildings can be nudged to a dry terrace on the relief table. Ease the
// last few bends to the new gates without moving the rest of the survey.
function localLine(map, road) {
  const scale = map.w / map.span
  const line = road.points.map(({ x, z }) => map.project(x, z))
  const a = map.sites[road.from],
    b = map.sites[road.to]
  const p = line[0],
    q = line.at(-1)
  const reach = Math.min(16, 0.48 * Math.hypot(p.x - q.x, p.z - q.z))
  return line.map(({ x, z }) => {
    const u = 1 - smooth(0, reach, Math.hypot(x - p.x, z - p.z))
    const v = 1 - smooth(0, reach, Math.hypot(x - q.x, z - q.z))
    return {
      x: (x + (a.x - p.x) * u + (b.x - q.x) * v) * scale + map.w / 2,
      z: (z + (a.z - p.z) * u + (b.z - q.z) * v) * scale + map.w / 2,
    }
  })
}

export function roads(map, itinerary, survey) {
  const { w, sites, at, values } = map
  const ends = sites.map((s) => at(s.x, s.z))
  const track = new Float32Array(values.length)
  if (itinerary) map.royal = new Float32Array(values.length)
  const mark = (k, royal) => {
    for (const step of [0, 1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) {
      const n = k + step
      if (!(values[n] > 0.2) || Math.abs((n % w) - (k % w)) > 1) continue
      const value = step === 0 ? 1 : 0.38
      track[n] = Math.max(track[n], value)
      if (royal) map.royal[n] = Math.max(map.royal[n], value)
    }
  }
  const crossings = (line) => (map.river ? riverSpans(line, ({ x, z }) => gridValue(map.river, w, x, z)) : [])
  let search
  map.roads = []
  for (const road of survey || links(map, ends, itinerary)) {
    const { from, to, royal } = road
    let line
    if (survey) {
      line = localLine(map, road)
      // A displaced gate can push a road over a river or off an
      // isthmus. Try a local approach that preserves the surveyed crossings.
      const blocked = line.some((p, i) => i && !dry(map, line[i - 1], p))
      if (blocked || crossings(line).length !== road.crossings.length) {
        search ??= searchGrid(map)
        const path = search(ends[from], [ends[to]])[0]
        if (!path && blocked) continue
        if (path) {
          const alternate = curve(map, path.cells)
          if (blocked || crossings(alternate).length === road.crossings.length) line = alternate
        }
      }
    } else {
      line = curve(map, road.cells)
      for (const k of road.cells) mark(k, royal)
    }
    const points = line.map(({ x, z }, i) => {
      const a = line[i - 1] || line[i]
      const n = Math.max(1, Math.ceil(Math.hypot(x - a.x, z - a.z)))
      for (let j = 1; j <= n; j++)
        mark(Math.round(mix(a.x, x, j / n)) + w * Math.round(mix(a.z, z, j / n)), royal)
      const y = gridValue(map.reliefHeight || values, w, x, z)
      return map.table
        ? { x: (x / w - 0.5) * map.span, y, z: (z / w - 0.5) * map.span }
        : { x: map.lon?.(x) ?? x, y, z: map.lat?.(z) ?? z }
    })
    const name = sites[from].name + ' – ' + sites[to].name
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    // Distances are always measured on the geographic survey, even if a
    // settlement symbol needed a larger terrace on the local illustration.
    const times = survey
      ? { km: road.km, foot: road.foot, horse: road.horse }
      : roadTime(
          map.table ? line.map(({ x, z }, i) => ({ x: map.lon(x), z: map.lat(z), y: points[i].y })) : points,
        )
    map.roads.push({ id, name, from, to, royal, points, crossings: crossings(line), ...times })
  }
  return track
}
