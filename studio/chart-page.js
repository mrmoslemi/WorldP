import { displayField } from './display-field.js'
import { makeChart } from './manuscript.js'
import { layout, vara } from './projection.js'

const $ = (q) => document.querySelector(q)
const page = $('#chart'),
  view = $('#viewport')
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
let sheet = layout(location.hash === '#north-up'),
  { width: W, height: H } = sheet,
  render,
  x = W / 2,
  y = H / 2,
  s = 1,
  whole = true
const fit = () => Math.max(0.01, Math.min((view.clientWidth - 12) / W, (view.clientHeight - 20) / H))
const reading = () => clamp(((view.clientWidth - 20) / W) * 2.45, 0.95, 1.45)
function draw() {
  const w = view.clientWidth,
    h = view.clientHeight
  const dx = Math.min(W / 2, w / (2 * s)),
    dy = Math.min(H / 2, h / (2 * s))
  x = clamp(x, dx, W - dx)
  y = clamp(y, dy, H - dy)
  page.style.width = W * s + 'px'
  page.style.height = H * s + 'px'
  page.style.transform = 'translate(' + Math.round(w / 2 - x * s) + 'px,' + Math.round(h / 2 - y * s) + 'px)'
  $('#minus').disabled = s <= fit() + 0.00001
  $('#plus').disabled = s >= 2.99
}
function mode(all) {
  whole = all
  document.body.classList.toggle('whole', all)
  const title = all ? 'Read map' : 'Full map'
  $('#fit span').textContent = title
  $('#fit').setAttribute('aria-label', title)
  $('#fit').title = title
}
function fitChart(all) {
  mode(all)
  ;[x, y] = all ? [W / 2, H / 2] : sheet.onPage(...vara)
  s = all ? fit() : Math.max(fit(), reading())
  draw()
}
function zoom(by, clientX, clientY) {
  const rect = view.getBoundingClientRect()
  const u = clientX == null ? 0 : clientX - rect.x - rect.width / 2
  const v = clientY == null ? 0 : clientY - rect.y - rect.height / 2
  const next = clamp(s * by, fit(), Math.max(3, fit()))
  if (next <= fit() + 0.00001) return fitChart(true)
  if (whole) mode(false)
  // Keep the spot under the cursor fixed as the map changes size.
  x += u * (1 / s - 1 / next)
  y += v * (1 / s - 1 / next)
  s = next
  draw()
}
const contacts = new Map()
let tap = null
view.onpointerdown = (e) => {
  view.setPointerCapture(e.pointerId)
  tap = whole && !contacts.size ? [e.clientX, e.clientY] : null
  contacts.set(e.pointerId, { x: e.clientX, y: e.clientY })
}
view.onpointermove = (e) => {
  const old = contacts.get(e.pointerId)
  if (!old) return
  const a = e.clientX,
    b = e.clientY
  if (tap && Math.hypot(a - tap[0], b - tap[1]) > 5) tap = null
  const other = [...contacts.values()].find((p) => p !== old)
  if (other) {
    const from = Math.hypot(old.x - other.x, old.y - other.y)
    if (from > 1) zoom(Math.hypot(a - other.x, b - other.y) / from, (a + other.x) / 2, (b + other.y) / 2)
  } else {
    x -= (a - old.x) / s
    y -= (b - old.y) / s
    draw()
  }
  contacts.set(e.pointerId, { x: a, y: b })
}
view.onpointercancel = (e) => {
  tap = null
  contacts.delete(e.pointerId)
}
view.onpointerup = (e) => {
  contacts.delete(e.pointerId)
  if (whole && tap) {
    const r = page.getBoundingClientRect()
    const X = (tap[0] - r.left) / s,
      Y = (tap[1] - r.top) / s
    if (X >= 0 && X <= W && Y >= 0 && Y <= H) {
      mode(false)
      s = Math.max(reading(), fit())
      x = X
      y = Y
      draw()
    }
  }
  tap = null
}
view.ondblclick = (e) => zoom(whole ? Math.max(1.8, reading() / s) : 1.6, e.clientX, e.clientY)
view.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    const n = e.deltaMode ? 24 : 1
    if (whole && e.deltaY >= 0) return
    const speed = e.ctrlKey || e.metaKey ? 0.006 : 0.0026
    zoom(Math.exp(clamp(-n * e.deltaY * speed, -0.65, 0.65)), e.clientX, e.clientY)
  },
  { passive: false },
)
function renderSheet() {
  render(sheet)
  const north = sheet.northUp
  document.body.classList.toggle('north-up', north)
  const label = north ? 'Sunset up' : 'North up'
  const title = 'Rotate 90° to ' + label.toLowerCase() + ' (R)'
  $('#rotate span').textContent = label
  $('#rotate').title = title
  $('#rotate').setAttribute('aria-label', title)
  page.setAttribute(
    'aria-label',
    north
      ? 'The eleven realms with north at the top and east on the right.'
      : 'The eleven realms in Aren orientation. Sunset above, sunrise below, south to the left, north to the right.',
  )
}
function orient(northUp) {
  if (sheet.northUp === northUp) return
  const focus = sheet.onSurvey(x, y)
  sheet = layout(northUp)
  W = sheet.width
  H = sheet.height
  ;[x, y] = sheet.onPage(...focus)
  if (!render) return
  renderSheet()
  if (whole || s <= fit()) fitChart(true)
  else draw()
}
function turn() {
  orient(!sheet.northUp)
  parent.postMessage({ type: 'address', path: sheet.northUp ? 'north-up' : '' }, location.origin)
  history.replaceState(null, '', location.pathname + location.search + (sheet.northUp ? '#north-up' : ''))
}
window.addEventListener('hashchange', () => orient(location.hash === '#north-up'))
$('#rotate').onclick = turn
$('#minus').onclick = () => zoom(0.75)
$('#plus').onclick = () => zoom(1.35)
$('#fit').onclick = () => fitChart(!whole)
$('#save').onclick = () => {
  const name = sheet.northUp ? 'The World from Vara (North up).png' : 'The World from Vara.png'
  page.toBlob((blob) => {
    if (!blob) return
    const a = document.createElement('a')
    a.download = name
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  })
}
window.addEventListener('keydown', (e) => {
  if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault()
    return parent.postMessage({ type: 'search' }, location.origin)
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key.toLowerCase() === 'r') {
    if (!e.repeat) turn()
  } else if (e.key === '+' || e.key === '=') zoom(1.3)
  else if (e.key === '-') zoom(0.75)
  else if (e.key === 'Home') {
    ;[x, y] = sheet.onPage(...vara)
  } else if (e.key === 'End') y = H
  else if (e.key === 'ArrowDown' || e.key === 'PageDown')
    y += (e.key === 'PageDown' ? view.clientHeight * 0.8 : 85) / s
  else if (e.key === 'ArrowUp' || e.key === 'PageUp')
    y -= (e.key === 'PageUp' ? view.clientHeight * 0.8 : 85) / s
  else if (e.key === 'ArrowRight') x += 85 / s
  else if (e.key === 'ArrowLeft') x -= 85 / s
  else if (e.key === 'Escape') fitChart(true)
  else return
  e.preventDefault()
  draw()
})
window.addEventListener('resize', () => {
  s = whole ? fit() : Math.max(s, fit())
  draw()
})
async function start() {
  $('#save').disabled = true
  const [field] = await Promise.all([
    displayField(),
    document.fonts.load('24px Book'),
    document.fonts.load('italic 18px Book'),
  ])
  render = makeChart(page, field)
  renderSheet()
  $('#rotate').disabled = false
  fitChart(whole)
  $('#loading').remove()
  $('#save').disabled = false
}
start().catch((e) => {
  console.error(e)
  $('#loading').textContent = 'The chart could not open. ' + e.message
})

window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'route') return
  orient(event.data.path === 'north-up')
  history.replaceState(null, '', location.pathname + '#' + event.data.path)
})
