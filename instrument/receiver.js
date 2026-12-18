import { cam, mod } from './sky.js'

// The fixed year rim starts on Nowruz (21 March). Cam tables and stored
// epochs retain January indexing so existing clocks keep their solar phase.
export const nowruzOffset = 79
export const varaDay = day => mod(day - 1 - nowruzOffset, 365) + 1
export const camDay = day => mod(day - 1 + nowruzOffset, 365) + 1
export const dayMs = 86400000
// Mean-day coordinate of a meridian transit. Interpolate the equation of time
// between adjacent noon samples, so a solar turn need not last exactly 86400 s.
export const noon = (d) => d - cam(d).E / 1440
export function reading(startDay, elapsedMs) {
  let mean = noon(startDay) + elapsedMs / dayMs
  // Snap only floating-point roundoff at an exact transit (< 1 microsecond).
  const nearest = noon(Math.round(mean))
  if (Math.abs(mean - nearest) < 1e-11) mean = nearest
  let d = Math.floor(mean)
  if (mean < noon(d)) d--
  else if (mean >= noon(d + 1)) d++
  const fraction = (mean - noon(d)) / (noon(d + 1) - noon(d))
  const day = mod(d - 1, 365) + 1
  const season = day + fraction
  const phase = 360 * fraction
  const { E, dec } = cam(season)
  // Re-express apparent rotation for the common mean-time sky routines.
  return {
    day,
    season,
    phase,
    dec,
    E,
    clock: 12 + phase / 15 - E / 60,
    turnDays: startDay - 1 + elapsedMs / dayMs,
    meanHours: 24 * (mean - 1),
  }
}
