import test from 'node:test'
import assert from 'node:assert/strict'
import { roads, riverSpans, roadTime, gridValue, gradeRoads } from '../studio/roads.js'
import { roadInk, roadBridges, bridgeView, clearApproaches } from '../studio/road-art.js'
import { roadSpot } from '../studio/road-guide.js'
import { routeSurvey } from '../studio/globe-terrain.js'
import { MeshBasicMaterial } from '../studio/vendor/three.module.min.js'

test('road times use the full journey, daily rest, latitude and a high-pass penalty', () => {
  const a = { x: 0, z: 0, y: 1 }
  const b = { x: 0, z: 1, y: 1 }
  const c = { x: 1, z: 1, y: 1 }
  assert.deepEqual(roadTime([a, b]), { km: 111, foot: 4, horse: 2 })
  assert.deepEqual(roadTime([a, b, c]), { km: 222, foot: 8, horse: 4 })
  assert.deepEqual(roadTime([c, b, a]), roadTime([a, b, c]))
  assert.deepEqual(roadTime([a, b].map((p) => ({ ...p, y: 7 }))), { km: 111, foot: 6, horse: 3 })
  assert.deepEqual(roadTime([b, c].map((p) => ({ ...p, z: 60 }))), { km: 56, foot: 2, horse: 1 })
})

test('land networks add direct links between towns while respecting diagonal water barriers', () => {
  const w = 36
  const values = new Float32Array(w * w).fill(1)
  const sites = [
    [3, 5],
    [28, 4],
    [10, 18],
    [32, 29],
  ].map(([x, z], i) => ({ x, z, name: 'Town ' + i }))
  const at = (x, z) => z * w + x
  for (let j = 0; j < w; j++) values[at(35 - j, j)] = -2
  const map = { w, sites, at, values }
  const mask = roads(map, ['Town 1', 'Town 0'])
  assert.deepEqual(
    map.roads.filter((r) => r.royal).map((r) => r.name),
    ['Town 1 – Town 0'],
  )
  assert.equal(map.roads.length, 3)
  assert.ok(map.roads.every((r) => r.to !== 3 && r.from !== 3))
  assert.ok(mask.every((weight, k) => !weight || values[k] > 0))
  assert.ok(map.roads.every((r) => r.points.every((p) => p.y > 0)))
})

test('bridge detection joins two banks and skips shallow shoulders and partial crossings', () => {
  const samples = [0.8, 0.6, 0.1, 0.46, 0.2, 0.7, 0.99, 0.51, 0.3, 0.8, 0.1, 0.75]
  assert.deepEqual(
    riverSpans(samples, (v) => v),
    [
      [4, 8],
      [8, 10],
    ],
  )
  // Terrain triangles meet along the rising diagonal of the projected grid.
  assert.equal(gridValue([0, 1, 1, 0], 2, 0.5, 0.5), 1)
  assert.equal(gridValue([0, 1, 1, 0], 2, 0.75, 0.75), 0.5)
})

test('one geographic survey drives regional travel times and bridge models on both banks', () => {
  const w = 96,
    h = 48
  const values = new Float32Array(w * (h + 1)).fill(1)
  const zones = new Int8Array(values.length)
  const river = Float32Array.from(values, (_, k) => (k % w === w / 2 ? 1 : 0))
  const places = [
    { x: -30, z: 0, name: 'West' },
    { x: 30, z: 0, name: 'East' },
  ]
  const realm = { index: 0, places, slug: 'edo', cloth: '#ce8812' }
  const book = new Map()
  const field = { w, h, values, zones, river }
  routeSurvey(field, [realm], book)
  const survey = book.get(realm.slug)
  const map = {
    table: true,
    w,
    h: w,
    span: w,
    values: new Float32Array(w * (w + 1)).fill(1),
    river: Float32Array.from({ length: w * (w + 1) }, (_, k) => (k % w === w / 2 ? 1 : 0)),
    project: (x, z) => ({ x: (x * w) / 360, z: (-z * w) / 360 }),
    sites: [
      { x: -9, z: 0, name: 'West' },
      { x: 10, z: 0, name: 'East' },
    ],
    at: (x, z) => Math.round(x + w / 2) + w * Math.round(z + w / 2),
  }
  map.reliefHeight = map.values
  roads(map, null, survey)
  const [road] = map.roads
  assert.equal(road.km, survey[0].km)
  assert.equal(road.horse, survey[0].horse)
  assert.equal(road.foot, survey[0].foot)
  assert.equal(road.points[0].x, -9)
  assert.ok(Math.abs(road.points.at(-1).x - 10) < 1e-6)
  const mat = new MeshBasicMaterial()
  for (const [slug, style] of [
    ['edo', 'Rope'],
    ['kemet', 'Stone'],
    ['gora', 'Timber'],
  ]) {
    const model = roadBridges(map, { ...realm, slug }, map.roads, mat)
    assert.equal(road.bridges.length, 1)
    assert.equal(road.bridges[0].style, style)
    assert.ok(model.geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(Object.values(bridgeView(map, road.bridges[0])).every(Number.isFinite))
    model.geometry.dispose()
  }
  const globe = roadBridges(field, realm, survey, mat)
  assert.equal(survey[0].bridges.length, 1)
  assert.ok(globe.geometry.attributes.position.array.every(Number.isFinite))
  globe.geometry.dispose()
  mat.dispose()
  const fertility = new Float32Array(map.values.length).fill(1)
  clearApproaches(map, fertility)
  assert.equal(fertility[map.at(0, 0)], 0)
  assert.equal(fertility[map.at(0, 20)], 1)
  const ink = roadInk(map, map.roads)
  const pixels = ink.texture.image.data
  const center = 2 * (w * 2 + w * 4 * w * 2)
  assert.ok(pixels[center] > 180)
  assert.equal(pixels[center + 1], 0)
  ink.draw(road)
  assert.ok(pixels[center + 1] > 180)
  assert.equal(pixels[center], 0)
  ink.texture.dispose()
})

test('a hillside gets a level roadbed without changing the source survey, hills or water', () => {
  const w = 64
  const values = Float32Array.from({ length: w * w }, (_, k) => (Math.floor(k / w) < 32 ? 7 : 1))
  const at = (x, z) => (z + 32) * w + x + 32
  const points = Array.from({ length: 17 }, (_, i) => ({ x: (i - 8) / 4, y: 1, z: 0 }))
  values[at(2, -1)] = -1
  const reliefHeight = values.slice()
  gradeRoads({
    w,
    span: 16,
    values,
    reliefHeight,
    sites: [],
    edges: new Float32Array(w * w),
    roads: [{ points }],
  })
  assert.equal(values[at(0, -1)], 7)
  assert.equal(reliefHeight[at(0, -1)], 1)
  assert.equal(reliefHeight[at(2, -1)], -1)
  assert.equal(reliefHeight[at(0, -10)], 7)
})

test('time badges slide to a clear bend and yield when the view is crowded', () => {
  const bounds = { right: 410, bottom: 380 }
  const points = Array.from({ length: 39 }, (_, i) => ({ x: (i + 1) * 10, y: 210 }))
  const normal = roadSpot({ points }, [], bounds)
  assert.equal(normal.x, 200)
  const moved = roadSpot({ points }, [[180, 220, 180, 230]], bounds)
  assert.ok(moved.box[1] < 180 || moved.box[0] > 220)
  assert.equal(roadSpot({ points }, [[0, 410, 0, 380]], bounds), undefined)
  assert.equal(roadSpot({ points: points.slice(10, 21) }, [], bounds), undefined)
})
