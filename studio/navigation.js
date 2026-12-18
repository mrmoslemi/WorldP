import { shipSpeed } from './ships.js'
import { views, globeLimits } from './globe-view.js'
import { kingdoms } from './atlas-data.js'
import { geographic, rad } from './geography.js'
import { passages, passagePoints, voyages } from './sailing.js'

const crossings = {
  'tala-aksara': ['Tala – Aksara', 81, -17, 1.65],
  'kemet-intara': ['Kemet – Intara', -32, 9, 2.45],
  'alba-itza': ['Alba – Itza', -42, 37, 1.85],
  atlantic: ['Atlantic crossings', -33, 3, 1.27],
  pacific: ['Pacific crossings', -151, 11, 1.09],
}

const layers = [
  ['labels', 'Labels', 'MapPin'],
  ['borders', 'Borders', 'Map'],
  ['palaces', 'Palaces', 'Crown'],
  ['sites', 'Cities & sites', 'Landmark'],
  ['mountains', 'Mountains', 'MountainSnow'],
  ['forests', 'Forests', 'Trees'],
  ['rivers', 'Rivers', 'Waves'],
  ['clouds', 'Clouds', 'CloudCheck'],
  ['roads', 'Land routes', 'Route'],
  ['sailing', 'Sailing routes', 'Sailboat'],
]
const play =
  '<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 2.8Q5 1 7 2l10 7q1 1 0 2L7 18Q5 19 5 17Z"/></svg>'
const pause =
  '<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="4" y="2" width="4" height="16" rx="1"/><rect x="12" y="2" width="4" height="16" rx="1"/></svg>'
const angle =
  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18M3 19 19 4M13 19a10 10 0 0 0-2.9-7.1"/><path d="M14 4h5v5"/></svg>'
const rose = `<svg width="54" height="54" viewBox="-30 -30 60 60" fill="none" aria-hidden="true">
 <circle r="26" stroke="#f4d296" stroke-opacity=".4" stroke-dasharray="1 3.08"/>
 <path d="M0-15 6 1 0-1 -6 1Z" fill="#ffdb93"/><path d="M0 16 6 1 0-1 -6 1Z" fill="#778587"/>
 <circle r="2.1" fill="#15222a" stroke="#ecd29b"/>
 <text y="-17" font-size="9" font-family="Inter" fill="#ffdfa1" text-anchor="middle" font-weight="600">N</text>
 </svg>`

export function navigatorUI(btn, icon) {
  const cmd = (key, label, html, css = '') => btn('view:' + key, label, html, css)
  const slider = (id, label, min, max) => `<label class="v-range" for="${id}"><span>${label}</span>
    <input id="${id}" type="range" min="${min}" max="${max}" step="1" value="0">
    <output for="${id}">0°</output></label>`
  return `<nav id="controls" aria-label="Map controls">
    <div id="compass" aria-label="Rotate the map">
      ${cmd('north', 'Turn north', icon('ChevronDown', 17))}
      ${cmd('left', 'Rotate left', icon('ChevronLeft', 17))}
      ${cmd('upright', 'North up (0)', rose)}
      ${cmd('right', 'Rotate right', icon('ChevronRight', 17))}
      ${cmd('south', 'Turn south', icon('ChevronDown', 17))}
    </div>
    ${btn('out', 'Zoom out', icon('Minus'))}
    <output id="scale" aria-label="Zoom and detail"><strong>1.0×</strong><span>Realms</span></output>
    ${btn('in', 'Zoom in', icon('Plus'))}
    <hr>
    ${cmd('tiltStep', 'Change tilt (T)', angle + '<span>Tilt</span>', 'tilt')}
    ${cmd('spin', 'Auto-rotate (Space)', play + '<span>Spin</span>', 'spin')}
    <hr>
    ${cmd('menu', 'View options (V)', icon('Camera', 18) + '<span>View</span>' + icon('ChevronDown', 14), 'options')}
    ${cmd('layers', 'Map layers', icon('Layers3', 18) + '<span>Layers</span>', 'map-layers')}
    ${btn('fit', 'Reset view (R)', icon('Focus', 19))}
    <section id="camera" aria-label="View options" hidden>
      <div class="v-header"><h2>View options</h2>${cmd('close', 'Close view options', icon('X'))}</div>
      <div class="v-camera">
      <div class="jump global">${icon('LocateFixed', 17)}
        <select id="jump" aria-label="Fly to a place">
          <option value="">Fly to a place…</option>
          <optgroup label="Royal seats">${kingdoms.map((r) => `<option value="${r.slug}">${r.seat} · ${r.name}</option>`).join('')}</optgroup>
          <optgroup label="Sailing routes">${Object.entries(crossings)
            .map(([id, [label]]) => `<option value="globe/${id}">${label}</option>`)
            .join('')}</optgroup>
          <optgroup label="Landscapes">${Object.entries(views)
            .map(([id, [label]]) => `<option value="globe/${id}">${label}</option>`)
            .join('')}</optgroup>
        </select>
      </div>
      ${slider('tilt', 'Tilt', 0, 60)}
      ${slider('bearing', 'Bearing', -180, 180)}
      <div class="v-angles">${cmd('upright', 'Look straight down with north up', 'North up')}${cmd('angled', 'Oblique view', 'Angled')}${cmd('horizon', 'Low angle view', 'Low angle')}</div>
      <small>Light</small>
      <div class="light">${[
        ['day', 'Sun', 'Day'],
        ['sunset', 'Sunset', 'Dusk'],
        ['night', 'Moon', 'Night'],
      ]
        .map(([key, img, t]) => cmd(key, t, icon(img, 16) + t))
        .join('')}</div>
      <div class="gestures">${icon('Mouse', 16)}<span>Drag to move · Shift-drag to tilt and rotate</span></div>
    </div>
    <div class="layer-list">
      <div class="layers">${layers.map(([key, title, glyph]) => cmd(key, title, icon(glyph, 18) + '<span>' + title + '</span><i aria-hidden="true"></i>', ['labels', 'roads'].includes(key) ? '' : 'global')).join('')}</div>
      <div class="jump global voyage-list">${icon('Route', 17)}
        <select id="overland" aria-label="Road times"></select>
      </div>
      <div class="jump global voyage-list">${icon('Sailboat', 17)}
        <select id="voyage" aria-label="Sailing times"></select>
      </div>
      <p class="global">Select a sailing route on the globe to change ships and compare travel times.</p>
      <div class="layer-actions global">${cmd('bare', 'Hide all layers', 'Hide all')}${cmd('all', 'Show all layers', 'Show all')}${cmd('standard', 'Restore default layers', icon('RotateCcw', 14) + ' Defaults')}</div>
    </div>
    </section>
  </nav>`
}
// All named flights are addressable. Keeping seat paths separate also
// distinguishes the court of Tala from the wider Tala and Sunda vista.
export function destination(path) {
  const [, part, slug] = path.split('/')
  if (part === 'seat') {
    const court = kingdoms.find((r) => r.slug === slug)
    return court ? [...court.center, 4.2, 20] : null
  }
  if (Object.hasOwn(crossings, part)) {
    const [route, ...framing] = crossings[part]
    return [...framing, 0, route]
  }
  const voyage = voyages.find((v) => v.id === part)
  if (voyage) {
    // Frame the middle of the sailed course, including bends and the date line.
    const path = passagePoints(passages[voyage.name])
    const { x, z } = geographic(path[Math.floor(path.length / 2)])
    const angle = (voyage.miles / 60) * rad
    // On a narrow screen the time may have to sit beyond a north-south
    // course. Leave space above and below its ports for the label.
    const latitudeSpan = Math.abs(path[0].y - path.at(-1).y)
    const extent = latitudeSpan > Math.sin(angle / 2) * 1.35 ? 0.68 : 0.81
    return [x, z, Math.min(globeLimits.max, extent / Math.sin(angle / 2)), 0, voyage.name]
  }
  const target = views[part === 'sahul' ? 'tala' : part]
  return Array.isArray(target) ? target.slice(1) : null
}
export function cameraControls(scene, regional, visit) {
  const root = document.querySelector('#controls')
  const get = (selector) => root.querySelector(selector)
  const button = (key) => get('[data-a="view:' + key + '"]')
  const panel = get('#camera')
  const zoom = get('#scale strong'),
    level = get('#scale span'),
    compass = get('#compass svg[width="54"]')
  const sliders = ['tilt', 'bearing'].map((id) => get('#' + id))
  const menu = button('menu'),
    zoomIn = get('[data-a="in"]'),
    zoomOut = get('[data-a="out"]')
  const layerButton = button('layers')
  layerButton.setAttribute('aria-controls', 'camera')
  layerButton.setAttribute('aria-expanded', 'false')
  menu.setAttribute('aria-controls', 'camera')
  menu.setAttribute('aria-expanded', 'false')
  let current = { tilt: 0, bearing: 0 }
  function open(on, refocus = false, mode = panel.dataset.mode || 'menu') {
    const filtering = mode === 'layers'
    if (on) {
      panel.dataset.mode = mode
      panel.querySelector('h2').textContent = filtering ? 'Map layers' : 'View options'
      panel.setAttribute('aria-label', panel.querySelector('h2').textContent)
      panel.scrollTop = 0
      button('close').title = filtering ? 'Close map layers' : 'Close view options'
      button('close').setAttribute('aria-label', button('close').title)
    }
    panel.hidden = !on
    menu.setAttribute('aria-expanded', String(on && !filtering))
    layerButton.setAttribute('aria-expanded', String(on && filtering))
    if (refocus) (filtering ? layerButton : menu).focus({ preventScroll: true })
  }
  document.addEventListener('pointerdown', (e) => {
    if (!root.contains(e.target)) open(false)
  })
  document.addEventListener('focusin', (e) => {
    if (!root.contains(e.target)) open(false)
  })
  for (const slider of sliders) slider.oninput = () => scene()?.view(slider.id, Number(slider.value))
  function fly(path) {
    scene().view('fly', destination(path))
    visit(path)
    if (!panel.hidden) open(false, true)
  }
  function showVoyages(available) {
    const select = get('#voyage')
    select.replaceChildren(new Option((available[0]?.ship.name || 'Sailing times') + ' · ' + available.length + ' routes', ''))
    let group
    for (const { water, knots, id, name, duration, ship } of available) {
      const label = ship.fuel ? water : water + ' · ' + shipSpeed(knots)
      if (group?.label !== label) {
        group = document.createElement('optgroup')
        group.label = label
        select.append(group)
      }
      group.append(new Option(name + ' · ' + duration, 'globe/' + id))
    }
  }
  function showRoads(book, visitRoad) {
    const select = get('#overland')
    let count = 0
    for (const r of kingdoms) {
      const group = document.createElement('optgroup')
      group.label = r.name + ' · On foot / fast horse'
      for (const road of book.get(r.slug)) {
        group.append(new Option(`${road.name} · ${road.foot}d / ${road.horse}d`, r.slug + '/' + road.id))
        count++
      }
      select.append(group)
    }
    select.prepend(new Option('Road times · ' + count + ' routes', '', true, true))
    select.onchange = () => {
      if (select.value) visitRoad(select.value)
      select.value = ''
    }
  }
  for (const select of [get('#jump'), get('#voyage')]) {
    select.onchange = () => {
      const value = select.value
      if (!value) return
      fly(value.startsWith('globe/') ? value : 'globe/seat/' + value)
      select.value = ''
    }
  }
  function action(key) {
    switch (key) {
      case 'menu':
      case 'layers':
        return open(panel.hidden || panel.dataset.mode !== key, false, key)
      case 'close':
        return open(false, true)
      case 'day':
      case 'sunset':
      case 'night':
        return scene().view('light', key)
      case 'tiltStep':
        return scene().view('angle', current.tilt < 15 ? 34 : current.tilt < 50 ? 60 : 0)
      case 'angled':
        return scene().view('angle', 35)
      case 'horizon':
        return scene().view('angle', 60)
      case 'clockwise':
        return scene().view('roll', 15)
      case 'counter':
        return scene().view('roll', -15)
      default:
        return scene().view(key)
    }
  }
  function update(info) {
    const { settings, bearing, spinning } = info
    const region = !!regional()
    if (current.spinning !== spinning) {
      const spin = button('spin')
      spin.innerHTML = (spinning ? pause : play) + '<span>' + (spinning ? 'Pause' : 'Spin') + '</span>'
      spin.title = spinning ? 'Pause rotation (Space)' : 'Auto-rotate (Space)'
      spin.setAttribute('aria-label', spin.title)
      spin.setAttribute('aria-pressed', String(spinning))
    }
    const label = info.zoom.toFixed(1) + '×',
      text = region ? 'Region' : info.level
    if (zoom.textContent !== label) zoom.textContent = label
    if (level.textContent !== text) level.textContent = text
    if (document.body.dataset.detail !== text) document.body.dataset.detail = text
    const atMax = info.zoom >= (region ? 24 : globeLimits.max) - 0.0001
    const atMin = info.zoom <= (region ? 1 : globeLimits.min) + 0.0001
    if (zoomIn.disabled !== atMax) zoomIn.disabled = atMax
    if (zoomOut.disabled !== atMin) zoomOut.disabled = atMin
    if (current.bearing !== bearing) compass.style.transform = 'rotate(' + -bearing + 'deg)'
    if (current.region !== region) {
      sliders[0].min = region ? 5 : 0
      sliders[0].max = region ? 67 : 60
      for (const [key, caption] of [
        ['north', region ? 'Look down' : 'Turn north'],
        ['south', region ? 'Lower view' : 'Turn south'],
      ]) {
        button(key).title = caption
        button(key).setAttribute('aria-label', caption)
      }
    }
    for (const slider of sliders) {
      const value = String(Math.round(info[slider.id]))
      if (slider.value !== value) slider.value = value
      if (slider.nextElementSibling.textContent !== value + '°')
        slider.nextElementSibling.textContent = value + '°'
    }
    const signature = JSON.stringify(settings)
    if (current.settings !== signature) {
      for (const key of ['day', 'sunset', 'night', ...layers.map(([key]) => key)]) {
        button(key).setAttribute('aria-pressed', String(settings[key] ?? settings.light === key))
      }
      document.querySelector('#labels').hidden = !settings.labels
      document.querySelector('#lettering').toggleAttribute('hidden', !settings.labels)
    }
    current = { ...info, region, settings: signature }
  }
  return {
    update,
    action,
    fly,
    showVoyages,
    showRoads,
    close: () => open(false),
    isOpen: () => !panel.hidden,
  }
}
