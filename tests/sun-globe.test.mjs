import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendar, cam, local, rad, solve, sun, vara, wrap } from '../instrument/sky.js'
import { realms } from '../studio/realms.js'
import { reading, noon, dayMs } from '../instrument/receiver.js'
const near = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`)
test('Vara noon, annual extrema and the maker’s worked example', () => {
  const [lon, lat] = realms.find((r) => r.seat === 'Vara').center
  assert.equal(lon, vara)
  near(cam(172).dec, 23.44, 0.05)
  near(cam(355).dec, -23.44, 0.05)
  near(cam(80).E, -7.86, 0.04)
  for (const day of [1, 108, 172, 267, 355]) {
    const { E, dec } = cam(day)
    const noon = sun(lat, lon, day, 12 - E / 60)
    near(noon.H, 0)
    near(noon.az, 180)
    near(noon.alt, 90 - lat + dec)
  }
  const obs = sun(lat, lon, 108, 9 + 40 / 60)
  near(obs.alt, 51.35, 0.005)
  near(obs.az, 115.84, 0.005)
  const { fixes } = solve(obs.alt, obs.az, 108, 9 + 40 / 60 + 4 / 60)
  near(fixes[0].lat, 32)
  near(fixes[0].lon, 53)
})
test('Observation inversions recover stations across both hemispheres and the date line', () => {
  for (const [lon, lat] of [...realms.map((r) => r.center), [179.99, -53], [-179.99, 76], [0, 0]]) {
    for (let d = 1; d < 366; d += 7)
      for (let t = 0.25; t < 24; t += 2) {
        const { az, alt, H } = sun(lat, lon, d, t)
        const { fixes, error } = solve(alt, az, d, t)
        if (alt <= 0) {
          assert.ok(error)
          continue
        }
        const f = fixes.find((f) => Math.abs(f.lat - lat) < 1e-6)
        assert.ok(f, `${lat}, ${lon} on day ${d} at ${t}`)
        near(wrap(f.lon - lon), 0, 1e-6)
        near(f.H, H, 1e-6)
        const recovered = local(alt, az, lat)
        near(recovered.dec, cam(d).dec)
      }
  }
})
test('Two admissible tilts remain distinct, impossible or dark sights give no fix', () => {
  const { fixes } = solve(15, 75, 140, 8)
  assert.equal(fixes.length, 2)
  for (const { lat, lon } of fixes) {
    const obs = sun(lat, lon, 140, 8)
    near(obs.alt, 15)
    near(obs.az, 75)
  }
  assert.ok(solve(1, 90, 172, 12).error)
  assert.ok(solve(-2, 17, 50, 5).error)
})
test('Every dial day is recoverable, including the winter seam', () => {
  for (let day = 1; day <= 365; day++) {
    const days = calendar(cam(day).dec)
    assert.ok(days.includes(day))
    assert.ok(days.length <= 2)
  }
  assert.deepEqual(calendar(30), [])
  assert.deepEqual(calendar(cam(108).dec), [108, 238])
})
test('Apparent solar phase starts at zero at all Vara noons and wraps day 365 to 1', () => {
  for (let d = 1; d <= 365; d++) {
    const start = reading(d, 0),
      ms = dayMs * (noon(d + 1) - noon(d))
    assert.equal(start.day, d)
    near(start.phase, 0)
    near(sun(32, vara, start.season, start.clock).H, 0)
    const before = reading(d, ms - 1),
      after = reading(d, ms + 1)
    assert.equal(before.day, d)
    assert.ok(before.phase > 359.999)
    assert.equal(after.day, (d % 365) + 1)
    assert.ok(after.phase < 0.001)
    near(reading(d, dayMs * 365).phase % 360, 0, 0.0001)
  }
})
