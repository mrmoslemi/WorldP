import { loadCatalog, portrait, slug, survey } from '../folio/catalog.js'
import { letterMap } from './lettering.js'
import { sailingLabels, timePosition } from './voyage-labels.js'
import { roadLabels, roadPanel, fromSite } from './road-guide.js'
import { icons } from './vendor/icons.js'
import { kingdoms, byId, bySlug, route, shortcuts, globeSites } from './atlas-data.js'
import { navigatorUI, cameraControls, destination } from './navigation.js'
import { makeExplorer } from './explore.js'
import { courts } from './courts.js'
const $ = (s) => document.querySelector(s)
const icon = (name, size = 18) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[name] +
  '</svg>'
const face = (r) =>
  '<img class="dynasty" alt="" style="--realm:' + r.color + '" src="' + portrait(r.sovereign) + '">'
const btn = (a, t, content, cls = '') =>
  '<button data-a="' +
  a +
  '" class="' +
  cls +
  '" title="' +
  t +
  '" aria-label="' +
  t +
  '">' +
  content +
  '</button>'
const crest =
  '<svg width="47" height="47" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="M28 1 54 28 28 55 2 28Z" stroke-width="1.3"/><path d="M28 5 50 28 28 51 6 28Z" stroke-opacity=".6"/><path d="M16 21a13 13 0 0 1 24 0M28 11v9m-6-6 2 6m10-6-2 6M9 34l11-12 5 6 6-10 15 16M14 37h28M20 41h16M25 45h6"/><path d="m18 34 13-16-3 10 5 6Zm-7 0 9-12-3 10Z" fill="currentColor"/><circle cx="28" cy="3" r="2" fill="currentColor"/></svg>'
const glyph = {
  palace: 'Crown',
  city: 'Castle',
  temple: 'Landmark',
  tower: 'Flag',
  grove: 'Trees',
  ruins: 'Mountain',
}
const desc = {
  palace: 'Great palace',
  city: 'City',
  temple: 'Temple',
  tower: 'Watchtower',
  grove: 'Sacred forest',
  ruins: 'Ancient ruins',
}
const times = sailingLabels(icon, (ship) => {
  scene.setShip(ship)
  camera.showVoyages(scene.voyages)
})
const landTimes = roadLabels()
const labels = $('#labels'),
  ui = $('#ui')
let scene,
  realm = null,
  picked = null,
  province = null,
  chapter = 'places',
  selectedRoad = null,
  bridge = -1,
  drawer = false
ui.innerHTML =
  '<header></header><aside></aside>' +
  navigatorUI(btn, icon) +
  '<div id="hint"></div><div id="wait">' +
  crest +
  '<h2>The Whispering Flames</h2><small>Opening the atlas</small></div>'
const camera = cameraControls(
  () => scene,
  () => realm,
  (path) => address(true, path),
)
function localAnimals() {
  return survey(realm, province?.id)
}
function houseStory() {
  const url = './#realm/' + realm.slug
  const members = catalog.casts.get(realm.slug)
  return `<div class="story">
   <small>${realm.culture}</small><h2>${realm.epithet}</h2><p>${realm.story}</p>
   <a class="read" target="_top" href="${url}">Realm guide ${icon('ArrowUpRight', 15)}</a>
   <small>House of ${realm.house} · ${members.length}</small>
   <div class="lineage">${members.map((c) => `<a href="./#character/${c.id}" target="_top" title="${c.title}"><img src="${c.image}" alt=""><span>${c.local}</span></a>`).join('')}</div>
   <small>${realm.people} · ${realm.height}</small><p>${realm.form}</p><p>Inspired by <i>${realm.species}</i></p>
   ${btn('compare', 'Compare all eleven peoples', icon('UserRound') + ' Compare peoples', 'compare')}
   <a class="read" href="./#doc/Origins/${realm.name}" target="_top">Myths and sources ${icon('BookOpen', 15)}</a></div>`
}
function wildlifePanel() {
  const region = realm.slug + (province ? '/' + province.id : '')
  const filter = realm.provinces
    ? `<select id="survey-area" aria-label="Wildlife district">
    <option value="">All of ${realm.name}</option>
    ${realm.provinces.map((p) => `<option value="${p.id}" ${p === province ? 'selected' : ''}>${p.title}</option>`).join('')}
    </select>`
    : ''
  const rows = localAnimals()
    .map(
      (a, i) =>
        btn(
          'animal:' + i,
          'Locate ' + a.name,
          `<img src="${a.image}" alt=""><span><b>${a.name}</b><small>${a.habitat}</small></span>${icon('Focus', 16)}`,
          'entry beast' + (picked === i ? ' current' : ''),
        ) +
        (picked !== i
          ? ''
          : `<div class="detail"><p>${a.note}</p>
      <a class="read" href="./#animal/${a.id}" target="_top">Field guide ${icon('ArrowUpRight', 15)}</a></div>`),
    )
    .join('')
  return `<div class="wild">${filter}<a class="read" href="./#animals/${region}" target="_top">${province?.name || realm.name} · Bestiary ${icon('ArrowUpRight', 15)}</a>${rows}</div>`
}
function nav() {
  const wild = chapter === 'wildlife'
  document.body.classList.toggle('regional', !!realm)
  document.body.classList.toggle('drawer', drawer)
  document.body.classList.toggle('tracking', wild)
  document.body.classList.toggle('travelling', chapter === 'roads')
  document.body.classList.toggle('visiting', picked !== null && chapter === 'places' && !drawer)
  $('header').innerHTML = realm
    ? btn('world', 'Return to globe', icon('ChevronLeft') + icon('Globe2') + ' Globe', 'back') +
      '<div class="pager">' +
      btn('prev', 'Previous realm', icon('ChevronLeft')) +
      btn('list', 'All eleven realms', '<span>' + realm.name + '</span>' + icon('ChevronDown', 16)) +
      btn('next', 'Next realm', icon('ChevronRight')) +
      '</div>'
    : '<div id="title"><div><small>80,000 AF</small><h1>World atlas</h1></div></div>' +
      '<a class="chart-link" href="./#chart" target="_top" title="Open the Aren world chart">' +
      icon('Map', 17) +
      '<span>Flat map</span></a>' +
      btn('list', 'Browse the eleven realms', icon('Crown') + ' Realms', 'open-list')
  if (realm && ['nareth', 'oraya', 'glaciera', 'suyin', 'sahul', 'torun', 'karsen'].includes(realm.id))
    $('header').insertAdjacentHTML(
      'beforeend',
      '<div class="ice-key">' + icon('MountainSnow', 22) + 'Unclaimed ice</div>',
    )
  $('#hint').innerHTML = realm
    ? 'Drag to pan &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; Shift-drag to orbit'
    : 'Drag to spin &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; Shift-drag to tilt'
  const side = $('aside')
  if (!realm || drawer) {
    side.innerHTML =
      '<div class="heading"><div><small>Royal seats</small><h2>Eleven realms</h2></div>' +
      (drawer ? btn('list', 'Close list', icon('X')) : icon('Crown', 26)) +
      '</div><div class="scroll">' +
      route
        .map((r) =>
          btn(
            'realm:' + r.id,
            'Visit ' + r.name,
            face(r) +
              '<span><b>' +
              r.name +
              '</b><small>' +
              r.people +
              '</small></span><kbd>' +
              shortcuts[r.index] +
              '</kbd>',
            'entry',
          ),
        )
        .join('') +
      '</div>' +
      btn('compare', 'Compare all eleven peoples', icon('UserRound') + ' Compare peoples', 'compare')
    return
  }
  const views = (realm.provinces || [])
    .map((p) =>
      btn(
        'province:' + p.id,
        'Explore ' + p.title,
        icon('Focus', 15) + p.name,
        'province ' + (p === province ? 'current' : ''),
      ),
    )
    .join('')
  const locations = realm.places
    .map((p, i) => {
      const inside = ({ bounds: [w, s, e, n] }) => p.x >= w && p.x <= e && p.z >= s && p.z <= n
      const area = realm.provinces?.find(inside)
      if (province && picked !== i && !inside(province)) return ''
      return (
        btn(
          'site:' + i,
          'Visit ' + p.name,
          icon(glyph[p.kind]) +
            '<span><b>' +
            p.name +
            '</b><small>' +
            (i === 0 ? realm.palace : desc[p.kind] + (area && !area.outlook ? ' · ' + area.name : '')) +
            '</small></span>' +
            icon('ChevronRight', 15),
          'entry site ' + (picked === i ? 'current' : ''),
        ) +
        (picked === i
          ? '<div class="detail"><small>' +
            desc[p.kind] +
            '</small><p>' +
            p.story +
            '</p>' +
            fromSite(scene.roads, i, realm.places, btn) +
            btn('fit', 'Fit entire realm', icon('Focus') + ' Entire realm') +
            '</div>'
          : '')
      )
    })
    .join('')
  const places =
    (views ? '<div class="views">' + views + '</div>' : '') +
    (province && picked === null ? '<p class="province-story">' + province.story + '</p>' : '') +
    locations
  side.innerHTML = `<a target="_top" class="heading ruler" href="./#realm/${realm.slug}" title="Open the realm guide">
   ${face(realm)}<div><small>${realm.place}</small><h2>${realm.people}</h2><span>${realm.ruler} · House of ${realm.house}</span></div></a>
   <div class="tabs">${[
     ['places', 'Places'],
     ['roads', 'Roads'],
     ['dynasty', 'Court'],
     ['wildlife', 'Wildlife'],
   ]
     .map(([id, t]) => btn(id, t, t, chapter === id ? 'chosen' : ''))
     .join('')}</div>
   <div class="scroll">${
     chapter === 'places'
       ? places
       : wild
         ? wildlifePanel()
         : chapter === 'roads'
           ? roadPanel(scene.roads, selectedRoad, bridge, btn, icon)
           : houseStory()
   }</div>
   ${btn('fit', 'Fit entire realm', icon('Focus') + ' Entire realm', 'overview')}`
  if (picked !== null) side.querySelector('.detail')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function makeLabels() {
  const wild = chapter === 'wildlife'
  labels.innerHTML = realm
    ? (wild ? localAnimals() : realm.places)
        .map((p, i) =>
          btn(
            (wild ? 'animal:' : 'site:') + i,
            p.name,
            icon(wild ? 'PawPrint' : glyph[p.kind], 15) + p.name,
            'pin ' + (wild ? 'animal' : p.kind),
          ),
        )
        .join('')
    : kingdoms
        .map((r) =>
          btn(
            'realm:' + r.id,
            'Enter ' + r.name,
            face(r) +
              '<span><b>' +
              r.name +
              '</b><small class="sovereign">' +
              r.ruler +
              '</small><small class="capital">' +
              r.seat +
              '</small></span>',
            'pin people',
          ),
        )
        .join('')
  if (!realm)
    labels.insertAdjacentHTML(
      'beforeend',
      globeSites
        .map(({ realm: r, site: p }, i) =>
          btn(
            'landmark:' + i,
            'Visit ' + p.name + ' in ' + r.name,
            icon(glyph[p.kind], 14) + p.name,
            'pin world-site ' + p.kind,
          ),
        )
        .join(''),
    )
  for (const el of labels.children) el.insertAdjacentHTML('beforeend', '<i class="leader"></i>')
  if (!realm) labels.append(times.layer)
  if (realm)
    for (const { id } of realm.gates) {
      const target = byId.get(id)
      labels.insertAdjacentHTML(
        'beforeend',
        btn('realm:' + id, 'Cross to ' + target.name, icon('ArrowUpRight', 18) + target.name, 'gate'),
      )
    }
  labels.append(landTimes.layer)
}

// A label can be clear while the line joining it to its site passes
// through another label. Test the segment against both pairs of sides.
function crosses(a, b, [left, right, top, bottom]) {
  const x = b.x - a.x || 1e-6,
    y = b.y - a.y || 1e-6
  const l = (left - a.x) / x,
    r = (right - a.x) / x,
    t = (top - a.y) / y,
    u = (bottom - a.y) / y
  return Math.max(0, Math.min(l, r), Math.min(t, u)) < Math.min(1, Math.max(l, r), Math.max(t, u))
}
function sideOfLine(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}
function project(points, gates, notes, zoom, voyages, roads) {
  const overview = !realm && document.body.dataset.detail === 'World'
  const names = chapter === 'wildlife' ? localAnimals() : realm?.places
  const narrow = innerWidth < 800
  const right = innerWidth - (narrow ? 4 : realm ? 312 : innerWidth >= 1100 ? 244 : 5)
  const bottom =
    innerHeight -
    (narrow
      ? chapter === 'dynasty'
        ? innerHeight * 0.53 + 16
        : chapter === 'wildlife' || chapter === 'roads'
          ? Math.min(innerHeight * 0.41, 310) + (chapter === 'roads' ? 75 : 22)
          : realm && picked !== null
            ? Math.min(246, innerHeight * 0.38) + 60
            : realm
              ? 162
              : 85
      : realm
        ? 82
        : 104)
  // Keep type clear of the actual courts, including the upper ends of the flags.
  const occupied = points
    .filter((p) => p && p.depth > 0.12)
    .map((p) => [
      p.x - p.radius,
      p.x + p.radius,
      Math.min(p.top, p.y - p.radius * 0.46),
      p.y + p.radius * 0.7,
    ])
  const bounds = { right, bottom, zoom }
  // Keep the crossing itself clear of captions, especially in the bridge view.
  for (const { spans } of roads) {
    const r = realm ? 9 * zoom : 2 * zoom
    for (const { x, y } of spans) occupied.push([x - r, x + r, y - r, y + r])
  }
  const currentVoyage = voyages.find((v) => v.selected)
  const selectedTime = currentVoyage && timePosition(currentVoyage, occupied, bounds)
  if (selectedTime) occupied.push(selectedTime.box)
  const crossing = currentVoyage?.points || []
  // Let both ends of a selected voyage stay visible even on narrow screens.
  for (let i = 0; i < crossing.length; i++) {
    const a = crossing[i - 1] || crossing[i],
      b = crossing[i]
    occupied.push([
      Math.min(a.x, b.x) - 7,
      Math.max(a.x, b.x) + 7,
      Math.min(a.y, b.y) - 7,
      Math.max(a.y, b.y) + 7,
    ])
  }
  if (innerWidth >= 800) occupied.push([0, 140, innerHeight - 153, innerHeight])
  if (chapter === 'roads' && bridge < 0) landTimes.update(roads, occupied, bounds)
  // Reserve the smaller lakes at overview scale, where a single site name
  // could otherwise hide a whole basin. Leave the feature lettering free.
  const pools = notes
    .filter(({ name }) => name === 'Salt Mirror' || name === 'Twin Lakes')
    .map(({ a, b }) => [
      Math.min(a.x, b.x) - 5,
      Math.max(a.x, b.x) + 5,
      Math.min(a.y, b.y) - 4,
      Math.max(a.y, b.y) + 4,
    ])
  let leaders = []
  const pins = []
  // Crowns take priority, followed by cities and other sites on the near hemisphere.
  // At world scale retain the nearest courts. Let names enter in order of
  // depth instead of filling the oceans with distant labels at once.
  const budget = realm
    ? Infinity
    : overview
      ? Math.round(3 + (zoom - 0.6) * 10)
      : Math.round(8 + Math.max(0, zoom - 1.6) * (narrow ? 4 : 8))
  const globeRank = ({ p, i }) =>
    !p
      ? 0
      : p.depth + (i < kingdoms.length ? 3 : globeSites[i - kingdoms.length].site.kind === 'city' ? 1 : 0)
  const order = points
    .map((p, i) => ({ p, i }))
    .sort((a, b) => {
      if (!realm) return globeRank(b) - globeRank(a)
      const priority = (i) =>
        i === picked || (selectedRoad && (i === selectedRoad.from || i === selectedRoad.to)) ? 1 : 0
      return priority(b.i) - priority(a.i) || a.i - b.i
    })
  for (const { p, i } of order) {
    const el = labels.children[i]
    if (!el) continue
    if (
      pins.length >= budget ||
      (narrow && selectedRoad && i !== selectedRoad.from && i !== selectedRoad.to) ||
      (narrow && chapter === 'dynasty' && i !== 0) ||
      !p ||
      p.depth < 0.14 ||
      p.x < 0 ||
      p.x > right + 18 ||
      p.y < 0 ||
      p.y > bottom + 25
    ) {
      if (!el.hidden) el.hidden = true
      continue
    }
    const location = !realm && i >= kingdoms.length ? globeSites[i - kingdoms.length].site : null
    const half = overview
      ? kingdoms[i].name.length * 4 + 16
      : location
        ? Math.max(33, location.name.length * (narrow ? 3.5 : 4.15) + 23)
        : realm
          ? narrow
            ? Math.max(33, names[i].name.length * 3.23 + 19)
            : Math.max(43, names[i].name.length * 4.3 + 21)
          : narrow
            ? kingdoms[i].id === 'sahul'
              ? 65
              : 50
            : kingdoms[i].id === 'sahul'
              ? 87
              : 69
    const h = overview || realm || location ? 32 : narrow ? 40 : 54
    const gap = p.radius + half + 8
    const candidates = [
      [p.x, Math.min(p.top, p.y - p.radius * 0.46) - h / 2 - 13],
      [p.x, p.y + h / 2 + p.radius * 0.7 + 8],
      [p.x - gap, p.y - 4],
      [p.x + gap, p.y - 4],
    ]
    for (let delta of [30, -30, 65, -65, 97, -97]) {
      candidates.push([p.x - gap, p.y + delta], [p.x + gap, p.y + delta])
    }
    // Dense coastlines can leave no horizontal space at phone widths.
    for (const d of location ? [60, 92] : [60, 92, 124, 156]) {
      for (const sign of [-1, 1]) {
        const y = p.y + sign * d
        candidates.push(
          [p.x, y],
          [p.x - half * 0.55, y],
          [p.x + half * 0.55, y],
          [p.x - gap * 1.65, y],
          [p.x + gap * 1.65, y],
        )
      }
    }
    if (narrow && realm) {
      for (const d of [38, 56, 76, 96, 116, 136, 156, 176, 196]) {
        for (let x = half + 6; x <= right - half - 5; x += 14) {
          candidates.push([x, p.y - d], [x, p.y + d])
        }
      }
    }
    const legal = candidates.filter(
      ([x, y]) =>
        x - half > 4 &&
        x + half < right &&
        y - h / 2 > (narrow ? 64 : 59) &&
        y + h / 2 < bottom &&
        !occupied.some(
          ([l, r, t, b]) => x + half > l - 3 && x - half < r + 3 && y + h / 2 > t - 3 && y - h / 2 < b + 3,
        ),
    )
    const clear = pools.length
      ? legal.filter(
          ([x, y]) =>
            !pools.some(([l, r, t, b]) => x + half > l && x - half < r && y + h / 2 > t && y - h / 2 < b),
        )
      : legal
    if (!legal.length) {
      if (!el.hidden) el.hidden = true
      continue
    }
    pins.push({ p, i, el, half, h, candidates: clear.length ? clear : legal })
  }
  // Try the edges first as well as the court first. Crowded peninsulas can
  // otherwise leave a coastal settlement with a label across the continent.
  const compact = realm && narrow
  const trials = [pins]
  if (compact && pins.length > 4) {
    for (const rank of [
      (p) => p.x,
      (p) => -p.x,
      (p) => -p.y,
      (p) => p.y,
      (p) => -Math.abs(p.x - right / 2),
      (p) => Math.abs(p.y - (bottom + 75) / 2),
    ]) {
      trials.push(
        [...pins].sort((a, b) => (a.i === picked ? -1 : b.i === picked ? 1 : rank(a.p) - rank(b.p))),
      )
    }
  }
  const staticCount = occupied.length
  let chosen = [],
    minCost = Infinity
  for (const trial of trials) {
    const placed = []
    occupied.length = staticCount
    leaders = []
    let total = 0
    for (const pin of trial) {
      const { p, half, h, candidates } = pin
      const available = candidates.filter(
        ([x, y]) =>
          !occupied.some(
            ([l, r, t, b], index) =>
              index >= staticCount &&
              x + half > l - 3 &&
              x - half < r + 3 &&
              y + h / 2 > t - 3 &&
              y - h / 2 < b + 3,
          ),
      )
      if (!available.length) {
        total += 10000
        continue
      }
      let loc = available[0]
      if (realm && narrow) {
        let best = Infinity
        for (const [x, y] of available) {
          const q = { x, y },
            rect = [x - half, x + half, y - h / 2, y + h / 2]
          let cost =
            Math.hypot(x - p.x, y - p.y) +
            (y > p.y ? 12 : 0) +
            ((p.y - (bottom + 75) / 2) * (y - p.y) < 0 ? 46 : 0)
          if (cost >= best) continue
          for (const block of occupied) {
            if (p.x >= block[0] && p.x <= block[1] && p.y >= block[2] && p.y <= block[3]) continue
            if (crosses(p, q, block)) cost += 175
          }
          for (const [a, b] of leaders) {
            if (crosses(a, b, rect)) cost += 230
            if (
              sideOfLine(a, b, p) * sideOfLine(a, b, q) < 0 &&
              sideOfLine(p, q, a) * sideOfLine(p, q, b) < 0
            )
              cost += 160
          }
          if (cost < best) {
            best = cost
            loc = [x, y]
          }
        }
        total += best
        leaders.push([p, { x: loc[0], y: loc[1] }])
      }
      const [x, y] = loc
      occupied.push([x - half, x + half, y - h / 2, y + h / 2])
      placed.push({ ...pin, loc })
    }
    if (total < minCost) {
      minCost = total
      chosen = placed
    }
  }
  occupied.length = staticCount
  leaders = []
  const displayed = new Set(chosen.map((pin) => pin.el))
  for (const { el } of pins) {
    const hide = !displayed.has(el)
    if (el.hidden !== hide) el.hidden = hide
  }
  for (const { el, p, i, half, h, loc } of chosen) {
    leaders.push([p, { x: loc[0], y: loc[1] }])
    el.classList.toggle('active', i === picked)
    const [x, y] = loc
    el.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-50%)'
    occupied.push([x - half, x + half, y - h / 2, y + h / 2])
    const stroke = el.querySelector('.leader')
    const dx = p.x - x,
      dy = p.y - y
    const dist = Math.hypot(dx, dy)
    const border = Math.min(half / Math.max(0.001, Math.abs(dx)), h / 2 / Math.max(0.001, Math.abs(dy)))
    stroke.style.width = Math.max(0, dist * (1 - border) - p.radius * 0.63) + 'px'
    stroke.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad) translateX(' + dist * border + 'px)'
  }
  // Light edge lettering is only for the overview. Labels for the
  // physical places get priority at every viewport size.
  gates.forEach((g, i) => {
    const el = labels.children[points.length + i]
    el.hidden = true
    if (!g || (narrow && (innerHeight < 600 || chapter === 'dynasty'))) return
    const width = narrow ? 44 : 62
    const candidates = [[g.x, g.y]]
    const vertical = Math.abs(realm.gates[i].dir[0]) === 1
    for (const delta of [44, -44, 80, -80, 120, -120]) {
      candidates.push(vertical ? [g.x, g.y + delta] : [g.x + delta, g.y])
    }
    for (const delta of [40, 82, 124, 160, 200, 240]) {
      const [x, z] = realm.gates[i].dir
      candidates.push([g.x + x * delta, g.y + z * delta], [g.x, g.y + delta], [g.x, g.y - delta])
    }
    const match = candidates
      .map(([u, v]) => {
        const x = Math.min(right - width - 10, Math.max(width + 9, u))
        return [x, Math.min(bottom - 22, Math.max(x < 436 ? 92 : 72, v))]
      })
      .find(
        ([x, y]) =>
          !leaders.some(([a, b]) => crosses(a, b, [x - width, x + width, y - 19, y + 19])) &&
          !occupied.some(([l, r, t, b]) => x + width > l && x - width < r && y + 19 > t && y - 19 < b),
      )
    if (!match) return
    const [x, y] = match
    el.hidden = false
    el.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-50%)'
    el.querySelector('svg').style.transform = 'rotate(' + g.angle + 'rad)'
    occupied.push([x - width, x + width, y - 19, y + 19])
  })
  if (!realm) times.update(voyages, selectedTime, occupied, bounds)
  if (chapter !== 'roads') landTimes.update(chapter === 'places' ? roads : [], occupied, bounds)
  else if (bridge >= 0) landTimes.update([], occupied, bounds)
  letterMap(notes, occupied, right, bottom)
}
let catalog,
  syncing = false
function address(record = true, globe = '') {
  document.title = realm ? realm.name + ' · ' + realm.people : 'World atlas'
  const parts = realm ? [realm.slug] : globe ? [globe] : []
  if (province) parts.push(province.id)
  if (chapter === 'wildlife') {
    parts.push('wildlife')
    if (picked !== null) parts.push(localAnimals()[picked].id)
  } else if (chapter === 'roads') {
    parts.push('roads')
    if (selectedRoad) parts.push(selectedRoad.id)
    if (bridge >= 0) parts.push('bridge', String(bridge + 1))
  } else if (chapter === 'dynasty') parts.push('court')
  else if (picked !== null) parts.push('site', slug(realm.places[picked].name))
  const path = parts.join('/')
  history.replaceState(null, '', location.pathname + (path ? '#' + path : ''))
  if (record && !syncing) parent.postMessage({ type: 'address', path }, location.origin)
}
function updateLabels() {
  if (chapter !== 'roads') {
    selectedRoad = null
    bridge = -1
  }
  nav()
  makeLabels()
  scene.track(
    chapter === 'wildlife' ? localAnimals() : null,
    province?.id,
    chapter === 'dynasty',
    chapter === 'roads',
  )
}
function show(r, record = true, regionId) {
  camera.close()
  const change = realm !== r
  realm = r || null
  province = realm?.provinces?.find((p) => p.id === regionId) || null
  drawer = false
  chapter = 'places'
  picked = null
  if (change) scene.switchMap(realm)
  if (province) scene.frame(province.bounds)
  else if (!change) scene.reset()
  updateLabels()
  address(record)
}
function restore(path = location.hash.slice(1)) {
  syncing = true
  try {
    const [id, ...parts] = path.split('/')
    const r = bySlug.get(id) || byId.get(id)
    const area = r?.provinces?.find((p) => p.id === parts[0])
    if (area) parts.shift()
    show(r, false, area?.id)
    const [part, key] = parts
    if (r && part === 'site') {
      const i = r.places.findIndex((p) => slug(p.name) === key)
      if (i >= 0) pick(i)
    }
    if (r && part === 'wildlife') {
      tab('wildlife')
      const i = localAnimals().findIndex((a) => a.id === key)
      if (i >= 0) track(i)
    }
    if (r && part === 'court') tab('dynasty')
    if (r && part === 'roads') road(key, parts[2] === 'bridge' ? Number(parts[3]) - 1 : -1)
    if (id === 'globe') {
      const target = destination(path)
      if (target) scene.faceGlobe(...target)
      address(false, path)
    }
  } finally {
    syncing = false
  }
}
function pick(index) {
  if (!realm) {
    if (index < kingdoms.length) return show(kingdoms[index])
    const location = globeSites[index - kingdoms.length]
    show(location.realm, false)
    return pick(location.index)
  }
  drawer = false
  chapter = 'places'
  picked = index
  updateLabels()
  scene.focus(index)
  address()
}
function track(index) {
  picked = index
  drawer = false
  nav()
  scene.locate(index)
  address()
}
function tab(value) {
  if (chapter === value) return
  if (value === 'roads') return road()
  if (picked !== null || selectedRoad) province ? scene.frame(province.bounds) : scene.reset()
  picked = null
  chapter = value
  updateLabels()
  address()
}
function road(id, span = -1) {
  camera.close()
  drawer = false
  picked = province = null
  chapter = 'roads'
  selectedRoad = scene.roads.find((r) => r.id === id) || null
  bridge = selectedRoad?.bridges[span] ? span : -1
  if (!selectedRoad) scene.reset()
  scene.follow(selectedRoad, bridge)
  updateLabels()
  address()
}
function openRoad(path) {
  const [slug, id] = path.split('/')
  show(bySlug.get(slug), false)
  road(id)
}
function fit() {
  show(realm)
}
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== parent || e.data?.type !== 'route') return
  const path = e.data.path
  if (scene) restore(path)
  else history.replaceState(null, '', location.pathname + '#' + path)
})

function step(n) {
  const i = realm ? route.indexOf(realm) : n > 0 ? -1 : 0
  show(route[(i + n + route.length) % route.length])
}
function act(value) {
  if (!scene) return
  const [action, id] = value.split(':')
  switch (action) {
    case 'view':
      return camera.action(id)
    case 'voyage':
      return camera.fly('globe/' + id)
    case 'overland':
      return openRoad(id)
    case 'all-roads':
      return road()
    case 'road':
      return road(id)
    case 'bridge':
      return road(selectedRoad.id, Number(id))
    case 'clear-voyage':
      scene.view('clearVoyage')
      return address()
    case 'landmark':
      return pick(kingdoms.length + Number(id))
    case 'realm':
      return show(byId.get(id))
    case 'province':
      return show(realm, true, province?.id === id && picked === null ? undefined : id)
    case 'animal':
      return track(+id)
    case 'site':
      return pick(+id)
    case 'world':
      return show(null)
    case 'fit':
      return fit()
    case 'in':
      return scene.zoom(1.37)
    case 'out':
      return scene.zoom(0.73)
    case 'prev':
      return step(-1)
    case 'next':
      return step(1)
    case 'list':
      camera.close()
      drawer = !drawer
      return nav()
    case 'compare':
      return courts(face, icon, (r) => show(byId.get(r.id)))
    case 'places':
    case 'roads':
    case 'dynasty':
    case 'wildlife':
      return tab(action)
  }
}
document.addEventListener('click', (event) => {
  const action = event.target.closest('[data-a]')?.dataset.a
  if (action) act(action)
})
document.addEventListener('change', (e) => {
  if (e.target.id !== 'survey-area') return
  const area = e.target.value
  show(realm, false, area)
  tab('wildlife')
  $('#survey-area').focus({ preventScroll: true })
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && camera.isOpen()) {
    camera.action('close')
    return
  }
  if (e.target.matches('select,input')) return
  if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault()
    return parent.postMessage({ type: 'search' }, location.origin)
  }
  if (!scene || e.metaKey || e.ctrlKey || e.altKey || $('#courts[open]')) return
  if (e.key.toUpperCase() === 'U') return show(byId.get('sahul'), true, 'sunda')
  const shortcut = shortcuts.indexOf(e.key.toUpperCase())
  if (shortcut >= 0) return show(kingdoms[shortcut])
  const k = e.key.toLowerCase()
  if (k === 'escape') {
    if (drawer) {
      drawer = false
      return nav()
    }
    if (bridge >= 0) return road(selectedRoad.id)
    if (selectedRoad) return road()
    if (chapter !== 'places') return tab('places')
    if (picked !== null && province) return show(realm, true, province.id)
    if (picked !== null || province) return fit()
    if (realm) return show(null)
  }
  if (k === ' ' && e.target.closest('button,a')) return
  const action = {
    arrowright: realm ? 'next' : 'view:right',
    arrowleft: realm ? 'prev' : 'view:left',
    arrowup: 'view:north',
    arrowdown: 'view:south',
    q: 'view:counter',
    e: 'view:clockwise',
    t: 'view:tiltStep',
    v: 'view:menu',
    l: 'view:labels',
    0: 'view:upright',
    ' ': 'view:spin',
    g: 'world',
    r: 'fit',
    b: 'list',
    '+': 'in',
    '=': 'in',
    '-': 'out',
  }[k]
  if (action) {
    e.preventDefault()
    act(action)
  }
})
addEventListener('popstate', () => {
  if (scene) restore()
})
async function init() {
  catalog = await loadCatalog()
  scene = await makeExplorer($('#world'), {
    view: camera.update,
    pick,
    road,
    overland: openRoad,
    voyage: (id) => camera.fly('globe/' + id),
    project,
    fit: () => {
      if (selectedRoad) road()
      else if (picked !== null || province) fit()
    },
  })
  camera.showVoyages(scene.voyages)
  camera.showRoads(scene.book, openRoad)
  restore()
  requestAnimationFrame(() => requestAnimationFrame(() => $('#wait').remove()))
}
init().catch((e) => {
  console.error(e)
  const panel = $('#wait')
  panel.classList.add('map-error')
  panel.innerHTML =
    crest +
    '<h2>The 3D atlas couldn’t open</h2><p></p><a target="_top" class="chart-link" href="./#chart">Open the flat map</a><a target="_top" class="chart-link" href="./#realms">Browse the realms</a>'
  panel.querySelector('p').textContent = /webgl/i.test(e.message)
    ? 'This browser needs WebGL 2 for the globe. The flat map and the illustrated guides are still available.'
    : e.message
})
