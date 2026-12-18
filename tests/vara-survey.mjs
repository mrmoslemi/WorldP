// Nominal point rays, without atmospheric refraction or fabrication errors.
// Vary meridian and epoch together. Only the sky knows the test station.
import { sun, rad, wrap } from '../instrument/sky.js'
import { trace, setting } from '../instrument/mechanism.js'
import { reading, dayMs } from '../instrument/receiver.js'
const misses = [],
  noons = []
let lost = 0,
  all = 0,
  x = 0,
  y = 0,
  lo = Infinity,
  hi = 0
for (let day = 1; day <= 365; day++)
  for (let lat = 24; lat <= 40; lat++)
    for (let h = -5; h <= 5; h += 0.5) {
      const dial = reading(day, dayMs * ((day * 0.61803398875) % 1))
      const lon = wrap(54 + h - dial.phase)
      const s = sun(lat, lon, dial.season, dial.clock)
      const r = trace(s.alt, s.az, dial)
      all++
      if (!r.spot) {
        lost++
        continue
      }
      const d =
        Math.acos(
          Math.min(
            1,
            Math.sin(lat * rad) * Math.sin(r.lat * rad) +
              Math.cos(lat * rad) * Math.cos(r.lat * rad) * Math.cos((lon - r.lon) * rad),
          ),
        ) / rad
      misses.push(d)
      if (h === 0) noons.push(d)
      x = Math.max(x, Math.abs(r.mirror.x))
      y = Math.max(y, Math.abs(r.mirror.z - (140 + 210 * Math.tan(32 * rad))) / Math.sin(setting(dial).pitch))
      lo = Math.min(lo, r.eye.distanceTo(r.spot))
      hi = Math.max(hi, r.eye.distanceTo(r.spot))
    }
misses.sort((a, b) => a - b)
console.log('Vara II point Sun. Days 1–365, latitudes 24..40 N step 1°, H -5..5° step 0.5°.')
console.log(
  'Rays',
  all,
  'lost',
  lost,
  'median miss deg',
  misses[misses.length >> 1].toFixed(4),
  'maximum',
  misses.at(-1).toFixed(4),
  'transit maximum',
  Math.max(...noons).toFixed(4),
)
console.log(
  'Mirror envelope ±mm',
  x.toFixed(2),
  y.toFixed(2),
  'stop to sphere mm',
  lo.toFixed(2),
  hi.toFixed(2),
)
if (lost || misses.at(-1) > 1.41 || Math.max(...noons) > 0.48) process.exitCode = 1
