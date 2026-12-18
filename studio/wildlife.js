import { Batch } from './mesh.js'
import { random, TAU } from './land.js'
import { figure, profile } from './figures.js'

import { survey } from './fauna.js'
import { drawStudy, soaring } from './field-models.js'

function burrower(b) {
  const fur = 0x9b6242,
    dark = 0x302320
  b.oval(0, 0.84, 0, 0.68, 0.76, 1.08, fur)
  b.oval(0, 1.08, 0.87, 0.49, 0.5, 0.5, fur)
  b.oval(0, 1, 1.17, 0.44, 0.28, 0.32, 0xc1895d)
  b.oval(0, 1.1, 1.44, 0.22, 0.11, 0.08, dark)
  for (const s of [-1, 1]) {
    b.oval(0.35 * s, 1.25, 1.15, 0.049, 0.062, 0.054, dark)
    b.oval(0.31 * s, 1.52, 0.83, 0.117, 0.16, 0.08, 0x68422b)
    b.tube(s * 0.062, 0.85, 1.43, 0.048, 0.22, 0xffdb9c, 0.72)
    for (const t of [-1, 1]) {
      b.oval(s * 0.37, 0.45, t * 0.55, 0.21, 0.46, 0.24, fur)
      b.oval(s * 0.37, 0.095, t * 0.55 + 0.065, 0.177, 0.104, 0.23, dark)
    }
  }
}
export function wildlife(map, r, surface, material) {
  const b = new Batch(552),
    rand = random(3571 + r.index),
    taken = []
  map.herds = []
  // Minimize distance to the chosen district while respecting the actual
  // coastline. An outlook may cover water or ice, so also try its near shore.
  for (const [i, animal] of survey(r).entries()) {
    const kind = animal.id,
      flying = soaring.has(kind)
    const districts = r.provinces?.filter((p) => survey(r, p.id).includes(animal)) || []
    const anchors = districts.length ? districts : [null]
    for (const area of anchors) {
      let near = map.sites[i % map.sites.length]
      if (area) {
        const [w, s, e, n] = area.bounds
        near = map.project((w + e) / 2, (s + n) / 2)
      }
      const scale = flying ? 1.17 : kind === 'woolly-mammoth' ? 2.2 : 1.6
      const group = kind === 'woolly-mammoth' ? 3 : flying || i % 2 ? 1 : 2
      const head = rand() < 0.5 ? 1.12 : -1.12
      const shore = ['reef-turtle', 'river-crocodile', 'gold-ibis', 'giant-beaver'].includes(kind)
      for (let j = 0; j < group; j++) {
        const size = scale * [1, 0.68, 0.9][j]
        let best,
          score = Infinity
        for (let q = 0; q < (j ? 110 : 950); q++) {
          const bearing = rand() * TAU
          const d = j ? 4 + rand() * 5 : area ? 4 + rand() * 40 : 12 + rand() * 30
          const local = j || q < 400
          const x = local ? near.x + d * Math.cos(bearing) : rand() * 156 - 78
          const z = local ? near.z + d * Math.sin(bearing) : rand() * 156 - 78
          if (Math.max(Math.abs(x), Math.abs(z)) > 80) continue
          const k = map.at(x, z),
            y = map.values[k]
          if (
            y < 0.48 ||
            map.road[k] ||
            map.river[k] > 0.2 ||
            map.sites.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + 4) ||
            taken.some((p) => Math.hypot(p.x - x, p.z - z) < (j ? 4.1 : 7))
          )
            continue
          const offsets = [-1, 1, -map.w, map.w]
          const slope = Math.max(...offsets.map((step) => Math.abs(map.values[k + step] - y)))
          const loss =
            (flying ? -y * 0.6 : slope * 7) +
            Math.hypot(near.x - x, near.z - z) * (area ? 0.4 : 0.06) +
            (shore ? y * 1.1 : 0) +
            surface.fertility[k] * 0.4
          if (loss < score) {
            score = loss
            best = { x, y, z }
          }
        }
        if (!best) break
        const { x, y, z } = best
        const floor = y + (flying ? 5 : -0.04)
        if (!j) {
          near = best
          map.herds.push({ x, y: floor, z, animal, district: area?.id, size })
        }
        taken.push(best)
        b.at(x, floor, z, head + rand() * 0.4, size, () => {
          if (kind === 'burrower') burrower(b)
          else if (animal.archive) figure(b, profile(kind))
          else drawStudy(b, kind)
        })
        const cell = map.at(x, z)
        for (let v = -7; v <= 7; v++)
          for (let u = -7; u <= 7; u++) if (u * u + v * v <= 49) surface.fertility[cell + u + v * map.w] = 0
      }
    }
  }
  return taken.length ? b.mesh(material) : null
}
