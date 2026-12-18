// Nominal ranges in km for surveyed, unobstructed sites. An approximate
// road length is a planning input, never a site-specific clearance survey.
export const services = [
  { name: 'Village', crew: 4, km: 2, scope: 6, detail: 0.31, distances: [4, 6, 12, 18, 24, 36] },
  {
    name: 'Provincial',
    crew: 8,
    km: 6,
    scope: 12,
    detail: 0.46,
    distances: [12, 20, 24, 40, 50, 100, 200, 250, 300, 1000],
  },
  {
    name: 'Royal',
    crew: 12,
    km: 12,
    scope: 20,
    detail: 1.19,
    distances: [24, 40, 50, 100, 200, 250, 300, 1000],
  },
]
export const links = (mode, km) => Math.ceil(km / services[mode].km)
export const clock = (t) =>
  String(Math.floor(t / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor(t / 60) % 60).padStart(2, '0')
export const atNight = (t) => t % 86400 < 21600 || t % 86400 >= 64800

// Common timetable for one line. A complete dispatch must fit a watch.
// The simulation clock measures work on the line, excluding the initial queue.
export function booking(mode, hour, duration, calls = 2) {
  const filed = hour * 3600
  if (mode === 2) return { start: filed, wait: 0, end: filed + duration }
  const windows =
    mode === 1
      ? [[6, 18]]
      : calls === 1
        ? [[8, 9]]
        : [
            [8, 9],
            [15, 16],
          ]
  for (const day of [0, 86400])
    for (const [open, close] of windows) {
      const start = Math.max(filed, day + open * 3600)
      if (start + duration <= day + close * 3600) return { start, wait: start - filed, end: start + duration }
    }
  return null
}

// IALA R0202 uses 2e-7 lux under dark conditions for detecting one light.
// Our 5x margin is a design choice for reading a pattern, not a standard.
export const nightTarget = 5 * 2e-7
export const lightNeeded = (km, visibility) => (nightTarget * (km * 1000) ** 2) / 0.05 ** (km / visibility)
export const horizon = (height) => 2 * 6371 * Math.acos(6371 / (6371 + height / 1000))
export const apparentMinutes = (mode, km) =>
  (Math.atan(services[mode].detail / (1000 * km)) * services[mode].scope * 10800) / Math.PI
export function rangeBudget(visibility, cd, height, clearSpan = Infinity) {
  // Clear spans still require a terrain profile and a field reading test.
  let lo = 0,
    hi = 100
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2
    if (lightNeeded(mid, visibility) > cd) hi = mid
    else lo = mid
  }
  const geometry = horizon(height)
  // 15% transmission floor and three apparent arcminutes are design filters.
  const day = (visibility * Math.log(0.15)) / Math.log(0.05)
  const spans = services.map(({ km, scope, detail }, mode) => {
    const angular = detail / (1000 * Math.tan((3 * Math.PI) / (10800 * scope)))
    const cap = Math.min(clearSpan, geometry, km, angular, day, mode === 2 ? lo : Infinity)
    return Math.floor(cap * 10) / 10
  })
  return { night: lo, geometry, day, spans }
}

// Atlas survey in road order. Western stages share five endpoints.
// The seven other edges add five named sites, with two loops.
const west = [617, 885, 755, 531],
  other = [634, 730, 980, 925, 1122, 820, 970]
export function roster(branches = 200, calls = 2, spans = services.map((s) => s.km)) {
  const [v, p, r] = spans
  const hops = (roads, span) => roads.reduce((sum, d) => sum + Math.ceil(d / span), 0)
  const royal = 1 + hops(west, r)
  const trunk = 1 + hops(west, p)
  const provincial = trunk + hops(other, p) - 2
  const localHops = Math.ceil(12 / v)
  const posts = [branches * (1 + localHops), provincial, royal]
  // On regular multiples, co-site every long-span stop on the shorter
  // line. Otherwise budget for separate sites except at the five towns.
  const ratio = Math.max(p, r) / Math.min(p, r)
  const shared = Number.isInteger(ratio) ? Math.min(trunk, royal) : west.length + 1
  const sites = royal + provincial - shared + branches * localHops
  const rows = services.map(({ crew, name }, i) => {
    const duty = posts[i] * crew
    // Part-time village staff work both short calls, with relief pooled
    // across neighboring branches. Each full watch is six hours.
    const watches = [1, 2, 4][i]
    const people = Math.ceil((duty * watches * 7) / 6)
    return { name, posts: posts[i], duty, people, hours: duty * [calls, 12, 24][i] }
  })
  return {
    rows,
    sites,
    people: rows.reduce((s, row) => s + row.people, 0),
    hours: rows.reduce((s, row) => s + row.hours, 0),
  }
}
