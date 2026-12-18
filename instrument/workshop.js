import { trace, setting } from './mechanism.js'
import { icon } from '../folio/ui.js'
import { realms } from '../studio/realms.js'
import { sun, wrap, rad, mod } from './sky.js'
import { reading, dayMs, varaDay, camDay, nowruzOffset } from './receiver.js'
import { instruments } from './dials.js'
import { viewer } from './view.js'
import { pieces, leaves } from './book.js'
const $ = (q) => document.querySelector(q)
const all = (q) => [...document.querySelectorAll(q)]
const on = (el, active) => el.setAttribute('aria-pressed', String(active))
for (const el of all('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
function sky() {
  let marks = ''
  let seed = 550
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 790; i++) {
    const x = rand() * 1400 - 700,
      y = rand() * 1000 - 500,
      r = rand() ** 4 * 1.1 + 0.35
    marks += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" opacity="' + (rand() * 0.45 + 0.06) + '"/>'
    if (r > 1.3)
      marks += '<path d="M' + x + ' ' + (y - 5) + 'l.7 4 4 .8-4 .8-.7 4-.7-4-4-.8 4-.8Z" opacity=".62"/>'
  }
  let rings = ''
  for (const r of [308, 342, 350, 448, 452]) rings += '<circle r="' + r + '"/>'
  for (let i = 0; i < 360; i++)
    rings += '<path transform="rotate(' + i + ')" d="M0 -350v' + (i % 15 ? (i % 5 ? -4 : -9) : -20) + '"/>'
  for (let j = 0; j < 6; j++) rings += '<ellipse rx="465" ry="176" transform="rotate(' + j * 30 + ')"/>'
  $('#sky').innerHTML =
    '<g fill="#eacc92">' +
    marks +
    '</g><g stroke="#c1aa75" fill="none" stroke-width=".8" opacity=".19">' +
    rings +
    '</g>'
}
sky()
let model
try {
  model = viewer($('#model'))
} catch (error) {
  console.warn(error)
  $('#warning').textContent = 'The 3D view requires WebGL 2. The build guide and book remain available.'
}
$('#reset').onclick = () => model?.reset()
$('#plus').onclick = () => model?.magnify(1.2)
$('#minus').onclick = () => model?.magnify(1 / 1.2)
$('#top').onclick = () => model?.top()
$('#crown').onclick = () => {
  if ($('#light').getAttribute('aria-pressed') !== 'true') $('#light').click()
  model?.top()
  scrollTo(0, 0)
}
$('#light').onclick = (e) => {
  const active = e.currentTarget.getAttribute('aria-pressed') !== 'true'
  on(e.currentTarget, active)
  model?.light(active)
}
function enlarge(active) {
  document.body.classList.toggle('enlarged', active)
  on($('#expand'), active)
  $('#expand').innerHTML = active ? icon('X') : icon('Expand')
  $('#expand').title = active ? 'Restore panels' : 'Enlarge viewer'
  $('#expand').setAttribute('aria-label', $('#expand').title)
  scrollTo(0, 0)
}
$('#expand').onclick = () => enlarge(!document.body.classList.contains('enlarged'))
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') enlarge(false)
  if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault()
    parent.postMessage({ type: 'search' }, location.origin)
  }
})
const input = (id) => $('#' + id).valueAsNumber
const angle = (n) => n.toFixed(2) + '°'
const slider = (el) => el.style.setProperty('--at', (el.value / el.max) * 100 + '%')
const field = (key, value) => '<div>' + key + '<span>' + value + '</span></div>'
const output = (value, label) => '<span>' + value + '<small>' + label + '</small></span>'
const draw = instruments()
const stations = realms.map((r) => [r.seat + ' · ' + r.name, ...r.center])
stations.push(['Sea passage · Western ocean', -28, 35])
$('#station').innerHTML =
  stations.map(([name], i) => '<option value="' + i + '">' + name + '</option>').join('') +
  '<option value="-1">Custom coordinates</option>'
$('#station').value = realms.findIndex((r) => r.seat === 'Vara')
const station = () => stations[+$('#station').value] || ['Custom', input('longitude'), input('latitude')]

// The epoch is local to this browser. Wall time continues while the tab sleeps.
const key = 'world-p.vara-noon.v2'
let epoch,
  stored = true
function setNoon(day) {
  epoch = { day, ms: Date.now() }
  try {
    localStorage.setItem(key, JSON.stringify(epoch))
  } catch {
    stored = false
  }
}
try {
  epoch = JSON.parse(localStorage.getItem(key))
} catch {}
if (!epoch || !Number.isFinite(epoch.ms) || !Number.isInteger(epoch.day) || epoch.day < 1 || epoch.day > 365)
  setNoon(camDay(1))
let flat = true,
  north = true,
  preview = 0,
  fast = false,
  at = 0
const previewRate = 3600
function elapsed() {
  return Date.now() - epoch.ms + preview + (fast ? (Date.now() - at) * (previewRate - 1) : 0)
}
function update() {
  const dt = elapsed(),
    demo = fast || preview !== 0
  const bias = input('bias'),
    variation = input('variation')
  const sky = reading(epoch.day, dt)
  const dial = reading(epoch.day, dt + (Number.isFinite(bias) ? bias : 0) * 1000)
  const ticks = dt + (Number.isFinite(bias) ? bias : 0) * 1000
  dial.uniform = mod((360 * ticks) / dayMs, 360)
  draw(
    { ...dial, turnDays: dial.turnDays - nowruzOffset, day: varaDay(epoch.day + Math.floor(ticks / dayMs)), phase: dial.uniform },
    flat,
    north,
  )
  $('#running').textContent = demo ? 'Time preview' : stored ? 'Running · 1×' : 'Session only'
  $('#play').textContent = fast ? 'Pause' : 'Fast forward'
  $('#live').disabled = !demo
  $('#preview').textContent = demo
    ? 'Preview · ' + (fast ? previewRate + '× speed' : 'offset held') + '. Live returns to the saved dial.'
    : 'One turn per 24 mean hours · Zero set at Vara noon.'
  $('#custom').hidden = $('#station').value !== '-1'
  const [, lon, lat] = station()
  const valid = ['#bias', '#variation', ...($('#custom').hidden ? [] : ['#latitude', '#longitude'])].every(
    (id) => $(id).validity.valid,
  )
  const ready = valid && flat && north
  // Only the sky simulator has access to station coordinates and the imposed field.
  const source = valid ? sun(lat, lon, sky.season, sky.clock) : null
  const route = source ? trace(source.alt, source.az - variation + (north ? 0 : 42), dial, flat) : {}
  const mechanism = setting(dial)
  const { spot } = route
  const fmt = (v, a, b) => Math.abs(v).toFixed(1) + '° ' + (v < 0 ? b : a)
  const inRange = valid && lat >= 24 && lat <= 40 && Math.abs(source.H) <= 5.0001
  let report = '',
    title = '',
    details = '',
    answer = ''
  $('#offset').textContent = ''
  if (!ready) {
    title = valid ? 'Awaiting alignment' : 'Check the sky settings'
    report = !valid
      ? 'Review the simulation inputs.'
      : flat
        ? 'Align the case with true north. A compass needs local magnetic correction.'
        : 'Level the platform until the bubble is centred.'
  } else if (!spot) {
    title = route.reason === 'night' ? 'Night watch' : 'Outside the mirror’s field'
    report =
      route.reason === 'night'
        ? 'The clock and globe still turn. Preview local noon for sunlight.'
        : 'The reflected ray misses the stop or globe. The useful window is near local solar noon at 24°–40° N.'
  } else {
    title = inRange ? 'Sun mark · approximate' : 'Outside tested range'
    answer = output(fmt(route.lat, 'N', 'S'), 'Latitude') + output(fmt(route.lon, 'E', 'W'), 'Longitude')
    report = inRange
      ? 'The mirror sends sunlight through the eye onto the moving map. Read nearest local noon.'
      : 'A spot is visible, but may be far from the true site. Test within 20 minutes of local noon at 24°–40° N.'
    if (variation || bias) report += ' The simulated heading or clock is offset.'
    $('#offset').textContent =
      'Simulated errors · ' +
      angle(route.lat - lat) +
      ' latitude and ' +
      angle(wrap(route.lon - lon)) +
      ' longitude.'
  }
  if (source)
    details =
      field('Sun altitude', angle(source.alt)) +
      field('True bearing', angle(source.az)) +
      field('Local hour angle', angle(source.H)) +
      field('Solar declination', angle(dial.dec)) +
      field('Mirror slope', angle(mechanism.pitch / rad)) +
      field('Pinhole east shift', mechanism.dx.toFixed(2) + ' mm') +
      field('Mirror to eye', spot ? route.mirror.distanceTo(route.eye).toFixed(1) + ' mm' : 'No beam') +
      field('Eye to globe', spot ? route.spot.distanceTo(route.eye).toFixed(1) + ' mm' : 'No beam')
  $('#values').innerHTML = details
  $('#resultTitle').textContent = title
  $('#message').textContent = report
  $('#coordinates').innerHTML = answer
  const readingMap = $('#top').getAttribute('aria-pressed') === 'true'
  $('#beam').hidden = $('#crown').hidden = !model || (!readingMap && (!ready || !spot))
  $('#transit').disabled = !valid
  model?.show({ ...dial, route, flat, north, sourceRay: route.incident })
}
$('#level').onclick = () => {
  flat = true
  update()
}
$('#align').onclick = () => {
  north = true
  update()
}
function move() {
  flat = north = false
  if (innerWidth <= 760) scrollTo(0, 0)
  if ($('#top').getAttribute('aria-pressed') === 'true') model?.reset()
  update()
}
$('#move').onclick = move
$('#station').onchange = move
for (const id of ['latitude', 'longitude', 'variation', 'bias'])
  $('#' + id).oninput = () => {
    update()
  }
$('#clean').onclick = () => {
  $('#variation').value = $('#bias').value = 0
  update()
}
$('#transit').onclick = () => {
  fast = false
  const [, lon] = station()
  let ms = Date.now() - epoch.ms + preview
  for (let i = 0; i < 4; i++) {
    const d = reading(epoch.day, ms)
    ms -= (wrap(d.phase + lon - 54) * dayMs) / 360
  }
  preview = ms - (Date.now() - epoch.ms)
  update()
}
$('#beam').onclick = () => {
  $('#crown').click()
  update()
}
$('#showEye').onclick = () => go('parts/4')
$('#synchronise').onclick = () => {
  $('#firstDay').value = varaDay(epoch.day + Math.floor((Date.now() - epoch.ms) / dayMs))
  $('#commission').hidden = !$('#commission').hidden
}
$('#cancel').onclick = () => ($('#commission').hidden = true)
$('#commission').onsubmit = (e) => {
  e.preventDefault()
  setNoon(camDay(input('firstDay')))
  $('#commission').hidden = true
  $('#bias').value = $('#variation').value = 0
  $('#station').value = realms.findIndex((r) => r.seat === 'Vara')
  flat = north = true
  $('#live').onclick()
}
$('#live').onclick = () => {
  preview = 0
  fast = false
  update()
}
for (const [id, step] of [['#skip', 600000], ['#hourSkip', dayMs / 24], ['#daySkip', dayMs]]) {
  $(id).onclick = () => {
    if (fast) $('#play').onclick()
    preview += step
    update()
  }
}
$('#play').onclick = () => {
  if (fast) preview += (Date.now() - at) * (previewRate - 1)
  else at = Date.now()
  fast = !fast
  update()
}
update()
function tick() {
  if (!document.hidden) update()
  setTimeout(tick, fast ? 100 : 1000)
}
tick()
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) update()
})
function tab(id) {
  for (const b of all('[data-tab]')) on(b, b.dataset.tab === id)
  for (const page of all('#pages>section')) page.hidden = page.id !== id
}
const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
$('#pieces').innerHTML = pieces
  .map(
    ([title], i) =>
      '<button data-part="' +
      i +
      '"><b>' +
      roman[i] +
      '</b>' +
      title +
      icon('ChevronRight', 16) +
      '</button>',
  )
  .join('')
$('#leaves').innerHTML = leaves
  .map(([title], i) => '<option value="' + i + '">' + roman[i] + ' · ' + title + '</option>')
  .join('')
let page = 0,
  part = -1
function inspect(i, spread = 0) {
  part = i
  model?.inspect(i, spread)
  on($('#whole'), i < 0 && !spread)
  on($('#apart'), i < 0 && spread > 0)
  $('#separation').hidden = !spread
  slider($('#split'))
  for (const btn of all('[data-part]')) on(btn, +btn.dataset.part === i)
  const el = $('#detail')
  if (i < 0) {
    el.innerHTML = '<p>Choose an assembly to lift it from the frame and examine it from every side.</p>'
    return
  }
  const [, dims, desc] = pieces[i]
  let link = leaves.findIndex((leaf) => leaf[2] === i)
  el.innerHTML =
    '<div class="over">' +
    dims +
    '</div><p>' +
    desc +
    '</p>' +
    '<button id="read">Read leaf ' +
    roman[link] +
    ' ' +
    icon('ArrowRight', 15) +
    '</button>'
  $('#read').onclick = () => go('book/' + (link + 1))
}
$('#kitLink').onclick = () => go('build')
$('#seeDrive').onclick = () => go('parts/7')
$('#seeGlobe').onclick = () => go('parts/3')
$('#showRack').onclick = () => go('parts/5')
$('#section').onclick = (e) => {
  if ($('#top').getAttribute('aria-pressed') === 'true') model?.reset()
  const active = e.currentTarget.getAttribute('aria-pressed') !== 'true'
  if (active && $('#light').getAttribute('aria-pressed') !== 'true') $('#light').click()
  model?.section(active)
}
function manuscript(i) {
  const [, title, , fig, a, b, c, note] = leaves[i]
  return (
    '<h2>' +
    title +
    '</h2><p>' +
    a +
    '</p>' +
    fig +
    '<p>' +
    b +
    '</p><p>' +
    c +
    '</p><small>' +
    note +
    '</small>'
  )
}
$('#print').onclick = () => {
  $('#printPages').innerHTML = leaves
    .map((leaf, i) => '<article>Vara · The Sun Globe · ' + roman[i] + manuscript(i) + '</article>')
    .join('')
  window.print()
}
function leaf(i) {
  page = i
  $('#leaves').value = i
  $('#prev').disabled = !i
  $('#next').disabled = i === leaves.length - 1
  const assembly = leaves[i][2]
  const focus = $('#bookFocus')
  focus.hidden = assembly < 0 || !model
  function illustrate(whole) {
    model?.inspect(whole ? -1 : assembly)
    if (assembly < 0) return
    focus.innerHTML =
      icon('Layers', 14) +
      (whole ? 'Isolate ' + pieces[assembly][0].toLowerCase() : 'Show the whole instrument')
    focus.onclick = () => illustrate(!whole)
  }
  illustrate(false)
  $('#text').innerHTML = manuscript(i)
  $('#turn').innerHTML =
    '<button>' +
    (i === leaves.length - 1 ? 'Return to the instrument' : 'Next · ' + leaves[i + 1][0]) +
    icon('ArrowRight', 15) +
    '</button>'
}
function route(path) {
  update()
  const [id, n] = path.split('/')
  const k = Number(n) - 1
  if (document.body.classList.contains('enlarged')) enlarge(false)
  if (id === 'build') {
    tab('build')
    model?.inspect(n === 'clock' ? 1 : -1)
  } else if (id === 'parts') {
    tab('parts')
    const split = n === 'exploded' ? Math.max(0.05, input('split') / 100) : 0
    if (split) $('#split').value = split * 100
    inspect(pieces[k] ? k : -1, split)
  } else if (id === 'book') {
    tab('book')
    leaf(leaves[k] ? k : 0)
  } else {
    tab('observe')
    model?.inspect(-1)
  }
  $('#pages').scrollTop = 0
  scrollTo(0, 0)
}
function go(path) {
  route(path)
  parent.postMessage({ type: 'address', path }, location.origin)
}
for (const btn of all('[data-tab]'))
  btn.onclick = () => go(btn.dataset.tab === 'observe' ? '' : btn.dataset.tab)
for (const btn of all('[data-part]'))
  btn.onclick = () => go(+btn.dataset.part === part ? 'parts' : 'parts/' + (+btn.dataset.part + 1))
$('#whole').onclick = () => go('parts')
$('#apart').onclick = () => go('parts/exploded')
$('#split').oninput = (e) => {
  slider(e.target)
  model?.spread(input('split') / 100)
}
$('#prev').onclick = () => go('book/' + page)
$('#next').onclick = () => go('book/' + (page + 2))
$('#leaves').onchange = (e) => go('book/' + (+e.target.value + 1))
$('#turn').onclick = () => go(page === leaves.length - 1 ? '' : 'book/' + (page + 2))
addEventListener('message', (e) => {
  if (e.source === parent && e.origin === location.origin && e.data?.type === 'route') route(e.data.path)
})
route(location.hash.slice(1))
