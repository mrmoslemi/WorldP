import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { trace, setting, pivot, centre, gears, axisX, axisY } from '../instrument/mechanism.js'
import { reading, dayMs, camDay, varaDay } from '../instrument/receiver.js'
import { rad, sun, wrap } from '../instrument/sky.js'
import { leaves, pieces } from '../instrument/book.js'
const kit = new URL('../instrument/build/', import.meta.url)
const file = (name) => readFileSync(new URL(name, kit))
const near = (x, y, e = 1e-7) => assert.ok(Math.abs(x - y) < e, x + ' != ' + y)
test('The globe and the two cams run from one uniform clock', () => {
  near(Math.hypot(axisX, axisY), 60.15 + 83.15 + 99.15)
  const q = gears(0),
    T = 2 * Math.PI
  for (const d of [1, 97, 181, 365]) {
    const t = gears(d)
    for (const [i, n, m] of [
      [0, 20, 100],
      [1, 20, 146],
      [2, 18, 180],
    ])
      near(n * t[i] + m * t[i + 1], Math.PI)
    near(t[0] - q[0], -T * d)
    near(t[3] - q[3], (T * d) / 365)
    const start = setting(reading(d, 0)),
      end = setting(reading(d, dayMs * 365))
    near(end.mean - start.mean, 360 * 365)
    near(start.pitch, end.pitch)
    near(start.dx, end.dx)
    near(start.lever, 100 * Math.sin(start.pitch - 77 * rad))
  }
})
test('Forward solar direction determines a specular ray through the hole to the near surface', () => {
  for (let day = 1; day <= 365; day += 4)
    for (const lat of [24, 32, 40])
      for (const H of [-5, 0, 5]) {
        const dial = reading(day, dayMs * 0.494)
        const lon = wrap(54 + H - dial.phase)
        const { alt, az } = sun(lat, lon, dial.season, dial.clock)
        const r = trace(alt, az, dial)
        assert.ok(r.spot)
        near(r.n.dot(r.mirror.clone().sub(pivot)), 0)
        near(r.n.dot(r.incident), -r.n.dot(r.exit))
        near(r.eye.y, 132)
        near(r.eye.clone().sub(r.mirror).normalize().dot(r.exit), 1)
        near(r.spot.clone().sub(r.eye).normalize().dot(r.exit), 1)
        near(r.spot.distanceTo(centre), 80)
        assert.ok(r.spot.clone().sub(centre).dot(r.exit) < 0)
        near(r.lat, lat, 1.5)
        near(wrap(r.lon - lon), 0, 2)
        const perturbed = trace(alt, az, { ...dial, lat: 0, lon: 123, station: 'decoy', E: 21, dec: 45 })
        assert.deepEqual(perturbed, r)
      }
})
test('A clock fault moves the image. Night and a ray missing the mirror have no image.', () => {
  const r = reading(108, 0),
    s = sun(32, 54, r.season, r.clock)
  const hit = trace(s.alt, s.az, r)
  near(hit.lat, 32, 0.01)
  near(hit.lon, 54, 0.01)
  near(trace(s.alt, s.az, reading(108, 240000)).lon, 53, 0.01)
  assert.equal(trace(-2, 290, r).reason, 'night')
  assert.ok(!trace(10, 90, r).spot)
})
test('Every maker’s leaf points into the same seven assemblies', () => {
  assert.equal(leaves.length, 12)
  for (const [, title, index, svg] of leaves) {
    assert.ok(title && (index === -1 || pieces[index]))
    assert.match(svg, /^<svg/)
  }
  pieces.forEach((_, i) => assert.ok(leaves.some((l) => l[2] === i)))
})
test('Every mesh, cut and drawing is in the single workshop archive', () => {
  const rows = String(file('print-list.csv')).trim().split(/\r?\n/).slice(1)
  const zip = file('Vara-II.zip')
  assert.equal(rows.length, 28)
  const cuts = readdirSync(new URL('cut/', kit)).filter((x) => x.endsWith('.dxf'))
  assert.equal(cuts.length, 13)
  for (const dx of cuts) assert.ok(zip.includes('cut/' + dx))
  for (const row of rows) {
    const path = 'stl/' + row.split(',')[0] + '.stl',
      bytes = file(path)
    assert.equal(bytes.length, 84 + 50 * bytes.readUInt32LE(80))
    assert.ok(zip.includes(path))
  }
  assert.ok(zip.includes('output/pdf/Vara-II.pdf'))
  assert.ok(!zip.includes('almanac.csv'))
})
test('Nowruz begins the Vara year at the March equinox on the fixed annual cam', () => {
  assert.equal(camDay(1), 80)
  assert.equal(varaDay(1), 287)
  assert.equal(varaDay(79), 365)
  assert.equal(varaDay(108), 29)
  assert.ok(Math.abs(reading(camDay(1), 0).dec) < 0.1)
  for (let day = 1; day <= 365; day++) assert.equal(varaDay(camDay(day)), day)
})
