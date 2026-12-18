import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from '../studio/vendor/three.module.min.js'
import { terrainGrid } from '../studio/terrain-grid.js'
import {
  openPassages,
  passagePoints,
  passages,
  ports,
  sailingRoutes,
  sailingTime,
  voyages,
} from '../studio/sailing.js'
import { timePosition } from '../studio/voyage-labels.js'
import { globeNames } from '../studio/lettering.js'
import { geographic, normalAt, rad } from '../studio/geography.js'
import { globeSites, kingdoms } from '../studio/atlas-data.js'
import { destination } from '../studio/navigation.js'
import {
  views,
  detailAt,
  scrollStep,
  dragGlobe,
  interpolateView,
  orbitFrame,
  zoomGlobe,
} from '../studio/globe-view.js'
import {
  overviewIndex,
  routeSurvey,
  terrainLevels,
  mountainView,
  forestView,
} from '../studio/globe-terrain.js'

const base = { lon: 18, lat: 3, bearing: 0, tilt: 0, zoom: 1, pitch: 57, yaw: 0, x: 0, z: 0 }
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} differs from ${b}`)
const project = (view, point) => {
  const { outward, up, eye } = orbitFrame(view)
  const right = up.clone().cross(eye)
  return [point.dot(right) * 100 * view.zoom, (outward.dot(up) - point.dot(up)) * 100 * view.zoom]
}

test('world, realms, cities, landmarks and routes emerge on the way in and recede on the way out', () => {
  const steps = [0.6, 1, 2, 4, 11]
  const levels = steps.map(detailAt)
  assert.deepEqual(
    levels.map((v) => v.level),
    ['World', 'Realms', 'Cities', 'Landmarks', 'Routes'],
  )
  assert.deepEqual(
    levels.map((v) => v.stride),
    [4, 4, 2, 1, 1],
  )
  for (let i = 1; i < levels.length; i++) {
    for (const key of ['cities', 'landmarks', 'detail', 'relief', 'forest', 'water', 'roads'])
      assert.ok(levels[i][key] >= levels[i - 1][key])
    if (i > 1) assert.ok(levels[i].court <= levels[i - 1].court)
  }
  assert.ok(levels[0].court < 0.1)
  assert.equal(levels[0].forest + levels[0].water + levels[0].roads, 0)
  const nearest = zoomGlobe(base, 100)
  assert.equal(nearest.zoom, 11)
  assert.equal(zoomGlobe({ ...nearest, tilt: 60 }, 0.001).tilt, 0)
  assert.equal(zoomGlobe(nearest, 0.001).zoom, 0.6)
})

test('orbiting keeps the focus centered and zoom anchors the pointer under rotation and tilt', () => {
  for (const tilt of [0, 30, 60])
    for (const bearing of [-130, 0, 45, 165]) {
      const before = { ...base, lon: 178, lat: 26, zoom: 3, bearing, tilt }
      const point = normalAt(-176, 29)
      const { up, eye } = orbitFrame(before)
      close(up.dot(eye), 0)
      close(eye.length(), 1)
      close(up.length(), 1)
      project(before, normalAt(before.lon, before.lat)).forEach((v) => close(v, 0))
      const [x, y] = project(before, point)
      for (const factor of [2, 0.6]) {
        const after = zoomGlobe(before, factor, x, y, 100 * before.zoom)
        const [a, b] = project(after, point)
        close(a, x)
        close(b, y)
      }
    }
})

test('polar motion clamps latitude, and flights take the short way past the date line', () => {
  const north = dragGlobe(base, 100000, 1000, 100)
  assert.equal(north.lat, 90)
  assert.ok(north.lon >= -180 && north.lon < 180)
  const mid = interpolateView({ ...base, lon: 175, bearing: 177 }, { ...base, lon: -175, bearing: -177 }, 0.5)
  assert.ok(Math.abs(mid.lon) > 175)
  assert.ok(Math.abs(mid.bearing) > 177)
  const overSpace = zoomGlobe(base, 2, 190, 0, 100)
  assert.equal(overSpace.lon, base.lon)
  assert.equal(overSpace.lat, base.lat)
})

test('every globe marker has the same site, index and court as its regional counterpart', () => {
  const all = new Set(kingdoms.map((r) => r.places[0]))
  for (const { realm, site, index } of globeSites) {
    assert.equal(site, realm.places[index])
    assert.ok(index > 0)
    all.add(site)
  }
  assert.equal(all.size, 89)
  assert.equal(globeSites.length, 78)
  assert.ok(globeSites.slice(0, 40).every(({ site }) => site.kind === 'city'))
  assert.ok(globeSites.slice(40).every(({ site }) => site.kind !== 'city'))
})

test('overview meshes simplify open land, preserve a river cell and stitch both sides of the date line', () => {
  const w = 24,
    h = 12,
    values = new Float32Array(w * (h + 1)).fill(1)
  const river = new Float32Array(values.length)
  const grid = { w, h, values, river }
  for (const step of [2, 4]) {
    river.fill(0)
    assert.equal(overviewIndex(grid, step).length, (6 * w * h) / (step * step))
    river[w * 5 + 1] = 1
    const index = overviewIndex(grid, step)
    assert.ok(index.includes(5 * (w + 1) + 1))
    // After welding the two longitude edges, each edge is shared by
    // two triangles except at the northern and southern limits.
    const weld = (i) => (i % (w + 1) === w ? i - w : i)
    const edges = new Map()
    for (let i = 0; i < index.length; i += 3)
      for (let j = 0; j < 3; j++) {
        let a = weld(index[i + j]),
          b = weld(index[i + ((j + 1) % 3)])
        if (a > b) [a, b] = [b, a]
        const key = a * values.length + b
        if ((a < w && b < w) || a >= h * (w + 1)) continue
        edges.set(key, (edges.get(key) ?? 0) + 1)
      }
    for (const count of edges.values()) assert.equal(count, 2)
  }
  values.fill(-1)
  assert.equal(overviewIndex(grid, 4).length, 0)
})

test('globe road survey follows the court itinerary without crossing a strip of water', () => {
  const w = 100,
    h = 50,
    values = new Float32Array(w * (h + 1)).fill(1)
  const zones = new Int8Array(values.length)
  const places = [
    { name: 'West', x: -18, z: 0 },
    { name: 'East', x: 18, z: 0 },
  ]
  for (let y = 21; y <= 29; y++) values[y * w + 50] = -1
  const survey = routeSurvey({ w, h, zones, values }, [{ index: 0, places, royalRoad: ['West', 'East'] }])
  const at = (x, y) => y * (w + 1) + x
  assert.equal(survey.getY(at(45, 25)), 1)
  assert.equal(survey.getZ(at(55, 25)), 1)
  for (let y = 21; y <= 29; y++) assert.equal(survey.getY(at(50, y)), 0)
  assert.ok([20, 30].some((y) => survey.getZ(at(50, y)) === 1))
})

test('flight links restore all eleven seats and eight landscapes including the old Sahul path', () => {
  for (const r of kingdoms) assert.deepEqual(destination('globe/seat/' + r.slug), [...r.center, 4.2, 20])
  for (const [id, flight] of Object.entries(views)) {
    assert.deepEqual(destination('globe/' + id), flight.slice(1))
  }
  assert.deepEqual(destination('globe/sahul'), destination('globe/tala'))
  assert.notDeepEqual(destination('globe/seat/tala'), destination('globe/tala'))
  assert.equal(destination('globe/seat/unknown'), null)
  assert.equal(destination('globe/unknown'), null)
})

test('continuous wheel input advances every frame, converges smoothly and reverses direction', () => {
  let zoom = 1,
    goal = 1
  for (let i = 0; i < 80; i++) {
    goal *= 1.02
    const next = scrollStep(zoom, goal, 1 / 120)
    assert.ok(zoom < next && next < goal)
    zoom = next
  }
  assert.ok(zoom > goal * 0.87)
  for (let i = 0; i < 32; i++) {
    const next = scrollStep(zoom, 1, 1 / 60)
    assert.ok(next >= 1 && next <= zoom)
    zoom = next
  }
  assert.equal(zoom, 1)
  close(scrollStep(1, 2, 1 / 60), scrollStep(scrollStep(1, 2, 1 / 120), 2, 1 / 120))
})

test('the globe keeps shared vertices across zoom, culls far tiles and restores the original mountains', () => {
  const w = 512,
    h = 256
  const values = new Float32Array(w * (h + 1)).fill(5)
  const field = { w, h, values }
  const { land, elevate } = terrainGrid(field)
  const pos = land.attributes.position
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) elevate(y * (w + 1) + x, x, y, 105)
  const globe = new T.Mesh(land, new T.MeshBasicMaterial())
  const levels = terrainLevels(field, globe),
    mountains = mountainView(field, globe)
  const camera = new T.OrthographicCamera(-12, 12, 12, -12, 0.1, 600)
  camera.position.z = 300
  camera.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse),
  )
  for (const stride of [4, 2, 1, 2, 4]) {
    levels(stride, frustum, normalAt(0, 0))
    const geo = globe.geometry
    assert.equal(geo.attributes.position, pos)
    const shown = geo.groups.reduce((n, r) => n + r.count, 0)
    assert.ok(shown > 0 && shown < geo.index.count)
    const k = ((w + 1) * h) / 2 + w / 2
    mountains(false)
    assert.ok(Math.abs(pos.getZ(k) - 101.1) < 1e-4)
    mountains(true)
    assert.equal(pos.getZ(k), 105)
    assert.equal(values[0], 5)
  }
})

test('forest passes skip distant trees and restore original instance heights and colours', () => {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 2)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, -103))
  mesh.setMatrixAt(1, new T.Matrix4().makeTranslation(0, 0, 104))
  mesh.setColorAt(0, new T.Color(0xff0000))
  mesh.setColorAt(1, new T.Color(0x00ff00))
  const forest = new T.Group().add(mesh),
    update = forestView(forest)
  const frustum = { intersectsSphere: () => true }
  update(1, frustum, normalAt(0, 0), true)
  assert.equal(mesh.count, 1)
  assert.equal(mesh.instanceColor.getY(0), 1)
  assert.ok(mesh.instanceMatrix.array[14] < 102)
  update(0, frustum, normalAt(0, 0), false)
  assert.equal(forest.visible, false)
  update(1, frustum, normalAt(180, 0), false)
  assert.equal(mesh.instanceMatrix.array[14], -103)
  assert.equal(mesh.instanceColor.getX(0), 1)
})

test('the sailing network connects all eleven realms and ends at known ports', () => {
  const owners = new Map()
  for (const [realm, harbors] of Object.entries(ports))
    for (const port of Object.values(harbors)) owners.set(port, realm)
  const used = new Set()
  const neighbors = new Map(kingdoms.map(({ slug }) => [slug, new Set()]))
  for (const [name, path] of Object.entries(passages)) {
    const a = owners.get(path[0]),
      b = owners.get(path.at(-1))
    assert.ok(neighbors.has(a) && neighbors.has(b), name)
    used.add(path[0])
    used.add(path.at(-1))
    neighbors.get(a).add(b)
    neighbors.get(b).add(a)
  }
  assert.equal(used.size, owners.size)
  const reachable = new Set(['tala'])
  for (const realm of reachable) for (const other of neighbors.get(realm)) reachable.add(other)
  assert.deepEqual(reachable, new Set(kingdoms.map(({ slug }) => slug)))
})

test('the featured crossings and Pacific voyages take a single short great-circle arc', () => {
  for (const name of [
    'Tala – Aksara',
    'Kemet – Intara',
    'Alba – Itza',
    'Tala – Intara',
    'Tala – Itza',
    'Suyin – Itza',
  ]) {
    const path = passages[name]
    assert.equal(path.length, 2, name)
    const points = passagePoints(path)
    let length = 0
    for (let i = 1; i < points.length; i++) {
      const angle = points[i - 1].angleTo(points[i])
      assert.ok(angle <= 0.081 * rad)
      length += angle
    }
    close(length, normalAt(...path[0]).angleTo(normalAt(...path[1])))
    if (path[0][0] > 140)
      assert.ok(
        points.some((p) => Math.abs(geographic(p).x) > 179.9),
        name,
      )
  }
  for (const id of ['tala-aksara', 'kemet-intara', 'alba-itza']) {
    const [lon, lat, zoom, tilt, name] = destination('globe/' + id)
    assert.equal(name.toLowerCase().replace(' – ', '-'), id)
    for (const point of passages[name]) {
      const [x, y] = project({ ...base, lon, lat, zoom, tilt }, normalAt(...point))
      assert.ok(Math.hypot(x, y) < 100, 'port outside the frame for ' + name)
    }
  }
})

test('a new island or nearby ice closes the whole affected lane, including across the date line', () => {
  const w = 360,
    h = 180,
    cover = new Uint8Array(w * (h + 1))
  const values = new Int8Array(cover.length).fill(-1)
  const cell = (lon, lat) => Math.round(90 - lat) * w + (Math.round(lon + 180) % w)
  const routes = () => openPassages({ cell }, { w, h, cover, values })
  const all = routes()
  assert.equal(all.size, Object.keys(passages).length)
  const name = 'Tala – Aksara'
  const points = all.get(name)
  const { x, z } = geographic(points[Math.floor(points.length / 2)])
  values[cell(x, z)] = 1
  assert.ok(!routes().has(name))
  values[cell(x, z)] = -1
  cover[cell(x, z + 4)] = 3
  assert.ok(!routes().has(name))
  assert.ok(routes().has('Alba – Itza'))
  cover.fill(0)
  const pacific = 'Tala – Itza'
  const seam = geographic(all.get(pacific).find((p) => geographic(p).x > 179.9))
  cover[cell(-179, seam.z + 3)] = 3
  assert.ok(!routes().has(pacific))
  cover.fill(0)
  cover[cell(x, z + 10)] = 3
  assert.ok(routes().has(name))
})

test('sailing lanes respect dry land and visibility, independent of land routes', () => {
  const waters = { cell: () => 0 }
  const land = sailingRoutes(waters, { values: [1] })
  assert.equal(land.mesh.geometry.index.count, 0)
  const routes = sailingRoutes(waters, { values: [-2] })
  assert.ok(routes.mesh.geometry.index.count > 0)
  assert.equal(routes.mesh.visible, false)
  routes.update(true, 10)
  assert.equal(routes.mesh.visible, true)
  routes.focus(destination('globe/tala-aksara')[4])
  assert.ok(routes.course.length > 1)
  routes.focus(destination('globe/pacific')[4])
  assert.equal(routes.course.length, 0)
  routes.update(false, 1)
  assert.equal(routes.mesh.visible, false)
  const notes = globeNames((x, y) => ({ x, y }), 6, { mountains: false, roads: false, rivers: false })
  assert.ok(notes.some((n) => n.name === 'Lake Piska'))
  assert.ok(!notes.some((n) => n.kind === 'ridge' || n.kind === 'road' || n.name === 'Indus'))
})

test('sailing time sums short spherical arcs around headlands and across the date line', () => {
  const turn = sailingTime(
    [
      [178, 0],
      [-179, 0],
      [-179, 1],
    ],
    5,
  )
  close(turn.miles, 240)
  assert.equal(turn.hours, 48)
  assert.equal(turn.duration, '2d')
  const almostADay = sailingTime(
    [
      [0, 0],
      [3.57, 0],
    ],
    9,
  )
  assert.equal(almostADay.duration, '1d')
  for (const [id, duration] of [
    ['tala-aksara', '15d 9h'],
    ['kemet-intara', '8d'],
    ['alba-itza', '13d 16h'],
    ['kemet-aaren', '22h'],
    ['sunda-strait', '18d 12h'],
    ['tala-intara', '35d 2h'],
  ])
    assert.equal(voyages.find((v) => v.id === id).duration, duration)
})

test('the voyage tables and the globe agree on every passage, speed and time', () => {
  const wiki = readFileSync(
    new URL('../documents/The-Whispering-Flames-Wiki/Peoples-and-voyages.md', import.meta.url),
    'utf8',
  )
  assert.equal(new Set(voyages.map((v) => v.id)).size, Object.keys(passages).length)
  assert.equal(wiki.match(/#atlas\/globe\//g)?.length, voyages.length)
  for (const { water, knots, name, id, duration, miles } of voyages) {
    const table = wiki.split('### ' + water + ' · ' + knots + ' knots')[1]?.split('###')[0]
    const row =
      '[' +
      name +
      '](../../index.html#atlas/globe/' +
      id +
      ') | ' +
      Math.round(miles).toLocaleString('en-US') +
      ' | ' +
      duration +
      ' |'
    assert.ok(table?.includes(row), name)
  }
})

test('every passage opens with its own time visible on a phone and on a desktop globe', () => {
  const shipping = sailingRoutes({ cell: () => 0 }, { values: [-2] })
  for (const { id, name } of shipping.available) {
    const [lon, lat, zoom, tilt, selected] = destination('globe/' + id)
    assert.equal(selected, name)
    const { up, eye } = orbitFrame({ lon, lat, tilt, bearing: 0 }),
      east = up.clone().cross(eye)
    shipping.focus(selected)
    for (const [right, bottom, scale] of [
      [316, 380, 1.22],
      [386, 705, 1.63],
      [1036, 624, 2.39],
    ]) {
      const view = (p) => ({
        x: right / 2 + p.dot(east) * scale * zoom,
        y: (bottom + 65) / 2 - p.dot(up) * scale * zoom,
      })
      const route = shipping.labels(eye, view).find((v) => v.selected)
      assert.equal(route.voyage.name, name)
      const spot = timePosition(route, [], { right, bottom, zoom })
      assert.ok(spot, name + ' at ' + right)
      const [left, r, top, b] = spot.box
      assert.ok(left >= 0 && r <= right && top >= 0 && b <= bottom, name)
      assert.ok(
        !route.points.some((p) => p.x > left && p.x < r && p.y > top && p.y < b),
        name + ' hidden by its own label',
      )
    }
    const back = eye.clone().negate()
    assert.ok(!shipping.labels(back, (p) => p).some((v) => v.selected))
  }
})

test('timings yield to place names, disappear on short spans and omit blocked routes', () => {
  const bounds = { right: 1000, bottom: 640, zoom: 2 }
  const route = {
    voyage: voyages[0],
    selected: false,
    points: [
      { x: 220, y: 170 },
      { x: 420, y: 170 },
      { x: 620, y: 170 },
    ],
  }
  assert.ok(timePosition(route, [], bounds))
  assert.equal(timePosition(route, [[100, 700, 110, 220]], bounds), null)
  assert.equal(
    timePosition(
      {
        ...route,
        points: [
          { x: 200, y: 130 },
          { x: 206, y: 130 },
        ],
      },
      [],
      bounds,
    ),
    null,
  )
  const land = sailingRoutes({ cell: () => 0 }, { values: [1] })
  assert.equal(land.available.length, 0)
  assert.deepEqual(
    land.labels(normalAt(0, 0), (p) => p),
    [],
  )
})
