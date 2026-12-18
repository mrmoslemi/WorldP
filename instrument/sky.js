// A 365-day mean solar year dial. Degrees, hours of Vara mean time,
// azimuth clockwise from true north, longitude positive east.
export const rad = Math.PI / 180
export const mod = (x, n) => ((x % n) + n) % n
export const wrap = (a) => mod(a + 180, 360) - 180
const asin = (x) => Math.asin(Math.max(-1, Math.min(1, x))) / rad
const { sin, cos, atan2 } = Math
export const vara = 54
// NOAA fractional-year series sampled at noon for the two daily cam settings.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function cam(day) {
  const g = (2 * Math.PI * (day - 1)) / 365
  const E =
    229.18 *
    (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g))
  const dec =
    (0.006918 -
      0.399912 * cos(g) +
      0.070257 * sin(g) -
      0.006758 * cos(2 * g) +
      0.000907 * sin(2 * g) -
      0.002697 * cos(3 * g) +
      0.00148 * sin(3 * g)) /
    rad
  return { dec, E }
}
export const reference = (hours, E) => wrap((hours - 12) * 15 + E / 4)
export function sun(lat, lon, day, hours) {
  const { dec, E } = cam(day)
  const H = wrap(reference(hours, E) + lon - vara)
  const p = lat * rad,
    d = dec * rad,
    h = H * rad
  const east = -cos(d) * sin(h)
  const north = cos(p) * sin(d) - sin(p) * cos(d) * cos(h)
  const up = sin(p) * sin(d) + cos(p) * cos(d) * cos(h)
  return { alt: asin(up), az: mod(atan2(east, north) / rad, 360), H }
}
export function local(alt, az, lat) {
  const h = alt * rad,
    a = az * rad,
    p = lat * rad
  const east = cos(h) * sin(a),
    north = cos(h) * cos(a),
    up = sin(h)
  return {
    dec: asin(up * sin(p) + north * cos(p)),
    H: atan2(-east, up * cos(p) - north * sin(p)) / rad,
  }
}
export function solve(alt, az, day, clock) {
  if (alt <= 0) return { error: 'The Sun is below the horizon. Wait for daylight.' }
  const { dec, E } = cam(day)
  const u = sin(alt * rad),
    n = cos(alt * rad) * cos(az * rad)
  const radius = Math.hypot(u, n)
  const ratio = sin(dec * rad) / radius
  if (radius < 1e-8 || Math.abs(ratio) > 1 + 1e-10)
    return { error: 'No tilt fits this sight. Check the day, bearing and altitude.' }
  const axis = atan2(u, n) / rad,
    span = Math.acos(Math.min(1, Math.max(-1, ratio))) / rad
  const fixes = []
  for (const lat of [wrap(axis - span), wrap(axis + span)]) {
    if (Math.abs(lat) > 90 + 1e-8 || fixes.some((f) => Math.abs(f.lat - lat) < 1e-6)) continue
    if (Math.abs(lat) >= 89.999999) continue // north at the pole is undefined
    const { H } = local(alt, az, lat)
    fixes.push({ lat, H, lon: wrap(vara + H - reference(clock, E)) })
  }
  return fixes.length
    ? { fixes }
    : { error: 'No unique meridian. Check the sight or move away from the pole.' }
}
// Find all crossings of the annual cam, including the end-of-year seam.
export function calendar(dec) {
  const days = []
  for (let i = 1; i <= 365; i++) {
    const a = cam(i).dec,
      b = cam(i + 1).dec
    if ((dec >= a && dec < b) || (dec <= a && dec > b))
      days.push(mod(i - 1 + Math.round((dec - a) / (b - a)), 365) + 1)
    if (Math.abs(dec - a) < 1e-7) days.push(i)
  }
  return [...new Set(days)]
}
