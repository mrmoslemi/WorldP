import { Vector3 } from '../studio/vendor/three.module.min.js'
import { rad, wrap, vara, cam } from './sky.js'
// Machine coordinates are east, north, up. Millimetres from spindle A on the deck.
export const R = 80,
  centre = new Vector3(0, 0, 140),
  mount = 32,
  eyeY = 132,
  mirrorY = 210
export const axisY = mirrorY,
  axisX = Math.sqrt(242.45 ** 2 - axisY ** 2)
export const along = (y) => new Vector3(0, y, 140 + y * Math.tan(mount * rad))
export const pivot = along(mirrorY)
export const halfGlass = 20
export function setting({ meanHours, turnDays = meanHours / 24 }) {
  const { dec, E } = cam(1 + turnDays)
  const mean = meanHours * 15
  const annual = (turnDays * 2 * Math.PI) / 365
  const dx = -R * Math.cos(mount * rad) * Math.sin((E / 4) * rad)
  const pitch = (77 - dec / 2) * rad
  const lever = -100 * Math.sin((dec * rad) / 2)
  const eye = along(eyeY)
  eye.x = dx
  return { mean, annual, pitch, lever, dx, eye }
}
// Specular reflection from one plane. Solve backwards from the tiny stop
// to the actual incidence point. The globe receives the first forward hit.
export function trace(alt, az, dial, flat = true) {
  const { mean, pitch, eye } = setting(dial)
  const h = alt * rad,
    b = az * rad
  const incident = new Vector3(-Math.cos(h) * Math.sin(b), -Math.cos(h) * Math.cos(b), -Math.sin(h))
  if (!flat) incident.applyAxisAngle(new Vector3(7, -10, 0).normalize(), -5 * rad)
  const v = new Vector3(0, Math.cos(pitch), Math.sin(pitch))
  const n = new Vector3(0, -v.z, v.y)
  const fail = (reason) => ({ reason, incident })
  if (alt <= 0) return fail('night')
  if (incident.dot(n) >= 0) return fail('back')
  const exit = incident.clone().reflect(n)
  const travel = eye.clone().sub(pivot).dot(n) / exit.dot(n)
  if (travel <= 0 || exit.y >= 0) return fail('back')
  const mirror = eye.clone().addScaledVector(exit, -travel)
  const offset = mirror.clone().sub(pivot)
  if (Math.abs(mirror.x) > halfGlass || Math.abs(offset.dot(v)) > 40) return fail('miss')
  // Check that the ray reaches the silver above the black hood.
  const top = (mirror.y - eyeY) / incident.y
  if (top > 0 && mirror.z - incident.z * top < 232) return fail('shade')
  const q = eye.clone().sub(centre),
    k = q.dot(exit)
  const discriminant = k * k - q.lengthSq() + R * R
  if (k >= 0 || discriminant < 0) return fail('miss')
  const spot = eye.clone().addScaledVector(exit, -k - Math.sqrt(discriminant))
  const p = spot.clone().sub(centre)
  const lat = Math.asin(p.z / R) / rad
  // The single reflection needs reversed E-W engraving, east clockwise
  // viewed from above the north pole. The spring turns the map clockwise.
  const lon = wrap(vara + Math.atan2(p.x, p.y) / rad - mean)
  return {
    eye,
    mirror,
    incident,
    exit,
    n,
    spot,
    lat,
    lon,
    edge: Math.max(Math.abs(mirror.x), Math.abs(offset.dot(v))),
  }
}
export function gears(turns) {
  const a = -turns * 2 * Math.PI,
    b = (Math.PI - 20 * a) / 100,
    c = (Math.PI - 20 * b) / 146,
    d = (Math.PI - 18 * c) / 180
  return [a, b, c, d]
}
