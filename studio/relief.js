import { roads, gradeRoads } from './roads.js'
import { lakeBordersRealm } from './lakes.js'
import { wrap, rad } from './geography.js'
import { clamp, mix, noise, smooth } from './land.js'
export { roads }

// The ice is a landmark outside the survey. Include the whole southern
// shelf on Intara and a view into the ice fields above the northern realms.
const margins = {
  oraya: [-87, -65, -43, 7],
  sahul: [110, -46, 156, -27],
  nareth: [-150, 36, -40, 66],
  glaciera: [-18, 47, 65, 68],
  torun: [53, 53, 142, 83],
  karsen: [62, 49, 166, 83],
  suyin: [72, 25, 103, 40],
}

// Project every land cell of this realm, including its outlying islands.
// Unwrap around the court so that the map never breaks at the date line.
export function relief(field, realm, w = 640, survey) {
  const { values, zones, w: W, h: H } = field
  const view = margins[realm.id]
  // A feathered, irregular far shore keeps the sheet from ending in a
  // rectangular screen crop. It never changes ownership or the globe.
  const exposure = (lon, lat) => {
    if (!view) return 0
    if (realm.id === 'sahul' || realm.id === 'suyin')
      return lon >= view[0] && lat >= view[1] && lon <= view[2] && lat <= view[3] ? 1 : 0
    const width = (view[2] - view[0]) / 2
    const t = (lon - view[0] - width) / width
    if (realm.id === 'oraya') {
      const horizon =
        view[1] + 4 * t * t + noise(lon * 0.25, lat * 0.29) * 1.5 + noise(lon * 0.79, lat * 0.72)
      return smooth(-1.5, 3.2, Math.min(lon - view[0], lat - horizon, view[2] - lon, view[3] - lat))
    }
    // Let the polar ice recede at the sides of each chart as well as
    // along the horizon. A curved taper avoids two vertical map cutoffs.
    const inset = 3.2 * noise(lon * 0.12, lat * 0.21) + 1.2 * noise(lon * 0.43, lat * 0.52)
    const north = view[3] - lat
    const depth = view[3] - view[1]
    const radius = Math.hypot(t, Math.max(0, 1 - north / depth))
    const edge = (1 - radius) * depth + inset * 0.6
    return smooth(-4.4, 4.1, Math.min(edge, lat - view[1]))
  }
  const owns = (k) => zones[k] === realm.index && field.cover[k] !== 3
  const ref = realm.look[0],
    xf = Math.cos(realm.look[1] * rad)
  const east = (lon) => wrap(lon - ref) * xf
  let west = Infinity,
    right = -Infinity,
    north = -90,
    south = 90
  for (let k = 0; k < values.length; k++) {
    const lake = lakeBordersRealm(field.lakes?.[k], realm.id)
    if (!lake && (values[k] <= 0 || (zones[k] !== realm.index && field.cover[k] !== 3))) continue
    const longitude = ((k % W) * 360) / W - 180
    const x = east(longitude),
      z = 90 - (Math.floor(k / W) * 180) / H
    if (!lake && !owns(k) && exposure(longitude, z) < 0.4) continue
    west = Math.min(west, x)
    right = Math.max(right, x)
    north = Math.max(north, z)
    south = Math.min(south, z)
  }
  if (!Number.isFinite(west)) {
    west = -12
    right = 12
    south = realm.look[1] - 12
    north = south + 24
  }
  const x0 = (right + west) / 2,
    z0 = (north + south) / 2
  const factor = 156 / Math.max(1, right - west, north - south)
  const width = (right - west) * factor,
    depth = (north - south) * factor
  const h = w,
    span = 200,
    delta = span / w
  const at = (x, z) => Math.round((z + 100) / delta) * w + Math.round((x + 100) / delta)
  const lat = (j) => z0 + (100 - j * delta) / factor
  const lon = (i) => wrap(ref + (i * delta - 100 + x0 * factor) / (xf * factor))
  const project = (x, z) => ({ x: (east(x) - x0) * factor, z: (z0 - z) * factor })
  const n = w * (h + 1),
    height = new Float32Array(n),
    cover = new Uint8Array(n),
    edges = new Float32Array(n),
    river = new Float32Array(n),
    frozen = new Float32Array(n),
    visibleIce = new Uint8Array(n),
    lakes = new Uint8Array(n),
    surround = new Float32Array(n)
  const value = (k) => (owns(k) ? values[k] : Math.min(values[k], -1.6))
  for (let j = 0; j <= h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i
      const x = ((lon(i) + 180) * W) / 360,
        z = clamp((H * (90 - lat(j))) / 180, 0, H - 0.001)
      if (Math.abs(lat(j)) > 89) {
        height[k] = -2
        surround[k] = -2
        continue
      }
      const a = Math.floor(x),
        b = Math.floor(z),
        c = b * W + a,
        d = b * W + ((a + 1) % W)
      const nearest = Math.round(z) * W + (Math.round(x) % W)
      const sample = (f) => mix(mix(f(c), f(d), x - a), mix(f(c + W), f(d + W), x - a), z - b)
      const ice = sample((m) => (field.cover[m] === 3 && values[m] > 0 ? 1 : 0))
      const lake = field.lakes?.[nearest]
      const strength = ice ? exposure(lon(i), lat(j)) : 0
      if (lakeBordersRealm(lake, realm.id)) lakes[k] = lake
      frozen[k] = ice * strength
      if (frozen[k] > 0.43) visibleIce[k] = 1
      // Even a thin tongue of ice blocks travel. Keep its relief in the
      // display mesh while excluding it from the walkable surface.
      const y = ice > 0.25 || field.cover[nearest] === 3 ? -1.6 : sample(value)
      // Clip movement and placement to this realm, but keep the neighboring
      // topography visible at a lower contrast across inland frontiers.
      if (field.river) river[k] = sample((m) => field.river[m])
      const context = sample((m) => values[m])
      const foreign = sample((m) => (owns(m) ? 0 : 1))
      edges[k] = foreign
      const rim = clamp((98 - Math.max(Math.abs(i * delta - 100), Math.abs(j * delta - 100))) / 13)
      surround[k] = mix(-1.6, context, rim)
      const rough = (noise(x * 0.33, z * 0.33) * 0.27 + noise(x * 1.28, z * 1.28) * 0.13) * (1 - river[k])
      height[k] = y > 0 ? Math.max(0.09, y + rough) : y
      cover[k] = field.cover[nearest]
    }
  const sites = []
  // A city occupies a terrace on dry ground, with space around its neighbors.
  for (const p of realm.places) {
    const { x: X, z: Z } = project(p.x, p.z)
    const radius = p.kind === 'palace' ? 9 : p.kind === 'city' || p.style ? 5 : 3
    let x = X,
      z = Z,
      best = Infinity
    for (let j = 1; j < h; j += 2)
      for (let i = 1; i < w - 1; i += 2) {
        const y = height[j * w + i]
        if (y < 0.45 || edges[j * w + i] > 0 || cover[j * w + i] === 3 || river[j * w + i] > 0.58) continue
        const u = i * delta - 100,
          v = j * delta - 100
        let score = (u - X) ** 2 + (v - Z) ** 2 + Math.max(0, y - 3) ** 2 * 2
        if (score >= best) continue
        // Keep the gate on its surveyed bank when making room for the
        // model. Moving it across a river would change the approach road.
        for (let t = 0.1; t < 1; t += 0.1) {
          if (river[at(mix(X, u, t), mix(Z, v, t))] > 0.66) {
            score += 20
            break
          }
        }
        if (score >= best) continue
        for (const other of sites)
          score += Math.max(0, other.radius + radius + 7 - Math.hypot(u - other.x, v - other.z)) ** 2 * 5
        for (let q = 0; q < 8; q++) {
          const angle = (q * Math.PI) / 4
          if (height[at(u + Math.cos(angle) * radius * 0.87, v + Math.sin(angle) * radius * 0.87)] <= 0)
            score += 12
        }
        if (score < best) {
          best = score
          x = u
          z = v
        }
      }
    const y = Math.max(1, height[at(x, z)] || 1)
    sites.push({ ...p, x, z, y, radius })
    for (let j = 0; j <= h; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i
        if (height[k] <= 0) continue
        const d = Math.hypot(i * delta - 100 - x, j * delta - 100 - z)
        const t = p.kind === 'palace' ? clamp((13 - d) / 3.35) : clamp(2 - (d * 1.6) / radius)
        if (t) height[k] = mix(height[k], y, t * t * (3 - 2 * t))
      }
  }
  // A soft edge outside the frontier prevents the relief from terminating
  // in a square. Distance is in projected map units, not degrees.
  function distancesFrom(inside) {
    const distance = Float32Array.from(height, (y, k) => (inside(y, k) ? 0 : 100))
    for (const step of [1, -1])
      for (let k = step > 0 ? 0 : n - 1; k >= 0 && k < n; k += step) {
        if (distance[k] === 0) continue
        distance[k] = Math.min(
          distance[k],
          (distance[k - step] ?? 100) + delta,
          (distance[k - step * w] ?? 100) + delta,
          (distance[k - step * w - step] ?? 100) + delta * 1.41,
          (distance[k - step * w + step] ?? 100) + delta * 1.41,
        )
      }
    return distance
  }
  const distance = distancesFrom((y, k) => y > 0 || visibleIce[k] || lakes[k])
  // Show the far bank on a regional map even where the frontier follows
  // the near shore. Keep the land outside this realm out of the road grid.
  const shore = lakes.some(Boolean) ? distancesFrom((_, k) => lakes[k]) : null
  // The ownership mask controls roads and placement, never the height of
  // a summit or riverbank. Let the far side recede gradually into mist.
  const reliefHeight = Float32Array.from(height, (y, k) => {
    if (edges[k] === 0) return y
    // Nearby neutral shelves use normal lighting. Distant out-of-frame
    // fragments over unrelated maps remain part of the dim backdrop.
    if (cover[k] === 3 && !visibleIce[k] && realm.id !== 'oraya' && realm.id !== 'suyin') {
      frozen[k] = Math.max(frozen[k], 0.27 * (1 - smooth(0, 5, distance[k])))
    }
    return surround[k] * (1 - 0.65 * clamp(distance[k] / 14))
  })
  const map = {
    values: height,
    cover,
    edges,
    frozen,
    river,
    lakes,
    distance,
    shore,
    reliefHeight,
    sites,
    w,
    h,
    table: true,
    span,
    lon,
    lat,
    width,
    depth,
    project,
    at,
  }
  map.road = roads(map, realm.royalRoad, survey)
  gradeRoads(map)
  return map
}
