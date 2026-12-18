import { survey } from '../studio/fauna.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { kingdoms, byId, route, shortcuts } from '../studio/atlas-data.js'
import {
  width,
  height,
  left,
  right,
  top,
  bottom,
  project,
  unproject,
  layout,
  vara,
  latitude,
  southCut,
  northCut,
  seam,
} from '../studio/projection.js'
import { revise } from '../studio/cartography.js'
import { territory } from '../studio/realms.js'
import { biomeAt, iceDistance, palette, treeType } from '../studio/paleo.js'
import { sheetDepth } from '../studio/glaciation.js'
import { relief, roads } from '../studio/relief.js'
import { palace, king } from '../studio/palaces.js'
import { provincialModel } from '../studio/provinces.js'
import { Batch } from '../studio/mesh.js'
import { wildlife } from '../studio/wildlife.js'
import { terrainGrid, bathymetry } from '../studio/terrain-grid.js'
import { MeshBasicMaterial } from '../studio/vendor/three.module.min.js'

test('Each palace, its sovereigns and its sites are in the book notes and the correct territory', () => {
  const notes = readFileSync(
    new URL('../documents/The-Whispering-Flames-Wiki/Empires-and-human-species.md', import.meta.url),
    'utf8',
  )
  for (const field of ['id', 'name', 'ruler', 'seat', 'palace', 'people', 'species', 'house'])
    assert.equal(new Set(kingdoms.map((r) => r[field])).size, 11)
  assert.equal(new Set(kingdoms.flatMap((r) => r.places.map((p) => p.id))).size, 89)
  for (const r of kingdoms) {
    assert.equal(byId.get(r.id), r)
    assert.ok(notes.includes(r.palace) && notes.includes(r.ruler.replace('&', 'and')))
    const expanded = r.id === 'tera' || r.id === 'suyin'
    assert.equal(r.places.length, r.id === 'sahul' ? 14 : expanded ? 10 : r.id === 'nareth' ? 6 : 7)
    assert.equal(r.places[0].name, r.seat)
    assert.equal(r.places.filter((p) => p.kind === 'palace').length, 1)
    assert.equal(
      r.places.filter((p) => p.kind === 'city').length,
      r.id === 'sahul' ? 7 : expanded ? 5 : r.id === 'nareth' ? 2 : 3,
    )
    for (const p of r.places) {
      assert.ok(notes.includes(p.name) && p.story.length > 12)
      assert.equal(territory(p.x, p.z), r.index, p.name)
    }
  }
})

test('All eleven maps fit the relief, have dry terraces and finite meshes for architecture, rulers and wildlife', () => {
  const w = 360,
    h = 180,
    values = new Float32Array(w * (h + 1)).fill(2)
  const zones = Int8Array.from(values, (_, k) => territory((k % w) - 180, 90 - Math.floor(k / w)))
  const field = revise({ w, h, values, zones, cover: new Uint8Array(values.length) })
  const material = new MeshBasicMaterial()
  for (const r of kingdoms) {
    const map = relief(field, r, 180)
    assert.ok(Math.max(map.width, map.depth) <= 156.001)
    assert.ok(map.values.every(Number.isFinite))
    assert.ok(map.reliefHeight.every(Number.isFinite))
    assert.ok(map.distance.every(Number.isFinite))
    assert.ok(map.road.some((v) => v > 0))
    assert.ok(map.frozen.every((a, k) => a <= 0.25 || (map.values[k] < 0 && !map.road[k])))
    if (['oraya', 'nareth', 'glaciera', 'torun', 'karsen', 'sahul', 'suyin'].includes(r.id)) {
      assert.ok(
        map.frozen.some((a, k) => a > 0.85 && map.reliefHeight[k] > 1.5),
        r.name,
      )
    }
    assert.equal(map.sites.length, r.places.length)
    for (const p of map.sites) {
      assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) <= 80, p.name)
      assert.ok(map.values[map.at(p.x, p.z)] > 0)
      assert.notEqual(map.cover[map.at(p.x, p.z)], 3, p.name)
      assert.ok(Math.abs(map.values[map.at(p.x, p.z)] - p.y) < 0.001)
    }
    if (r.royalRoad) {
      assert.ok(map.royal.every((v, k) => !v || map.values[k] > 0))
      for (const stop of r.royalRoad) {
        const site = map.sites.find((p) => p.name === stop)
        assert.equal(map.royal[map.at(site.x, site.z)], 1, stop)
      }
    }
    const surface = { fertility: new Float32Array(map.values.length).fill(0.5) }
    for (const model of [palace(r, material), king(r, material), wildlife(map, r, surface, material)]) {
      const positions = model.geometry.attributes.position
      assert.ok(positions.count > 1000 && positions.array.every(Number.isFinite))
      model.geometry.dispose()
    }
    // Every link in the field guide should be able to focus a real miniature.
    for (const area of [null, ...(r.provinces || [])]) {
      for (const animal of survey(r, area?.id)) {
        const marker = map.herds.find((m) => m.animal === animal && (!area || m.district === area.id))
        assert.ok(marker && Number.isFinite(marker.y), [r.name, area?.name, animal.name].join(' / '))
      }
    }
  }
  material.dispose()
})

test('The detailed terrain omits submerged faces and retains a continuous seam and lake texture', () => {
  const w = 12,
    h = 6,
    values = new Float32Array(w * (h + 1)).fill(-2)
  const lakes = new Uint8Array(values.length)
  values[3 * w] = 1
  lakes[2 * w + 2] = 1
  const mesh = terrainGrid({ w, h, values })
  const left = 3 * (w + 1),
    right = left + w
  assert.equal(mesh.land.index.count, 4 * 6)
  assert.ok(mesh.land.index.array.includes(left) && mesh.land.index.array.includes(right))
  for (const [k, i] of [
    [left, 0],
    [right, w],
  ])
    mesh.elevate(k, i, 3, 101)
  const v = mesh.land.attributes.position
  assert.ok(Math.abs(v.getX(left) - v.getX(right)) < 1e-5)
  assert.equal(v.getZ(left), v.getZ(right))
  const texture = bathymetry({ w, h, lakes }, new Float32Array(values.length).fill(2))
  assert.equal(texture.image.height, h + 1)
  assert.equal(texture.image.data[2 * (2 * w + 2) + 1], 255)
  assert.equal(texture.image.data[2 * (2 * w + 3) + 1], 0)
  mesh.land.dispose()
  mesh.water.dispose()
  texture.dispose()
})

test('Local routes stay on land and can join cities on an island separated from the palace', () => {
  const w = 36,
    values = new Float32Array(w * w).fill(1)
  for (let k = 0; k < values.length; k++) if (k % w === 15) values[k] = -1
  const sites = [
    { x: 2, z: 5 },
    { x: 13, z: 29 },
    { x: 20, z: 25 },
    { x: 32, z: 5 },
  ]
  const at = (x, z) => z * w + x
  const result = roads({ w, values, sites, at })
  assert.ok(sites.every(({ x, z }) => result[at(x, z)] === 1))
  assert.ok(result.every((weight, k) => !weight || values[k] > 0))
})

test('All eleven courts have shortcuts and a navigable route back from each crossing', () => {
  assert.equal(new Set(shortcuts).size, kingdoms.length)
  assert.deepEqual(new Set(route), new Set(kingdoms))
  const seen = new Set([kingdoms[0]])
  for (const r of seen)
    for (const { id, dir } of r.gates) {
      const dest = byId.get(id)
      assert.ok(dest.gates.some((g) => g.id === r.id))
      assert.equal(Math.max(...dir.map(Math.abs)), 1)
      seen.add(dest)
    }
  assert.equal(seen.size, 11)
  for (const [a, b] of [
    ['silva', 'aurelia'],
    ['silva', 'azer'],
    ['aurelia', 'azer'],
    ['aurelia', 'tera'],
    ['aurelia', 'glaciera'],
    ['sahul', 'suyin'],
    ['sahul', 'azer'],
    ['aurelia', 'oraya'],
    ['glaciera', 'nareth'],
    ['karsen', 'torun'],
    ['karsen', 'suyin'],
  ]) {
    assert.ok(byId.get(a).gates.some((g) => g.id === b))
  }
})

test('Relief revision preserves source samples and keeps the new passages and capitals open', () => {
  const w = 720,
    h = 360,
    base = new Float32Array(w * (h + 1)).fill(1.5)
  const at = (lon, lat) => Math.round((90 - lat) * 2) * w + Math.round((180 + lon) * 2)
  const field = revise({ w, h, base, values: base.slice(), cover: new Uint8Array(base.length) })
  assert.ok(base.every((v) => v === 1.5))
  assert.equal(field.cover[at(127, 71)], 3)
  assert.equal(field.cover[at(12, 4)], 4)
  assert.ok(field.values[at(123, -9.5)] < 0)
  assert.ok(field.values[at(110.5, 54)] > 3)
  for (const r of kingdoms) {
    const k = at(...r.center)
    assert.ok(field.values[k] > 0)
    assert.notEqual(field.cover[k], 3)
  }
})

test('Aaren includes both banks of the straits, eastern Thrace, the Aegean coast and eastern Anatolia', () => {
  for (const [x, z] of [
    [26.55, 41.68],
    [27.2, 42.08],
    [25.83, 40.16],
    [28.95, 41.01],
    [29.2, 40.8],
    [26.4, 40.14],
    [27.13, 38.42],
    [30.71, 36.9],
    [35.33, 37],
    [36.16, 36.2],
    [32.86, 39.93],
    [35.16, 42.02],
    [39.72, 41],
    [43.1, 40.6],
    [43.4, 38.5],
    [44.5, 37.5],
  ]) {
    assert.equal(territory(x, z), byId.get('tera').index, [x, z].join(','))
  }
  for (const [x, z] of [
    [23.7, 37.98],
    [23.32, 42.7],
    [25.6, 43.1],
  ])
    assert.equal(territory(x, z), byId.get('glaciera').index)
  for (const [x, z] of [
    [72.88, 19.1],
    [77.2, 28.6],
    [88.3, 22.58],
    [77.5, 8.15],
    [93.86, 6.85],
  ])
    assert.equal(territory(x, z), byId.get('suyin').index)
})

test('Boundaries meet their rivers and ridges on the rendered terrain', () => {
  const w = 1440,
    h = 720
  const at = (x, z) => Math.round((90 - z) * 4) * w + Math.round((180 + x) * 4)
  const values = new Float32Array(w * (h + 1)).fill(1.5)
  const cover = new Uint8Array(values.length)
  const { river } = revise({ w, h, values, cover })
  for (const [x, z, l, r] of [
    [68.4, 25.5, 2, 5],
    [70.6, 30, 2, 5],
    [44.4, 30.5, 0, 2],
    [48, 46, 3, 4],
  ]) {
    assert.equal(territory(x - 0.65, z), l)
    assert.equal(territory(x + 0.65, z), r)
    assert.ok(river[at(x, z)] > 0.5, [x, z].join(','))
  }
  for (const [x, z, l, r] of [
    [110.5, 54, 4, 10],
    [59.7, 60, 3, 4],
    [22, 6, 9, 1],
  ]) {
    assert.equal(territory(x - 0.65, z), l)
    assert.equal(territory(x + 0.65, z), r)
    assert.ok(values[at(x, z)] > 3)
  }
  assert.ok(values[at(-5.5, 35.75)] > 0)
  assert.equal(cover[at(84, 29.3)], 3)
  assert.ok(river[at(84.4, 25.4)] > 0.6)
  assert.equal(biomeAt(78, 11), 13)
  assert.equal(cover[at(78, 11)], 7)
})

function lakeTerrain() {
  // Sample the bundled atlas at the worker's mesh resolution. Only the
  // explicit water class is needed to reproduce the original channels.
  const data = readFileSync(new URL('../Globe/classes.rle', import.meta.url))
  const w = 2048,
    h = 1024,
    n = w * (h + 1)
  const values = new Float32Array(n).fill(1.5)
  const at = (x, z) => Math.round(((90 - z) * h) / 180) * w + Math.round(((180 + x) * w) / 360)
  let offset = 0
  for (let j = 0; j < h * 2; j++) {
    let i = 0
    while (i < w * 2) {
      const run = data.readUInt16LE(offset),
        end = (run >> 2) + 1
      offset += 2
      if ((run & 3) === 2 && j % 2 === 0) {
        const base = (j / 2) * w
        values.fill(-1, base + Math.ceil(i / 2), base + Math.ceil(end / 2))
      }
      i = end
    }
  }
  const zones = new Int8Array(n)
  return { ...revise({ w, h, values, zones, cover: new Uint8Array(n) }), at }
}

test('Sunda and the southern coast share a monarch, but retain separate ports and a navigable passage', () => {
  const realm = byId.get('sahul')
  assert.equal(byId.has('sunda'), false)
  assert.equal(realm.people, 'Talai')
  assert.equal(realm.seat, 'Pearl Stair')
  assert.equal(realm.places.find((p) => p.name === 'Luma').kind, 'city')
  assert.ok(realm.provinces.some((p) => p.id === 'sunda'))
  for (const [x, z] of [
    [111, 2],
    [146, -20],
    [123.7, -5.8],
    [121, -26],
  ])
    assert.equal(territory(x, z), realm.index)
})

test('Salt Mirror and the new catchments have dry divides and mountain-fed channels', () => {
  const { values, cover, lakes, river, at } = lakeTerrain()
  const ids = new Set()
  for (const [x, z] of [
    [137, -26],
    [-87, 44],
    [-82.8, 43.68],
    [-113, 40.4],
    [76, 46],
    [107, 53.4],
    [14.35, 14.1],
  ]) {
    const k = at(x, z)
    assert.ok(lakes[k] && !ids.has(lakes[k]), [x, z].join(','))
    assert.ok(values[k] < 0 && !cover[k])
    ids.add(lakes[k])
  }
  for (const [x, z] of [
    [141.1, -21.4],
    [142.2, -23],
    [131.7, -23.4],
    [-91, 34],
    [-62, -5],
    [114.3, 35.3],
    [27.2, -17.9],
  ])
    assert.ok(river[at(x, z)] > 0.55, [x, z].join(','))
  for (const [x, z] of [
    [128.4, -20.3],
    [-109.4, 41.4],
    [17.6, 19.6],
    [76.1, 42.7],
  ])
    assert.ok(values[at(x, z)] > 3, [x, z].join(','))
})

test('Gibraltar joins Iberia to Africa and all twelve mapped basins stay separate even across diagonals', () => {
  const { w, values, zones, cover, lakes, river, at } = lakeTerrain()
  for (const x of [-7.5, -6, -5]) {
    for (let z = 34; z <= 38; z += 0.25) assert.ok(values[at(x, z)] > 0, 'pass at ' + x + ',' + z)
  }
  assert.ok(values[at(31.2, 28)] > 0 && river[at(31.2, 28)] > 0.45)
  const seen = new Set()
  for (const [x, z] of [
    [16, 36],
    [35, 43],
    [51, 41],
    [38, 22],
    [100, 65],
    [137, -26],
    [-87, 44],
    [-82.8, 43.68],
    [-113, 40.4],
    [76, 46],
    [107, 53.4],
    [14.35, 14.1],
  ]) {
    const seed = at(x, z),
      id = lakes[seed]
    assert.ok(id && !seen.has(id))
    seen.add(id)
    const open = new Set([seed])
    for (const k of open) {
      assert.equal(lakes[k], id, 'water escapes at ' + k)
      assert.ok(values[k] < 0 && zones[k] === -1 && !cover[k])
      for (const d of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) if (values[k + d] <= 0) open.add(k + d)
    }
    assert.ok(open.size > (id <= 5 ? 150 : 100))
    assert.equal(
      open.size,
      lakes.reduce((count, n) => count + (n === id), 0),
      'one continuous body of water per lake',
    )
  }
  assert.ok(values[at(-20, 36)] < 0 && !lakes[at(-20, 36)])
})

test('Northern Lake has no islands and the entire south bank is dry from Turan to Gora', () => {
  const { w, values, cover, lakes, at } = lakeTerrain()
  // The new shore is a continuous strip from the steppe to the Aruk.
  // Every meridian crosses water exactly once, with ice above and dry land below.
  const northern = lakes[at(100, 65)]
  assert.ok(northern)
  let meridians = 0
  for (let i = 0; i < w; i++) {
    let first = -1,
      last = -1
    for (let k = i; k < values.length; k += w) {
      if (lakes[k] !== northern) continue
      if (first === -1) first = k
      else assert.equal(k, last + w, 'island on meridian ' + i)
      last = k
    }
    if (first === -1) continue
    meridians++
    assert.equal(cover[first - w], 3, 'missing ice on the north shore at ' + i)
    assert.ok(values[last + w] > 0 && cover[last + w] !== 3, 'frozen or submerged south bank at ' + i)
  }
  assert.ok((meridians * 360) / w > 60)
  assert.equal(lakes[at(75, 64)], northern)
  assert.equal(lakes[at(128, 64)], northern)
  assert.ok(lakes[at(100, 61)] === northern && cover[at(100, 75)] === 3 && northCut > 80)
  for (const name of ['torun', 'karsen'])
    for (const p of byId.get(name).places) {
      const k = at(p.x, p.z)
      assert.ok(values[k] > 0 && cover[k] !== 3, p.name)
    }
})

test('Province views frame their sites and have distinct architecture within the existing courts', () => {
  const styles = new Set()
  for (const r of kingdoms)
    for (const p of r.places.filter((p) => p.style)) {
      assert.equal(
        r.provinces.filter(({ bounds: [w, s, e, n] }) => p.x >= w && p.x <= e && p.z >= s && p.z <= n).length,
        1,
      )
      const b = new Batch(371)
      provincialModel(b, p.style)
      assert.ok(b.pos.length > 1200 && b.pos.every(Number.isFinite))
      styles.add(p.style)
    }
  assert.equal(styles.size, 6)
})

test('Kemi desert extends from the Atlantic to Rava and the Aren border above the Edi and Aksari', () => {
  const w = 720,
    h = 360
  const at = (x, z) => (90 - z) * 2 * w + (x + 180) * 2
  const values = new Float32Array(w * (h + 1)).fill(1.5)
  const field = revise({ w, h, values, cover: new Uint8Array(values.length) })
  for (const [x, z, id] of [
    [-13, 22, 0],
    [12, 21, 0],
    [37, 20, 0],
    [53, 20, 0],
    [44, 30, 0],
    [45, 31, 2],
    [-12, 9, 9],
    [17, -6, 9],
    [21, 6, 9],
    [22, 9, 1],
    [38, 6, 1],
    [16, -14, 1],
    [20, -26, 1],
    [46, -19, 1],
    [57.5, -20, 1],
    [54.5, -5, 1],
    [61, -10, 1],
    [62, -12, 1],
    [60, -16, 1],
  ]) {
    assert.equal(territory(x, z), id, [x, z].join(','))
  }
  assert.equal(territory(32, 13.5), 0)
  assert.equal(territory(32, 12), 1)
  assert.ok(field.river[at(32, 13)] > 0.5)
  assert.ok(values[at(42, 12.5)] > 3)
  for (const [x, z] of [
    [-12, 22],
    [10, 23],
    [25, 24],
  ])
    assert.equal(field.cover[at(x, z)], 2)
})

test('Unclaimed ice covers the western flank, the polar land bridge, both southern islands and the Talai coast', () => {
  const w = 720,
    h = 360,
    n = w * (h + 1)
  const at = (x, z) => (90 - z) * 2 * w + (x + 180) * 2
  const values = new Float32Array(n).fill(1.5)
  // Even a completely fragmented source coast must produce continuous rows.
  for (let z = -40; z >= -65; z -= 0.5) {
    for (let x = -90; x <= -25; x += 0.5) if (x % 2 !== 0) values[at(x, z)] = -2
  }
  const zones = new Int8Array(n).fill(8)
  const { cover, river } = revise({ w, h, values, zones, cover: new Uint8Array(n) })
  assert.ok(cover.every((c, k) => c !== 3 || (zones[k] === -1 && !river[k])))
  assert.equal(palette[3][3], 0)
  let previous
  for (let z = -43.5; z >= -63; z -= 0.5) {
    const row = []
    for (let x = -90; x <= -25; x += 0.5) {
      const k = at(x, z)
      if (values[k] <= 0) continue
      assert.equal(cover[k], 3)
      assert.equal(territory(x, z), -1)
      row.push(x)
    }
    assert.ok(row.length >= 12)
    assert.equal(row.length, (row.at(-1) - row[0]) * 2 + 1, 'unbroken at ' + z)
    if (previous) assert.ok(previous.some((x) => row.includes(x)))
    previous = row
  }
  for (const [x, z] of [
    [-74, -17],
    [-66.5, -17],
    [-68, -64],
    [-60, -78],
    [74, -49],
    [83, -55],
    [175, -35],
    [168, -47],
    [146, -42],
    [143, -36],
    [119, -34],
    [-92, 50],
    [-77, 48],
    [18, 60],
  ]) {
    assert.equal(territory(x, z), -1)
    assert.equal(cover[at(x, z)], 3, [x, z].join(','))
  }
  for (const [x, z] of [
    [-65.5, -17],
    [-67, -38],
    [145, -30],
  ])
    assert.notEqual(cover[at(x, z)], 3)
  for (const [x, z] of [
    [-66, 0],
    [111, 2],
  ])
    assert.equal(cover[at(x, z)], 4)
  assert.equal(treeType(4, 0.2), 'palm')
  for (let z = -25; z >= -55; z -= 0.5)
    for (let x = -80; x <= -40; x += 0.5) {
      const c = cover[at(x, z)]
      assert.ok([0, 3, 8, 9].includes(c))
      assert.notEqual(treeType(c, 0), 'palm')
    }
})

test('A continuous dry isthmus joins the Americas across the Darien ridge', () => {
  const w = 720,
    h = 360
  const at = (x, z) => (90 - z) * 2 * w + (x + 180) * 2
  const values = new Float32Array(w * (h + 1)).fill(-2)
  const { cover } = revise({ w, h, values, cover: new Uint8Array(values.length) })
  const seen = new Set([at(-96, 17.5)])
  for (const k of seen)
    for (const d of [1, -1, w, -w]) {
      const i = k + d
      if (values[i] > 0 && cover[i] !== 3) seen.add(i)
    }
  assert.ok(seen.has(at(-75.5, 7.5)))
  assert.equal(territory(-84, 10), 7)
  assert.equal(territory(-77, 7), 8)
  assert.ok(values[at(-81, 5)] < 0 && values[at(-81, 13)] < 0)
})

test('Open Arctic channels and the old Beringian crossing freeze into a continuous unclaimed sheet', () => {
  const w = 720,
    h = 360,
    n = w * (h + 1)
  const at = (x, z) => (90 - z) * 2 * w + (x + 180) * 2
  // Alternate seabed, coastal shelf and high ground to force potential gaps.
  const values = Float32Array.from({ length: n }, (_, k) => [-3, 1, 7, 0][(k + Math.floor(k / w)) % 4])
  const zones = new Int8Array(n).fill(7)
  const { cover, river } = revise({ w, h, values, zones, cover: new Uint8Array(n) })
  for (let i = 0; i < w; i++) {
    const x = i / 2 - 180
    let pastEdge = false
    assert.equal(values[i], values[0], 'pole height at ' + x)
    for (let z = 90; z >= 45; z -= 0.5) {
      const k = at(x, z)
      if (z >= 65) assert.equal(cover[k], 3)
      if (cover[k] !== 3) {
        pastEdge = true
        continue
      }
      assert.ok(!pastEdge, 'gap along meridian ' + x + ' above ' + z)
      assert.ok(values[k] > 0 && zones[k] === -1 && !river[k])
    }
  }
  for (const [x, z] of [
    [-165, 63],
    [-151, 68],
    [169, 61],
    [157, 51.5],
    [95, 70],
    [123, 68],
    [-56, 60],
    [-44, 50],
    [-33, 62],
    [-9, 66],
    [2, 62],
    [37, 58],
    [47, 59],
  ]) {
    assert.equal(cover[at(x, z)], 3, [x, z].join(','))
    assert.equal(territory(x, z), -1)
  }
  const nareth = byId.get('nareth')
  assert.deepEqual(
    nareth.places.filter((p) => p.kind === 'city').map((p) => p.name),
    ['Leth', 'Vosk'],
  )
  for (const r of [nareth, byId.get('glaciera'), byId.get('torun'), byId.get('karsen')]) {
    for (const p of r.places) assert.ok(sheetDepth(p.x, p.z) < 0, p.name)
  }
  for (let z = 50; z <= 90; z += 0.5) assert.equal(sheetDepth(-180, z), sheetDepth(180, z))
})

test('The near-square Aren chart keeps Vara central, sunrise below and every place in the frame', () => {
  const seat = (id) => project(...byId.get(id).center)
  assert.deepEqual(seat('tera'), vara)
  // Cropping more ice from the north than the south offsets the court.
  // Keep the entire Orren realm in the central third of the paper.
  for (const p of byId.get('tera').places) {
    const [x, y] = project(p.x, p.z)
    assert.ok(Math.abs(x - width / 2) < width / 6 && Math.abs(y - height / 2) < height / 6, p.name)
  }
  assert.ok(width < height && width / height >= 0.85)
  assert.equal(width - right, left)
  assert.equal(height - bottom, top)
  for (const y of [top, bottom]) {
    assert.deepEqual(unproject(left, y), [seam, southCut])
    assert.deepEqual(unproject(right, y), [seam, northCut])
    assert.equal(unproject(left - 1, y), null)
    assert.equal(unproject(right + 1, y), null)
  }
  assert.equal(unproject(width / 2, top - 1), null)
  assert.equal(unproject(width / 2, bottom + 1), null)
  const [mirruX, mirruY] = seat('sahul')
  const [arukX, arukY] = seat('karsen')
  assert.ok(mirruX < width / 2 && mirruY > height / 2)
  assert.ok(arukX > width / 2 && arukY > height / 2)
  assert.ok(seat('nareth')[1] < seat('glaciera')[1] && seat('glaciera')[1] < height / 2)
  for (const r of kingdoms)
    for (const p of r.places) {
      const [x, y] = project(p.x, p.z)
      assert.ok(Math.min(x - left, right - x, y - top, bottom - y) > 45, p.name)
      const [lon, lat] = unproject(x, y)
      assert.ok(Math.abs(lon - p.x) < 1e-4, p.name)
      assert.ok(Math.abs(lat - p.z) < 1e-4, p.name)
    }
})

test('North up turns every site 90 degrees with no change in distances or scale', () => {
  const page = layout(true)
  assert.equal(page.width, height)
  assert.equal(page.height, width)
  assert.deepEqual(page.onPage(right, top), [top, left])
  assert.deepEqual(page.onPage(left, bottom), [bottom, right])
  for (const r of kingdoms)
    for (const p of r.places) {
      const survey = project(p.x, p.z)
      const [x, y] = page.onPage(...survey)
      assert.deepEqual(layout(false).onPage(...survey), survey)
      assert.ok(Math.abs(x - survey[1]) < 1e-6 && Math.abs(y - (width - survey[0])) < 1e-6, p.name)
      const [a, b] = page.onSurvey(x, y)
      assert.ok(Math.hypot(a - survey[0], b - survey[1]) < 1e-6, p.name)
    }
})

test('The ice margins leave room for the northern lake and southern coast', () => {
  // Measure the strips at typical coastal latitudes, clear of the bridge and lake.
  const south = project(0, -67)[0] - left
  const north = right - project(0, 54)[0]
  assert.ok(south > 90 && south < 112)
  assert.ok(north < 381)
  assert.ok(right - project(100, 72)[0] > 45)
})

test('The continental survey stays flat and the two ice margins span the sheet', () => {
  for (let lon = seam + 1; lon < seam + 360; lon += 2) {
    const [, row] = project(lon, 32)
    let previous = -Infinity
    for (let z = southCut; z <= northCut; z++) {
      const [x, y] = project(lon, z)
      assert.equal(y, row)
      assert.ok(x > previous)
      previous = x
      assert.equal(x, project(0, z)[0])
      if (z === southCut || z === northCut) {
        assert.equal(x, z === southCut ? left : right)
        const wrapped = lon > 180 ? lon - 360 : lon
        assert.ok(sheetDepth(wrapped, z) > 0)
        assert.equal(territory(wrapped, z), -1)
      }
    }
  }
  // The old strip magnified a short northbound journey across Anatolia
  // several times over relative to the same arc south of the court.
  const length = (lon, z) => project(lon, z + 5)[0] - project(lon, z)[0]
  assert.ok(length(54, 39) < 1.65 * length(54, 4))
  for (const [lon, z] of [
    [54, 32],
    [-60, -12],
    [113, 3],
    [136, -23],
    [100, 39],
    [3, 12],
    [-95, 39],
  ]) {
    const [x, y] = project(lon, z)
    const [i, j] = project(lon + 1, z)
    const localAspect =
      ((project(lon, z + 1)[0] - x) * Math.cos((z * Math.PI) / 180)) / Math.hypot(i - x, j - y)
    assert.ok(localAspect > 0.7 && localAspect < 1.65, [lon, z, localAspect].join(','))
    assert.ok(Math.abs(latitude(x) - z) < 1e-4)
  }
})

test('Itza gains a cold river plain while the Siberian ice lobes descend between the northern towns', () => {
  const w = 720,
    h = 360,
    n = w * (h + 1)
  const at = (x, z) => (90 - z) * 2 * w + (x + 180) * 2
  const values = new Float32Array(n).fill(1.5)
  const { cover } = revise({ w, h, values, cover: new Uint8Array(n) })
  // The old climate grid has permanent ice at the St Lawrence. Its old
  // footprint must now be open both in the ground cover and on the map.
  assert.equal(biomeAt(-77, 45), 28)
  // The separate Altai glaciers must survive the North American retreat.
  assert.ok(sheetDepth(86, 50) < 0)
  assert.equal(cover[at(86, 50)], 3)
  assert.equal(territory(86, 50), -1)
  for (const [x, z] of [
    [-112, 46],
    [-92, 45],
    [-77, 45],
    [-65, 43],
  ]) {
    assert.ok(sheetDepth(x, z) < 0)
    assert.equal(territory(x, z), byId.get('nareth').index)
    assert.notEqual(cover[at(x, z)], 3)
  }
  for (const [x, z] of [
    [67, 61],
    [86, 61],
    [100, 60],
    [121, 61],
    [138, 60],
  ]) {
    assert.ok(iceDistance(x, z) < 0 && sheetDepth(x, z) > 0)
    assert.equal(territory(x, z), -1)
    assert.equal(cover[at(x, z)], 3)
  }
})

test('Both sides of the rectangular sheet stay in unbroken ice even over gaps in the source relief', () => {
  const w = 720,
    h = 360,
    n = w * (h + 1)
  const values = new Float32Array(n).fill(-3)
  const { cover } = revise({ w, h, values, cover: new Uint8Array(n) })
  for (let j = 0; j <= h; j++) {
    const z = 90 - j / 2
    if (z < southCut || z > northCut) continue
    if (Math.min(z - southCut, northCut - z) > 2) continue
    for (let i = 0; i < w; i++) {
      const k = j * w + i
      assert.ok(values[k] > 0 && cover[k] === 3, 'polar margin at ' + [i / 2 - 180, z])
    }
  }
})
