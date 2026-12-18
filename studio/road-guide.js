import { dailyPace } from './roads.js'

// A walking figure and a horse in profile fit on the line even when a
// full caption would hide the next bend. Keep both modes in the same order.
const glyphs = {
  foot: '<circle cx="13" cy="4" r="2"/><path d="M5 13l1-4 5-2 4 5 4 1M11 8l-1 6 5 3 1 5M10 14l-2 4-4 3"/>',
  horse:
    '<path d="M4 21c0-6 7-5 7-11l-5 4-4-3 6-7 1-3 3 4c7 1 9 8 9 16H4Z"/><path d="M14 6c3 3 4 6 4 10M8 8h.4"/>',
  bridge: '<path d="M2 9h20M2 19h3v-4a7 5 0 0 1 14 0v4h3M4 9V5m16 4V5m-8 4V6M3 6h18M8 20q2-2 4-1t4-1"/>',
}
const sign = (key, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[key]}</svg>`
const days = (n) => n + (n === 1 ? ' day' : ' days')
const distance = (road) => road.km.toLocaleString('en-US') + ' km'
const times = (road) => `${sign('foot')}${road.foot}d${sign('horse')}${road.horse}d`
const description = (road) =>
  `${road.name} · ${distance(road)} · ${days(road.foot)} on foot · ${days(road.horse)} by fast horse`

export function fromSite(roads, index, places, btn) {
  const local = roads.filter((r) => index === r.from || index === r.to)
  if (!local.length) return ''
  return (
    '<div class="from-site"><small>Roads from here</small>' +
    local
      .map((r) => {
        const next = places[index === r.from ? r.to : r.from].name
        return btn('road:' + r.id, 'Show ' + description(r), `<span>${next}</span>${times(r)}`, 'to-site')
      })
      .join('') +
    '</div>'
  )
}

export function roadPanel(roads, selected, crossing, btn, icon) {
  const key = `<div class="road-key">
    <span>${sign('foot')}On foot <b>${dailyPace.foot} km/day</b></span>
    <span>${sign('horse')}Fast horse <b>${dailyPace.horse} km/day</b></span>
    <p>Includes nights at rest. High passes take longer.</p></div>`
  const active =
    selected &&
    `<section class="road-card">
    <div><small>${selected.royal ? 'Royal Road' : 'Land route'} · ${distance(selected)}</small>
    ${btn('all-roads', 'Back to all roads', icon('X', 15))}</div>
    <h3>${selected.name}</h3>
    <div class="road-compare">
      <span>${sign('foot', 20)}On foot<b>${days(selected.foot)}</b></span>
      <span>${sign('horse', 20)}Fast horse<b>${days(selected.horse)}</b></span>
    </div>
    <div class="road-stops">
      ${btn('road:' + selected.id, 'Fit full road', icon('Route', 15) + 'Full road', crossing < 0 ? 'chosen' : '')}
      ${selected.bridges
        .map(({ style }, i) => {
          const name = style + ' bridge' + (selected.bridges.length > 1 ? ' ' + (i + 1) : '')
          return btn('bridge:' + i, 'See ' + name, sign('bridge') + name, crossing === i ? 'chosen' : '')
        })
        .join('')}
    </div>
  </section>`
  return `<div class="road-list">${active || key}
    ${roads
      .filter((r) => r !== selected)
      .map((r) => {
        const bridges = r.bridges.length
        return btn(
          'road:' + r.id,
          'Show ' + description(r),
          `
        <span><b>${r.name}</b>
        <span class="road-summary">${times(r)}<i>${distance(r)}</i>
          ${bridges ? sign('bridge') + bridges : ''}
        </span></span>${icon('ChevronRight', 15)}`,
          'entry road-row',
        )
      })
      .join('')}
    ${selected ? key : ''}</div>`
}

export function roadSpot({ points, selected }, occupied, { right, bottom }) {
  const visible = points.filter(({ x, y }) => x > 0 && x < right && y > 70 && y < bottom)
  if (visible.length < 2) return
  const dx = visible.at(-1).x - visible[0].x,
    dy = visible.at(-1).y - visible[0].y
  const span = Math.hypot(dx, dy)
  if (span < (selected ? 84 : 145)) return
  const w = 57,
    h = 15
  for (const t of [0.5, 0.41, 0.59, 0.33, 0.67, 0.25, 0.75]) {
    const { x, y } = visible[Math.round((visible.length - 1) * t)]
    if (x < w + 8 || x > right - w - 8 || y < 72 + h || y > bottom - h) continue
    const box = [x - w, x + w, y - h, y + h]
    if (occupied.some(([l, r, a, b]) => box[1] > l && box[0] < r && box[3] > a && box[2] < b)) continue
    return { x, y, box }
  }
}

export function roadLabels() {
  const layer = document.createElement('div')
  layer.id = 'road-times'
  const pins = new Map()
  function update(lines, occupied, bounds) {
    const shown = new Set()
    for (const line of lines) {
      const { road, selected } = line
      const spot = roadSpot(line, occupied, bounds)
      if (!spot) continue
      const action = road.realm ? 'overland:' + road.realm + '/' + road.id : 'road:' + road.id
      let pin = pins.get(action)
      if (!pin) {
        pin = document.createElement('button')
        pin.dataset.a = action
        pin.className = 'road-time'
        pin.innerHTML = times(road)
        pin.title = description(road)
        pin.setAttribute('aria-label', 'Show ' + pin.title)
        layer.append(pin)
        pins.set(action, pin)
      }
      pin.classList.toggle('selected', !!selected)
      pin.style.transform = `translate3d(${Math.round(spot.x)}px,${Math.round(spot.y)}px,0) translate(-50%,-50%)`
      shown.add(pin)
      occupied.push(spot.box)
    }
    for (const pin of pins.values()) {
      const hide = !shown.has(pin)
      if (pin.hidden !== hide) pin.hidden = hide
    }
  }
  return { layer, update }
}
