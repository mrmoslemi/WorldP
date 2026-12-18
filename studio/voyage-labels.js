import { ships, shipSpeed, distanceKm, steamRange } from './ships.js'

// Stick to the visible portion of the course when zoomed into a long voyage.
// Reserve the selected voyage first. Small timings yield to place names.
export function timePosition(route, occupied, bounds, small = false) {
  const { voyage, points, selected } = route
  const { right, bottom, zoom } = bounds
  const visible = points.filter((p) => p.x > 0 && p.x < right && p.y > 55 && p.y < bottom)
  if (visible.length < 2) return null
  const compact = right < 800
  const w = selected ? (small ? 102 : 112) : (compact ? 8 : 16) + Math.ceil(3.6 * voyage.duration.length)
  const h = selected ? (small ? 33 : 66) : 12
  const dx = visible.at(-1).x - visible[0].x
  const dy = visible.at(-1).y - visible[0].y
  const span = Math.hypot(dx, dy)
  const clearance = compact ? 19 : 32
  if (!selected && span < 2 * w + clearance * (zoom < 1 ? 1.65 : zoom < 2 ? 1 : 0.65)) return null

  const sides =
    Math.abs(dy) > Math.abs(dx) ? ['left', 'right', 'above', 'below'] : ['above', 'below', 'left', 'right']
  let fallback = null
  for (const fraction of [0.5, 0.39, 0.61, 0.28, 0.72]) {
    const p = visible[Math.round((visible.length - 1) * fraction)]
    for (const side of selected ? sides : ['inline']) {
      const horizontal = side === 'left' || side === 'right'
      const sign = side === 'left' || side === 'above' ? -1 : 1
      // Extend the leader just far enough to avoid covering a diagonal
      // course or the next bend in a narrow channel.
      let reach = 0
      if (selected) {
        for (const q of visible) {
          const along = horizontal ? q.x - p.x : q.y - p.y
          const across = horizontal ? q.y - p.y : q.x - p.x
          if (Math.abs(across) <= (horizontal ? h : w) + 6) reach = Math.max(reach, sign * along)
        }
        reach = Math.round(reach) + 13
      }
      const x = Math.round(p.x + (horizontal ? sign * (w + reach) : 0))
      const y = Math.round(p.y + (selected && !horizontal ? sign * (h + reach) : 0))
      if (x - w < 6 || x + w > right - 6 || y - h < 70 || y + h > bottom - 4) continue
      const spot = { x, y, side, reach, small, box: [x - w - 3, x + w + 3, y - h - 3, y + h + 3] }
      if (selected && (!fallback || reach < fallback.reach)) fallback = spot
      if (reach > 88) continue
      if (!occupied.some(([l, r, t, b]) => x + w > l && x - w < r && y + h > t && y - h < b)) return spot
    }
  }
  if (fallback || !selected) return fallback
  if (!small) return timePosition(route, occupied, bounds, true)
  // On a very short screen a north-south route can fill the whole viewport.
  // Leave the middle of the course visible and use the space nearest its end.
  const p = visible[Math.floor(visible.length / 2)]
  if (p.x < w + 6 || p.x > right - w - 6) return null
  const side = p.y - 70 > bottom - p.y ? 'above' : 'below'
  const y = side === 'above' ? 74 + h : bottom - h - 4
  const reach = Math.round(Math.abs(y - p.y)) - h
  if (reach < 1) return null
  return { x: p.x, y, side, reach, small, box: [p.x - w - 3, p.x + w + 3, y - h - 3, y + h + 3] }
}

export function sailingLabels(icon, onShip) {
  const layer = document.createElement('div')
  layer.id = 'sailing-times'
  const pins = new Map()
  // Keep the selector mounted while the camera moves and estimates change.
  const panel = document.createElement('section')
  panel.className = 'sailing-time selected'
  panel.hidden = true
  panel.innerHTML = `
    <div class="passage-title"><strong></strong>
      <button data-a="clear-voyage" aria-label="Close voyage details">${icon('X', 15)}</button>
    </div>
    <div class="passage-water"></div>
    <div class="passage-ship"><img alt=""><select aria-label="Choose ship"></select></div>
    <div class="passage-eta" aria-live="polite"></div>
    <div class="passage-watch"></div><i></i>`
  const select = panel.querySelector('select')
  for (const ship of ships) select.append(new Option(ship.name, ship.realm))
  select.onchange = () => onShip(ships.find((ship) => ship.realm === select.value))
  layer.append(panel)
  let current
  function marker({ voyage, selected }) {
    const { name, id, knots, miles, duration, water, ship, factor, watchHours } = voyage
    if (selected) {
      if (current === voyage) return panel
      current = voyage
      panel.querySelector('strong').textContent = name
      const km = distanceKm(miles)
      panel.querySelector('.passage-water').textContent = `${water} · ${km}`
      panel.title = `${ship.name} · ${shipSpeed(ship.cruise)} cruise · ${water} at ${Math.round(factor * 100)}% · ${watchHours} h/day`
      select.value = ship.realm
      panel.querySelector('img').src = 'folio/art/tools/ship-' + ship.image + '.jpg'
      panel.querySelector('.passage-eta').innerHTML = `<b>ETA ${duration}</b><span>${shipSpeed(knots)}</span>`
      let note = watchHours === 24
        ? `${Math.round(factor * 100)}% of cruise · 24 h/day`
        : 'Inland craft · hypothetical · 8 h/day'
      if (ship.fuel) {
        const range = distanceKm(steamRange(ship, factor))
        note = voyage.backupMiles
          ? `${range} steam → ${ship.fuel.backup.toLowerCase()}`
          : `${ship.fuel.kind} · ${range} range`
        if (watchHours === 8) note += ' · inland'
        panel.title += ` · ${distanceKm(voyage.steamMiles)} on steam · ${distanceKm(voyage.backupMiles)} on ${ship.fuel.backup.toLowerCase()}`
      }
      panel.querySelector('.passage-watch').textContent = note
      return panel
    }
    let pin = pins.get(id)
    if (!pin) {
      pin = document.createElement('button')
      pin.className = 'sailing-time'
      pin.dataset.a = 'voyage:' + id
      layer.append(pin)
      pins.set(id, pin)
    }
    if (pin.dataset.ship !== ship.realm) {
      pin.dataset.ship = ship.realm
      pin.title = `${name} · ${ship.name} · ${duration} at ${shipSpeed(knots)}`
      pin.setAttribute('aria-label', 'Show ' + pin.title)
      pin.innerHTML = icon('Sailboat', 13) + duration
    }
    return pin
  }
  function update(routes, selectedSpot, occupied, bounds) {
    layer.hidden = !routes.length
    if (layer.hidden) return
    const shown = new Set()
    for (const route of routes) {
      const spot = route.selected ? selectedSpot : timePosition(route, occupied, bounds)
      if (!spot) continue
      const pin = marker(route)
      if (!route.selected) occupied.push(spot.box)
      shown.add(pin)
      if (pin.dataset.side !== spot.side) pin.dataset.side = spot.side
      if (route.selected) {
        pin.classList.toggle('compact-eta', spot.small)
        pin.style.setProperty('--reach', spot.reach + 'px')
      }
      pin.style.transform = `translate3d(${spot.x}px,${spot.y}px,0) translate(-50%,-50%)`
    }
    if (panel.hidden === shown.has(panel)) panel.hidden = !panel.hidden
    for (const pin of pins.values()) {
      const hide = !shown.has(pin)
      if (pin.hidden !== hide) pin.hidden = hide
    }
  }
  return { layer, update }
}
