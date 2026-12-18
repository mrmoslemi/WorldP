import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { animals, people, figure, profile, portrait } from '../studio/figures.js'
import { Batch } from '../studio/mesh.js'
import { landscape } from '../studio/land.js'
import { validate } from '../studio/store.js'
import { fresh, templates, item, switchRegion, landscapes } from '../studio/world.js'
import { buildModel } from '../studio/valley.js'

import { Vector3 } from '../studio/vendor/three.module.min.js'
import {
  frameAt,
  geographic,
  localPoint,
  normalAt,
  prepareWorld,
  projectItem,
  shiftPath,
  stamp,
  wholeWorld,
  wrap,
} from '../studio/geography.js'

function finite(batch) {
  assert.ok(batch.pos.length > 0 && batch.indices.length > 0)
  for (const a of [batch.pos, batch.col, batch.norm]) {
    assert.equal(a.length, batch.pos.length)
    assert.ok(a.every(Number.isFinite))
  }
  assert.ok(batch.indices.every((i) => i >= 0 && i < batch.pos.length / 3))
}

test('All cast and creature templates have geometry and an illustration', () => {
  assert.equal(people.length, 23)
  assert.equal(animals.length, 13)
  for (const name of [...people, ...animals]) {
    const p = profile(name),
      b = new Batch()
    figure(b, p)
    finite(b)
    assert.ok(existsSync(new URL('../' + portrait(p), import.meta.url)))
  }
})
test('Every 3D building and nature template has valid geometry', () => {
  for (const category of ['Cities', 'Places', 'Nature'])
    for (const [model] of templates[category]) {
      if (model === 'marker') continue
      const b = new Batch(371)
      buildModel(b, item(category, model, null, 0, 0), () => 0)
      finite(b)
    }
})
test('Editing one region leaves the others intact across export and switching', () => {
  const first = fresh(),
    second = { version: 1, biome: 'flat', year: '81,000 AF', name: 'Azer', items: [], marks: [] }
  const moved = switchRegion(first, null, second)
  moved.items.push(item('Places', 'house', 'Workshop', 4, 1))
  const parsed = validate(JSON.parse(JSON.stringify(moved)))
  const back = switchRegion(parsed, 0)
  assert.deepEqual(back.items, first.items)
  assert.equal(back.regions[0].items[0].name, 'Workshop')
  assert.equal(switchRegion(back, 0).items[0].x, 4)
})
test('Malformed imports are rejected, including inactive regions', () => {
  const first = fresh()
  first.items.push({ ...first.items[0] })
  assert.throws(() => validate(first))
  assert.throws(() => validate({ ...fresh(), regions: [{ ...fresh(), items: null }] }))
  assert.throws(() => validate({ ...fresh(), biome: 'unknown' }))
})
test('All landscape presets accept brush edits and recover original heights', () => {
  const terrain = landscape()
  for (const name of Object.keys(landscapes)) {
    terrain.region(name)
    terrain.refresh([])
    const h = terrain.height(0, 0)
    assert.ok(Number.isFinite(h))
    const mark = { tool: 'raise', r: 4, strength: 1, x: 0, z: 0, level: h }
    const before = terrain.mesh.geometry.attributes.position.version
    terrain.refresh([mark])
    assert.ok(terrain.height(0, 0) > h)
    terrain.refresh([])
    assert.equal(terrain.height(0, 0), h)
    assert.ok(terrain.mesh.geometry.attributes.position.version > before)
  }
})

test('Miniatures stand upright and longitude round trips across both hemispheres', () => {
  for (const [lon, lat] of [
    [0, 0],
    [179.9, 65],
    [-180, -80],
    [60, 90],
    [20, -90],
    [-57, 14],
  ]) {
    const normal = normalAt(lon, lat)
    const frame = frameAt(lon, lat)
    assert.ok(new Vector3(0, 1, 0).applyQuaternion(frame).distanceTo(normal) < 1e-10)
    assert.ok(new Vector3(1, 0, 0).applyQuaternion(frame).distanceTo(normalAt(lon + 90, 0)) < 1e-10)
    const p = geographic(normal.multiplyScalar(117))
    assert.ok(Math.abs(lat - p.z) < 1e-6)
    if (Math.abs(lat) < 90) assert.ok(Math.abs(wrap(lon - p.x)) < 1e-8)
  }
  assert.ok(localPoint([179, 0], 4, 0).x < -178)
  assert.ok(localPoint([10, 8], 0, 4).z < 8)
})

test('Relocating a road near the date line preserves its spherical length', () => {
  const path = [
    [179, 14],
    [-175, 20],
    [-165, 22],
  ]
  const result = shiftPath(path, { x: 179, z: 14 }, { x: -30, z: 84 })
  const length = (points) => normalAt(...points[0]).angleTo(normalAt(...points[1]))
  assert.ok(Math.abs(length(path) - length(result)) < 1e-8)
  assert.ok(Math.abs(result[0][0] + 30) < 1e-8)
  assert.ok(Math.abs(result[0][1] - 84) < 1e-8)
  for (const [x, z] of result) assert.ok(Math.abs(x) <= 180 && Math.abs(z) <= 90)
})

test('Terrain brushes cross the date line and cap both poles, and restore the original atlas', () => {
  const w = 360,
    h = 180,
    base = new Float32Array(w * (h + 1)),
    native = new Uint8Array(base.length)
  const field = { w, h, base, native, values: base.slice(), cover: native.slice() }
  const mark = { x: 179, z: 0, tool: 'raise', r: 6, strength: 1, level: 0 }
  const at = (x, z) => field.values[(90 - z) * w + 180 + x]
  stamp(field, mark)
  assert.ok(at(-179, 0) > 0)
  assert.equal(at(-179, 0), at(177, 0))
  assert.equal(at(0, 0), 0)
  stamp(field, { ...mark, tool: 'snow' })
  stamp(field, { ...mark, tool: 'restore' })
  assert.equal(at(-179, 0), 0)
  assert.equal(field.cover[90 * w + 1], 0)
  for (const z of [-90, 90]) {
    stamp(field, { ...mark, z })
    for (let i = -180; i < 180; i++) assert.equal(at(i, z), at(0, z))
    assert.ok(at(0, z) > 0)
  }
  assert.ok(base.every((v) => v === 0))
  assert.ok(native.every((v) => v === 0))
})

test('Opening an older file keeps local positions and links global edits across region changes', () => {
  const old = fresh(),
    original = structuredClone(old.items)
  const first = prepareWorld(validate(old))
  for (const [i, e] of first.items.entries()) {
    assert.equal(e.x, original[i].x)
    assert.equal(e.z, original[i].z)
    assert.deepEqual(e.points, original[i].points)
  }
  const capital = first.items.find((e) => e.name === 'Fossara')
  capital.pin = [-137, 42]
  assert.equal(projectItem(capital, first).x, -137)
  first.planet.magnification = 1.6
  const next = switchRegion(first, null, {
    version: 1,
    anchor: [110, 35],
    biome: 'flat',
    year: '81,000 AF',
    name: 'Port',
    items: [item('Places', 'house', 'Inn', 0, 0)],
    marks: [],
  })
  const roundTrip = prepareWorld(validate(JSON.parse(JSON.stringify(next))))
  assert.deepEqual(roundTrip.planet, first.planet)
  const mapped = wholeWorld(roundTrip).items
  assert.equal(mapped.find((e) => e.name === 'Inn').x, 110)
  assert.equal(mapped.find((e) => e.id === capital.id).z, 42)
  assert.deepEqual(switchRegion(roundTrip, 0).items, first.items)
  assert.equal(mapped.length, first.items.length + first.planet.items.length + 1)
})

test('Globe imports reject invalid coordinates, scale and cross-region ID collisions', () => {
  for (const mutate of [
    (d) => (d.planet.magnification = 0),
    (d) => (d.planet.items[0].z = 92),
    (d) => (d.items[0].pin = [0, 95]),
    (d) =>
      (d.items.find((e) => e.points).globePath = [
        [0, 0],
        [181, 0],
      ]),
    (d) => (d.planet.items[0].id = d.items[0].id),
    (d) => (d.planet.marks[0].z = -95),
    (d) => (d.anchor = [5, -94]),
  ]) {
    const data = prepareWorld(fresh())
    mutate(data)
    assert.throws(() => validate(data))
  }
})

import { realms, realmById, territory, resident } from '../studio/realms.js'
import { homeOf, prepareRealms, regionRealm } from '../studio/settlements.js'

test('Eleven distinct founding peoples, three realms in Africa and the Aksari at the Cape', () => {
  assert.equal(realms.length, 11)
  for (const key of ['id', 'name', 'species', 'people', 'house', 'guide'])
    assert.equal(new Set(realms.map((r) => r[key])).size, 11)
  for (const r of realms) for (const p of [r.center, r.person, r.look]) assert.equal(territory(...p), r.index)
  for (const lat of [-33, -28, -23, -17]) {
    const ids = new Set()
    for (let lon = 17; lon <= 32; lon += 0.5) ids.add(realms[territory(lon, lat)].id)
    assert.deepEqual([...ids], ['azer'])
  }
  for (const [x, z, id] of [
    [6, 8, 'silva'],
    [17, -6, 'silva'],
    [111, 0, 'sahul'],
    [133, 51, 'karsen'],
    [52, 32, 'tera'],
    [105, 31, 'suyin'],
    [84, 55, 'torun'],
    [128, -24, 'sahul'],
    [10, 50, 'glaciera'],
    [-121, 40, 'nareth'],
    [-54, -11, 'oraya'],
  ])
    assert.equal(realms[territory(x, z)].id, id)
  assert.equal(territory(23, -81), -1)
})
test('Each people has a valid model, and the Talai and Turi have distinctive stature', () => {
  const heights = {}
  for (const r of realms) {
    const b = new Batch()
    figure(b, resident(r))
    finite(b)
    heights[r.id] = b.pos.reduce((max, v, i) => (i % 3 === 1 ? Math.max(max, v) : max), 0)
  }
  assert.ok(heights.sahul < heights.aurelia * 0.7)
  assert.ok(heights.torun > heights.sahul * 2)
  assert.ok(existsSync(new URL('../studio/dynasties.png', import.meta.url)))
})
test('The original nine saved scenes migrate once, survive all scene switches and retain previous work and IDs', () => {
  const old = prepareWorld(fresh())
  old.items[0].notes = 'Original draft'
  const ids = wholeWorld(old).items.map((e) => e.id)
  const count = old.planet.marks.length
  let w = prepareRealms(old)
  assert.equal(w.regions.length, 8)
  const serialized = JSON.stringify(w)
  assert.equal(JSON.stringify(prepareRealms(validate(JSON.parse(serialized)))), serialized)
  for (const r of realms.slice(0, 9)) {
    const target = homeOf(w, r)
    if (target !== w) w = switchRegion(w, w.regions.indexOf(target))
    assert.equal(regionRealm(w).id, r.id)
    assert.ok(w.items.some((e) => e.lineage === r.id))
    assert.ok(w.items.some((e) => e.name === r.seat))
    validate(w)
  }
  const all = wholeWorld(w)
  for (const id of ids) assert.equal(all.items.filter((e) => e.id === id).length, 1)
  assert.equal(all.items.find((e) => e.name === 'Fossara').notes, 'Original draft')
  assert.equal(w.planet.marks.length, count)
  assert.equal(all.items.find((e) => e.name === 'Zuran').lineage, 'tera')
  assert.equal(regionRealm({ parentRealm: 'azer', anchor: [100, 30] }), realmById.get('azer'))
})
test('Border paint affects only land and can be restored without touching elevation or cover', () => {
  const w = 360,
    h = 180,
    values = new Float32Array(w * (h + 1)).fill(1),
    origin = new Int8Array(values.length)
  const k = 90 * w + 180
  values[k + 1] = -2
  const field = { w, h, values, origin, zones: origin.slice(), cover: new Uint8Array(values.length) }
  const mark = { tool: 'border', x: 0, z: 0, r: 6, strength: 1, level: 0, realm: 'azer' }
  stamp(field, mark)
  assert.equal(field.zones[k], 1)
  assert.equal(field.zones[k + 1], 0)
  assert.equal(values[k], 1)
  assert.equal(field.cover[k], 0)
  stamp(field, { ...mark, realm: 'restore' })
  assert.deepEqual(field.zones, origin)
  const d = prepareRealms(prepareWorld(fresh()))
  d.planet.marks.push(mark)
  validate(d)
  mark.realm = 'unknown'
  assert.throws(() => validate(d))
})
