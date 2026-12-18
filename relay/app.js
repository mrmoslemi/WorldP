import {
  services,
  links,
  clock,
  booking,
  atNight,
  rangeBudget,
  lightNeeded,
  apparentMinutes,
  roster,
} from './service.js'
import { draw } from './model.js'
import {
  postName,
  show,
  plan,
  state,
  register,
  oppositeSide,
  timings,
  duration,
  cadence,
} from './protocol.js'
const $ = (id) => document.getElementById(id)
const systems = [
  [
    'The Three Standards',
    'Each wheel moves a hoop to low, middle or high. The right hoop advances first. Three hoops give 27 letters including the space. The side vanes distinguish orders from text.',
  ],
  [
    'The Two Arms',
    'Each arm has eight stops clockwise from the top. A smaller paddle on the back of the same axle lets the previous post verify the repeat. Three bits give the direction. A separate vane supplies the fourth bit, raised for an order and flat for text. Both red vanes should agree. Read the arms from the receiving side, left first. A is 0 and space is 26. The green vane marks a steady display.',
  ],
  [
    'Sun & Flame',
    'Turn the handwheel to one of 41 stops. The red marks ↑, ■, ! and ✓ stand for Start, End, Correct and Seal. Six followers read the pegged drum together. Each opens the upper or lower shutter of a mirror pair on both faces. Keep the shutters closed while turning. A missing or double light in any column means the sign is unreadable. The red column selects text below or orders above. Add the upper lights in the five numbered columns. A is 0, Z is 25 and space is 26. Orders 0–3 mean Start, End, Correct and Seal. Orders 4–13 carry the digits 0–9. Two readers, two scribes, two operators and two checkers run the line. Two lamp keepers, a watch captain and a relief worker complete the twelve. Incoming desks alternate. Set the next sign after a three-second hold beyond the reading interval. Forward only a checked entry. Keep spare lamps ready and overlap watches for urgent traffic. A change of source requires a test sign. The demonstration assumes the handover succeeds without interruption.',
  ],
]
const tabs = [...document.querySelectorAll('nav button')]
const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
const name = (s) => (s ? (s.kind === 'digit' ? 'Digit ' + s.value : show(s.value)) : '—')
const short = (s) => (s ? { start: '↟', end: '■', correct: '!', seal: '✓' }[s.kind] || show(s.value) : '')
const time = $('time'),
  line = $('line'),
  ctx = line.getContext('2d')
let mode,
  run,
  selected,
  elapsed,
  running,
  follow = false,
  trio = false,
  changed = true
let last = performance.now()
$('filed').replaceChildren(...Array.from({ length: 24 }, (_, i) => new Option(clock(i * 3600), i)))
$('filed').value = 0
function schedule() {
  const slot = booking(mode, +$('filed').value, run.end, +$('sessions').value)
  run.slot = slot
  forecast(slot)
}
function forecast(slot) {
  const service = [
    +$('sessions').value === 2 ? 'Two calls · 08 & 15' : 'One call · 08',
    'Daylight · 06–18',
    '24 h priority',
  ][mode]
  $('hours').textContent =
    service +
    ' · ' +
    (slot.wait ? slot.wait / 3600 + ' h wait' : 'No wait') +
    ' · Arrives ' +
    clock(slot.end) +
    ':' +
    String(slot.end % 60).padStart(2, '0') +
    (slot.end >= 86400 ? ' next day' : '')
  changed = true
}
$('filed').onchange = () => {
  if (run.outage) reset(false)
  else {
    seek(0)
    schedule()
  }
}
for (const [id, hour] of [
  ['sun', 12],
  ['fire', 0],
])
  $(id).onclick = () => {
    $('filed').value = hour
    if (run.outage && id === 'sun') reset(false)
    else schedule()
  }
const num = (n) => n.toLocaleString('en-US')
function census() {
  const visibility = +$('visibility').value,
    cd = +$('strength').value,
    calls = +$('sessions').value
  const b = rangeBudget(visibility, cd, 15, +$('clearSpan').value)
  const n = roster(+$('branches').value, calls, b.spans)
  $('sites').textContent = num(n.sites)
  $('people').textContent = num(n.people)
  $('hoursTotal').textContent = num(n.hours)
  $('counts').innerHTML = n.rows
    .map(
      (r, i) =>
        '<tr><th>' +
        r.name +
        '</th><td>' +
        b.spans[i] +
        ' km</td><td>' +
        num(r.posts) +
        '</td><td>' +
        num(r.duty) +
        '</td><td>' +
        num(r.people) +
        '</td></tr>',
    )
    .reverse()
    .join('')
  $('watchPlan').textContent =
    'Royal · 12 per watch, four 6 h shifts. Provincial · 8 per watch, two 6 h shifts. Village · 4 locals cover ' +
    (calls === 1 ? 'one daily hour.' : 'both one-hour calls each day.') +
    ' Village staff are part-time.'
  $('limit').textContent =
    'At ' +
    visibility +
    ' km visibility, a 12 km night hop needs about ' +
    num(Math.ceil(lightNeeded(12, visibility))) +
    ' cd per open port. With ' +
    num(cd) +
    ' cd the night limit is ' +
    b.night.toFixed(1) +
    ' km. A 20 km night hop needs ' +
    num(Math.ceil(lightNeeded(20, visibility))) +
    ' cd. The daylight transmission limit is ' +
    b.day.toFixed(1) +
    ' km.'
  $('reach').textContent =
    'Two positions 15 m above level ground have a ' +
    b.geometry.toFixed(1) +
    ' km geometric horizon between them. The 1.19 m Royal columns at 12 km appear ' +
    apparentMinutes(2, 12).toFixed(1) +
    ' arcminutes apart through a 20× scope. ' +
    (b.spans[2] < 12
      ? 'The standard 12 km line falls short in these conditions.'
      : 'Use 12 km only where both tests pass.')
  $('reach').classList.toggle('bad', b.spans[2] < 12)
}
for (const id of ['visibility', 'strength', 'branches', 'sessions', 'clearSpan'])
  $(id).onchange = () => {
    census()
    schedule()
  }
function inspect(id) {
  running = false
  changed = true
  $(id).showModal()
}
$('census').onclick = () => {
  census()
  inspect('network')
}
$('inside').onclick = () => inspect('lamp')
$('outage').onclick = () => {
  $('lamp').close()
  $('filed').value = 0
  setTrio(false)
  reset(false, null, true)
  if (innerWidth <= 780) scrollTo(0, 0)
}
$('resumeNormal').onclick = () => reset(false)
for (const button of document.querySelectorAll('[data-close]'))
  button.onclick = () => button.closest('dialog').close()
function load(i) {
  const priorKm = +$('distance').value || 100
  mode = i
  $('bench').classList.toggle('royal', i === 2)
  const [title, book] = systems[i]
  const { crew, km, distances } = services[i]
  tabs.forEach((b, j) => b.setAttribute('aria-pressed', b.classList.toggle('active', i === j)))
  $('title').textContent = title
  $('book').textContent = book
  $('source').hidden = i !== 2
  $('crewSize').textContent = [
    'Local messengers · 4 on duty',
    'Two arms · 4 per arm · 8 on duty',
    'Priority line · 12 on duty · 24 hours',
  ][i]
  $('watch').textContent = crew + ' people'
  $('support').hidden = i !== 2
  $('spacing').textContent = km + ' km'
  $('capacity').textContent = 3600 / cadence(i) + ' letters'
  $('distance').replaceChildren(
    ...distances.map((d) => new Option(d + ' km · ' + (links(i, d) + 1) + ' stations', d)),
  )
  $('distance').value = distances.includes(priorKm) ? priorKm : i === 0 ? 12 : 100
  const { set, read, write, check } = timings[i]
  $('schedule').textContent =
    'Allow ' +
    set +
    ' s to set, ' +
    read +
    ' s to read, ' +
    write +
    ' s to write and ' +
    check +
    ' s to check a letter. Read Start, End, Correct and Seal for three reading periods, giving ' +
    duration(i, 'start') +
    ' s per order. The ledger advances only after checking. The operator waits if the next entry is unfinished.'
  $('notes').textContent =
    i === 1
      ? 'The red vane gives the first bit and the arm’s direction gives the other three. Each lookout watches for Start and End.'
      : i === 2
        ? 'Red pair up for orders, down for text. Two desks alternate. A new letter can start every 12 s. Each takes 22 s to set, read, write and check.'
        : 'Gold watches for Start and End. Blue writes, green sets the display and red watches the next post.'
  $('home').click()
  reset(false)
}
const message = () =>
  $('msg')
    .value.trim()
    .toUpperCase()
    .replace(/[^A-Z ]/g, '')
    .slice(0, 40) || 'WATER RISES'
function options() {
  const p = $('faultPost'),
    c = $('faultLetter')
  const oldPost = +p.value || 1,
    oldIndex = +c.value || 0
  p.replaceChildren(
    ...Array.from({ length: run.hops - 1 }, (_, i) => new Option('Post ' + postName(i + 1), i + 1)),
  )
  p.value = Math.min(oldPost, p.length)
  c.replaceChildren(
    ...[...message()].map((a, i) => new Option(String(i + 1).padStart(2, '0') + ' · ' + show(a), i)),
  )
  c.value = Math.min(oldIndex, c.length - 1)
  explain()
}
function explain() {
  const p = +$('faultPost').value
  $('explain').textContent =
    postName(p - 1) +
    ' watches ' +
    postName(p) +
    ' repeat the dispatch to ' +
    postName(p + 1) +
    '. Try a wrong letter and trace its correction.'
}
function setTrio(on) {
  trio = on
  $('trio').setAttribute('aria-pressed', $('trio').classList.toggle('active', on))
  $('trio').textContent = on ? 'One post' : 'Three posts'
  $('home').click()
  changed = true
}
function comparison(text = run.message) {
  const km = run.km
  const current = text === run.message ? run.end : plan(mode, run.hops, text).end
  forecast(booking(mode, +$('filed').value, current, +$('sessions').value))
  const compare = $('versus')
  compare.hidden = !!run.fix || !!run.outage || mode === 0 || km < services[2].km * 2
  if (compare.hidden) return
  const total = (i) => (mode === i ? current : plan(i, links(i, km), text).end)
  const royal = total(2),
    provincial = total(1)
  $('royalTime').textContent = fmt(royal)
  $('provincialTime').textContent = fmt(provincial)
  $('faster').textContent = 'On air · Royal saves ' + fmt(provincial - royal) + ' over ' + km + ' km'
  compare.style.setProperty('--ratio', (100 * royal) / provincial + '%')
}
function reset(go, fault = null, lampDrill = false) {
  $('msg').value = message()
  const km = +$('distance').value
  run = plan(mode, links(mode, km), message(), fault, lampDrill)
  $('incident').hidden = !run.outage
  run.km = km
  schedule()
  const { hops, fix } = run
  selected = elapsed = 0
  time.max = run.end
  comparison()
  // Preview the first stable sign. Send always includes the full setup.
  if (!go && mode === 2 && !fix) elapsed = run.rows[0].sent[0].shown
  if (run.outage) elapsed = run.outage.readAt
  line.setAttribute('aria-valuemax', hops + 1)
  last = performance.now()
  running = go
  changed = true
  $('route').textContent = km + ' km / ' + hops + ' hops · ' + (km / hops).toFixed(1) + ' km avg'
  $('dest').textContent = 'Post ' + postName(hops)
  $('clean').hidden = !fix
  $('events').hidden = !fix
  $('demoRow').hidden = !!fix
  $('alert').hidden = true
  if (!fix) follow = false
  $('follow').textContent = fix ? 'Follow correction' : 'Follow first letter'
  $('events').replaceChildren()
  options()
  if (!fix) return
  follow = false
  setTrio(true)
  if (innerWidth <= 780) scrollTo(0, 0)
  selected = fix.post
  elapsed = fix.noticed
  const marks = [
    [fix.noticed, 'Detected', fix.post],
    [fix.issued + timings[mode].set, 'Correct', fix.upstream],
    [fix.arrival, 'Wrong copy', hops],
    [fix.resolved, 'Repaired', hops],
  ].sort((a, b) => a[0] - b[0])
  for (const [at, label, post] of marks) {
    const button = document.createElement('button')
    button.innerHTML = '<span>' + fmt(at) + '</span> ' + label
    button.dataset.at = at
    button.onclick = () => {
      select(post)
      seek(at)
      if (innerWidth <= 780) scrollTo(0, 0)
    }
    $('events').append(button)
  }
}
function select(i) {
  selected = Math.max(0, Math.min(run.hops, i))
  follow = false
  changed = true
}
function seek(s) {
  elapsed = Math.max(0, Math.min(run.end, s))
  running = false
  changed = true
}
const paths = ['village', '', 'royal']
function openPath(path) {
  const index = paths.indexOf(path)
  const next = index < 0 ? 1 : index
  if (mode !== next) load(next)
}
tabs.forEach(
  (b, i) =>
    (b.onclick = () => {
      if (i === mode) return
      load(i)
      if (parent !== window) parent.postMessage({ type: 'address', path: paths[i] }, location.origin)
      else location.hash = paths[i]
    }),
)
addEventListener('message', (e) => {
  if (e.origin === location.origin && e.source === parent && e.data?.type === 'route') openPath(e.data.path)
})
addEventListener('hashchange', () => openPath(location.hash.slice(1)))
$('distance').onchange = () => reset(false)
$('trio').onclick = () => setTrio(!trio)
document.querySelector('form').onsubmit = (e) => {
  e.preventDefault()
  reset(true)
}
$('msg').oninput = () => {
  if (run.fix || run.outage) {
    const draft = $('msg').value
    setTrio(false)
    reset(false)
    $('msg').value = draft
  }
  options()
  comparison(message())
}
$('faultPost').onchange = explain
$('demo').onclick = () => reset(false, { post: +$('faultPost').value, at: +$('faultLetter').value })
$('clean').onclick = () => {
  follow = false
  setTrio(false)
  reset(false)
}
$('follow').onclick = () => {
  follow = !follow
  changed = true
}
$('play').onclick = () => {
  if (message() !== run.message) reset(true)
  else {
    if (elapsed >= run.end) elapsed = 0
    running = !running
    changed = true
    last = performance.now()
  }
}
$('step').onclick = () => seek(run.steps.find((t) => t > elapsed + 0.0001) ?? run.end)
time.oninput = () => seek(+time.value)
line.onclick = (e) => select(Math.round(((e.offsetX - 20) * run.hops) / (line.clientWidth - 40)))
line.onkeydown = (e) => {
  let next = { ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: run.hops }[e.key]
  if (next !== undefined) {
    e.preventDefault()
    select(next)
  }
}
const isBad = (post, s) =>
  run.fix && post >= run.fix.post && s?.kind === 'letter' && !s.repair && s.position === run.fix.at
function route(frames) {
  const w = line.clientWidth,
    h = line.clientHeight,
    d = devicePixelRatio
  if (line.width !== Math.round(w * d) || line.height !== Math.round(h * d)) {
    line.width = Math.round(w * d)
    line.height = Math.round(h * d)
  }
  ctx.setTransform(d, 0, 0, d, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const dx = (w - 40) / run.hops,
    X = (i) => 20 + i * dx,
    Y = (i) => 46 + 9 * Math.sin(i * 1.76) + 5 * Math.cos(i * 0.64)
  ctx.fillStyle = '#19363c'
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let i = 0; i <= run.hops; i++) {
    ctx.lineTo(X(i), Y(i) + 9)
    ctx.lineTo(X(i) + dx * 0.44, Y(i) + 30)
  }
  ctx.lineTo(w, h)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.font = '12px Inter'
  for (const { post: i, outgoing: s, log, shown } of frames) {
    const x = X(i),
      y = Y(i)
    const damage = run.fix && i > run.fix.post && log.text[run.fix.at] === run.fix.wrong
    const color =
      s?.invalid || isBad(i, s) || (damage && !s?.repair)
        ? '#ff8b67'
        : s?.repair
          ? '#7cebc1'
          : s
            ? '#ffe199'
            : log.count
              ? '#85b9b2'
              : '#789395'
    if (i < run.hops) {
      const x2 = X(i + 1),
        y2 = Y(i + 1)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x2, y2)
      ctx.strokeStyle = s && shown ? color : '#45676b'
      ctx.lineWidth = s && shown ? 1.8 : 1
      ctx.stroke()
      if (s && shown) {
        const f = (elapsed - s.shown) / (s.release - s.shown)
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(x + dx * f, y + (y2 - y) * f, 3, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    if (frames[i].watching && !frames[i].watching.match && dx >= 36) {
      // A checker looking back at a repeat. The sightline is not another data link.
      const y0 = y + 18,
        y1 = Y(i + 1) + 18
      ctx.strokeStyle = '#ff9473'
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(x + dx, y1)
      ctx.quadraticCurveTo(x + dx / 2, 80, x + 3, y0)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(x + 4, y0 + 7)
      ctx.lineTo(x + 3, y0)
      ctx.lineTo(x + 10, y0)
      ctx.stroke()
    }
    ctx.fillStyle = color
    ctx.fillRect(x - 2.5, y - 3, 5, 13)
    if (i === selected) {
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#ffdf98'
      ctx.beginPath()
      ctx.arc(x, y, 9, 0, Math.PI * 2)
      ctx.stroke()
    }
    if (dx > 22 || i === selected || (Math.abs(i - selected) * dx > 23 && i % Math.ceil(25 / dx) === 0)) {
      ctx.fillText(
        shown
          ? short(s)
          : s
            ? '·'
            : i === run.hops
              ? log.text.at(-1) === ' '
                ? '␣'
                : log.text.at(-1) || ''
              : '',
        x,
        y - 14,
      )
      ctx.fillText(postName(i), x, 89)
    }
  }
  line.setAttribute('aria-valuenow', selected + 1)
  line.setAttribute('aria-valuetext', 'Post ' + postName(selected))
}
function formatCode(s) {
  if (!s) return ''
  if (s.invalid) return 'Dark pair'
  if (mode === 0) return s.angles.map((v) => ['Low', 'Middle', 'High'][v]).join(' · ')
  if (mode === 1) return 'L ' + s.angles[0] * 45 + '°   R ' + s.angles[1] * 45 + '°'
  return (
    (s.control ? 'Order' : 'Letter') +
    '  ' +
    s.angles
      .slice(1)
      .map((pair) => pair[0])
      .join('')
  )
}
function mirrorKey(s, setting) {
  const bits = $('bits')
  const labels = ['◆', 16, 8, 4, 2, 1]
  const html = s.angles
    .map(
      (pair, i) =>
        '<span>' +
        labels[i] +
        pair.map((on) => '<i class="' + (on && !setting ? 'lit' : '') + '"></i>').join('') +
        '</span>',
    )
    .join('')
  if (bits.innerHTML !== html) bits.innerHTML = html
}
function station(f) {
  const { sample: s, incoming, outgoing, receiving, post, log } = f
  const role = post === run.hops ? 'Receiver' : post ? 'Relay' : 'Origin'
  $('readout').textContent = 'Post ' + postName(post) + ' / ' + role
  $('station').textContent =
    'Post ' + postName(post) + ' · ' + Number(((post * run.km) / run.hops).toFixed(1)) + ' km'
  $('timer').textContent = s
    ? (f.phase === 'Set' ? (outgoing ? 'Setting' : 'Waiting') : outgoing ? 'Sending' : 'Receiving') +
      ' · ' +
      Math.ceil((outgoing ? s.release : s.done) - elapsed) +
      ' s'
    : ''
  $('code').textContent =
    !outgoing && receiving === 'Set'
      ? 'Awaiting steady sign'
      : s
        ? name(s) + '   /   ' + formatCode(s)
        : f.complete
          ? 'Complete'
          : 'On watch'
  $('bits').hidden = mode === 0 || !s || (!outgoing && receiving === 'Set')
  $('bits').classList.toggle('mirrors', mode === 2)
  if (mode === 2 && !$('bits').hidden) mirrorKey(s, f.phase === 'Set')
  if (mode === 1 && !$('bits').hidden) {
    const bits = s.angles
      .map((v, i) => (i ? 'R ' : 'L ') + Number(s.control) + v.toString(2).padStart(3, '0'))
      .join('   ')
    const rear = oppositeSide(mode, s.angles)
    $('bits').textContent = bits + '   ·   Rear ' + rear[0] * 45 + '° / ' + rear[1] * 45 + '°'
  }
  const steps = s
    ? s.invalid
      ? [s.start, s.shown, s.readAt, s.release]
      : [s.start, s.shown, s.readAt, s.written, s.done]
    : null
  const html = steps
    ? (s.invalid ? ['Set', 'Read', 'Reject'] : ['Set', 'Read', 'Write', 'Check'])
        .map(
          (phase, i) =>
            '<span class="' +
            (elapsed >= steps[i + 1] ? 'done' : elapsed >= steps[i] ? 'now' : '') +
            '">' +
            phase +
            ' ' +
            (steps[i + 1] - steps[i]) +
            's</span>',
        )
        .join('')
    : ''
  if ($('phases').innerHTML !== html) $('phases').innerHTML = html
  $('desks').hidden = mode !== 2 || post === 0
  if (!$('desks').hidden)
    $('desks').textContent = [0, 1]
      .map((n) => {
        const d = f.desks.find((sign) => sign.id % 2 === n)
        return (
          'Desk ' +
          (n + 1) +
          ' · ' +
          (d ? (elapsed < d.written ? 'Writing ' : 'Checking ') + name(d) : 'Ready')
        )
      })
      .join('     ')
  const waiting =
    log.count - run.rows[post].sent.filter((e) => e.ref !== undefined && e.start <= elapsed).length
  const watching =
    post > 0
      ? 'In · ' +
        (receiving === 'Set'
          ? 'Wait'
          : incoming
            ? receiving + ' ' + name(incoming)
            : 'Watching ' + postName(post - 1))
      : ''
  const display = outgoing
    ? (f.shown ? 'Out · ' : 'Set · ') + name(outgoing)
    : 'Out · ' + (f.complete ? 'Done' : 'Waiting')
  const echo = f.watching
  const checking =
    post >= run.hops - 1
      ? ''
      : echo
        ? elapsed < echo.noticed
          ? 'Checking ' + postName(post + 1)
          : postName(post + 1) +
            ' repeats ' +
            show(echo.value) +
            (echo.match ? ' ✓' : ' ≠ ' + show(echo.expected))
        : 'Watching ' + postName(post + 1)
  $('ledger').textContent =
    watching +
    (post === run.hops ? '' : (post ? '     ' : '') + display) +
    (post && post < run.hops && waiting > 0 ? '     Queued ' + waiting : '') +
    '\n' +
    (post ? 'Written' : 'Original') +
    '   ' +
    (log.text || '—') +
    (checking ? '     ' + checking : '')
}
function correction() {
  const r = run.fix
  if (!r || $('events').hidden) return
  const { upstream, post, at, wrong, right, noticed, issued, arrival, resolved } = r
  const a = postName(upstream),
    b = postName(post),
    dest = postName(run.hops)
  const field = 'letter ' + (at + 1)
  const swap = show(wrong) + ' → ' + show(right)
  let status
  if (elapsed < r.displayed)
    status = b + ' will miscopy ' + field + '. ' + a + ' watches the back of its display.'
  else if (elapsed < noticed)
    status = b + ' shows ' + show(wrong) + '. ' + a + ' compares it with the original ' + show(right) + '.'
  else if (elapsed < issued)
    status =
      a +
      ' spots ' +
      show(wrong) +
      ' at ' +
      b +
      ' instead of ' +
      show(right) +
      '. ' +
      (running ? 'Preparing correction.' : 'Press Play to continue.')
  else if (elapsed >= resolved) status = dest + ' has sealed the correction to ' + field + ' · ' + swap + '.'
  else {
    const through = run.rows.findLastIndex((row) => row.received.some((r) => r.change && r.ready <= elapsed))
    status =
      (elapsed >= arrival ? dest + ' wrote ' + show(wrong) + '. ' : '') +
      a +
      ' corrects ' +
      field +
      ' · ' +
      swap +
      '. ' +
      (through < 0 ? 'Sending to ' + b + '.' : 'Sealed through ' + postName(through) + '.')
  }
  const alert = $('alert')
  alert.hidden = !trio || elapsed < r.displayed
  alert.className = elapsed < issued ? 'bad' : 'fixed'
  alert.textContent =
    elapsed < noticed
      ? a + ' checks ' + b + '’s repeat'
      : elapsed < issued
        ? a + ' recorded ' + show(right) + '   ≠   ' + b + ' sent ' + show(wrong)
        : elapsed < resolved
          ? 'Correction   /   ' + String(at + 1).padStart(2, '0') + '   ·   ' + swap
          : dest + ' corrected ' + field + '   ·   ' + swap
  $('explain').textContent = status
  const btns = [...$('events').children],
    step = btns.findLast((b) => elapsed >= +b.dataset.at)
  btns.forEach((b) => b.classList.toggle('active', b === step))
}
function output() {
  const { fix, end, hops } = run
  const { text } = register(run, hops, elapsed)
  let html = text || '—'
  if (fix && elapsed >= fix.arrival) {
    const at = fix.at
    html =
      text.slice(0, at) +
      (elapsed < fix.resolved
        ? '<span class="bad">' + show(fix.wrong) + '</span>'
        : '<ins>' + fix.right + '</ins>') +
      text.slice(at + 1)
  }
  $('audit').hidden = !fix || elapsed < fix.resolved
  if (!$('audit').hidden)
    $('audit').innerHTML =
      'Letter ' + (fix.at + 1) + ' corrected &nbsp; <del>' + show(fix.wrong) + '</del> → ' + show(fix.right)
  if ($('out').innerHTML !== html) $('out').innerHTML = html
  $('out').setAttribute('aria-label', text || 'Empty')
  $('arrival').textContent =
    elapsed >= end
      ? 'Delivered · ' + fmt(end) + (fix ? ' · 1 correction' : '')
      : fmt(Math.ceil(end - elapsed)) +
        ' remaining' +
        ' · ' +
        cadence(mode, 'letter') +
        ' s per letter · ' +
        cadence(mode, 'start') +
        ' s Start / End'
  if (run.outage) {
    const { shown, release, retry } = run.outage
    const repaired = elapsed >= run.rows[0].sent[1].done
    $('incident').classList.toggle('restored', repaired)
    $('incident').firstElementChild.textContent =
      elapsed < shown
        ? 'Lamp drill · Post A'
        : elapsed < release
          ? 'Pair 4 is dark. B rejects the sign. Press Play to switch to the spare.'
          : elapsed < retry
            ? 'Post A · Changing the lamp and testing the spare · ' + Math.ceil(retry - elapsed) + ' s'
            : repaired
              ? 'Spare in service · B verified the repeat.'
              : 'Spare fitted · A repeats the first letter.'
  }
  correction()
}
function tick(now) {
  if (running) {
    elapsed = Math.min(run.end, elapsed + (Math.max(0, now - last) * parseInt($('rate').value)) / 1000)
    running = elapsed < run.end
    changed = true
  }
  last = now
  if (changed) {
    const frames = run.rows.map((_, post) => state(run, post, elapsed))
    if (follow) {
      const lead = run.rows.findLastIndex((row) =>
        row.sent.some(
          (s) =>
            s.start <= elapsed && (run.fix ? s.kind === 'correct' : s.kind === 'letter' && s.position === 0),
        ),
      )
      const reached = run.rows
        .at(-1)
        .received.some((s) => s.ready <= elapsed && (run.fix ? s.repair : !s.control && s.position === 0))
      selected = reached ? run.hops : Math.max(run.fix?.upstream ?? 0, lead)
    }
    const first = Math.min(run.hops - 2, Math.max(0, selected - 1))
    view = trio ? frames.slice(first, first + 3) : [frames[selected]]
    if (trio) {
      const buttons = $('labels').children
      for (const [i, f] of view.entries()) {
        const s = f.sample
        buttons[i].className =
          (selected === f.post ? 'current ' : '') +
          (s?.repair ? 'fixed' : isBad(f.outgoing ? f.post : f.post - 1, s) ? 'bad' : '')
        const inside =
          f.complete && !f.incoming
            ? 'Logged'
            : f.receiving === 'Set'
              ? 'Wait'
              : f.incoming
                ? f.receiving + ' ' + name(f.incoming)
                : 'Watch'
        const outside = f.outgoing
          ? (f.shown ? 'Send ' : 'Set ') + name(f.outgoing)
          : f.complete
            ? 'Done'
            : 'Waiting'
        const info =
          '<b>Post ' +
          postName(f.post) +
          '</b>' +
          (f.post === 0 ? 'Origin' : inside) +
          '<br>' +
          (f.post < run.hops ? outside : 'Destination')
        if (buttons[i].innerHTML !== info) buttons[i].innerHTML = info
        buttons[i].dataset.post = f.post
      }
    }
    $('labels').hidden = !trio
    route(frames)
    station(frames[selected])
    output()
    time.value = elapsed
    $('play').textContent = running ? 'Pause' : elapsed === run.end ? 'Replay' : 'Play'
    $('clock').textContent = fmt(elapsed) + ' / ' + fmt(run.end)
    $('follow').setAttribute('aria-pressed', $('follow').classList.toggle('active', follow))
  }
  const night = mode === 2 && atNight(run.slot.start + elapsed)
  if (changed) {
    $('bench').classList.toggle('night', night)
    for (const id of ['fire', 'sun']) {
      const on = (id === 'fire') === night
      $(id).classList.toggle('active', on)
      $(id).setAttribute('aria-pressed', String(on))
    }
  }
  draw(mode, view, changed, night)
  changed = false
  requestAnimationFrame(tick)
}
let view
for (let i = 0; i < 3; i++) {
  const btn = document.createElement('button')
  btn.onclick = () => select(+btn.dataset.post)
  $('labels').append(btn)
}
new ResizeObserver(() => (changed = true)).observe(line)
openPath(location.hash.slice(1))
requestAnimationFrame(tick)
