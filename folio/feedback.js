const toggle = document.querySelector('#sound')
const key = 'whispering-flames-sound'
let enabled = true
let context
try {
  enabled = localStorage.getItem(key) !== 'off'
} catch {}

function update() {
  toggle.setAttribute('aria-pressed', String(enabled))
  toggle.title = enabled ? 'Mute sound effects' : 'Enable sound effects'
}
update()
toggle.onclick = () => {
  enabled = !enabled
  update()
  try {
    localStorage.setItem(key, enabled ? 'on' : 'off')
  } catch {}
  if (enabled) play('on')
}

// Each voice gives its start pitch, delay, decay, end pitch and texture.
// Noise voices use the pitch as the centre frequency of a moving filter.
const sounds = {
  on: [[523], [784, 0.07]],
  save: [[523], [659, 0.065], [988, 0.13, 0.36]],
  remove: [[659], [392, 0.08, 0.18]],
  navigate: [
    [330, 0, 0.18],
    [494, 0.06],
  ],
  enter: [
    [196, 0, 0.38],
    [294, 0.055],
    [587, 0.12, 0.32],
  ],
  search: [
    [660, 0, 0.18, 880],
    [1319, 0.06, 0.23],
  ],
  close: [[370, 0, 0.13, 220]],
  open: [[294, 0, 0.16, 440]],
  page: [
    [950, 0, 0.22, 3700, 'noise'],
    [3200, 0.075, 0.19, 800, 'noise'],
    [160, 0.14, 0.06],
  ],
  slide: [
    [700, 0, 0.24, 2600, 'noise'],
    [294, 0.09, 0.12],
  ],
  filter: [[740, 0, 0.08, 555, 'triangle']],
  tick: [[440, 0, 0.08, 320, 'triangle']],
  gear: [
    [1350, 0, 0.055, 400, 'noise'],
    [215, 0, 0.09, 130, 'triangle'],
    [820, 0.05, 0.06, 500, 'triangle'],
  ],
  turn: [
    [260, 0, 0.08],
    [390, 0.046, 0.08],
    [520, 0.092, 0.12],
  ],
  in: [[294, 0, 0.22, 587]],
  out: [[494, 0, 0.22, 247]],
  reset: [
    [392, 0, 0.16],
    [196, 0.065, 0.26],
  ],
  route: [[294], [370, 0.09], [440, 0.18, 0.32]],
  signal: [
    [880, 0, 0.13],
    [880, 0.12, 0.13],
    [1175, 0.24, 0.3],
  ],
  light: [
    [784, 0, 0.3],
    [1568, 0.045, 0.36],
  ],
  export: [[392], [523, 0.07], [784, 0.14, 0.3]],
}

let noise
function voice([pitch, delay = 0, duration = 0.24, endPitch = pitch, type = 'sine'], now) {
  const start = now + delay
  const end = start + duration
  const gain = context.createGain()
  const rustle = type === 'noise'
  let source, frequency
  if (rustle) {
    if (!noise) {
      noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    source = context.createBufferSource()
    source.buffer = noise
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    frequency = filter.frequency
    source.connect(filter).connect(gain)
  } else {
    source = context.createOscillator()
    source.type = type
    frequency = source.frequency
    source.connect(gain)
  }
  frequency.setValueAtTime(pitch, start)
  frequency.exponentialRampToValueAtTime(endPitch, start + duration * 0.7)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(rustle ? 0.15 : 0.055, start + (rustle ? 0.018 : 0.005))
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  gain.connect(context.destination)
  source.start(start)
  source.stop(end)
}

export function play(name) {
  if (!enabled || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    const now = context.currentTime
    for (const note of sounds[name]) voice(note, now)
  } catch {
    // Audio may be unavailable in the browser.
  }
}

function cue(control) {
  const matches = (selector) => control.matches(selector)
  const action = control.dataset.a?.split(':')[0]
  if (matches('[data-save]')) return matches('[aria-pressed=true]') ? 'remove' : 'save'
  if (matches('#plus') || action === 'in') return 'in'
  if (matches('#minus') || action === 'out') return 'out'
  if (matches('#fit,#reset,#whole,#home') || ['fit', 'world'].includes(action)) return 'reset'
  if (matches('#rotate,#reverse,#top,#bottom')) return 'turn'
  if (matches('#send,#demo,#synchronise,#commission')) return 'signal'
  if (matches('#light,#beam,#sun,#fire')) return 'light'
  if (matches('#print,#save,a[download]')) return 'export'
  if (matches('#prev,#next,[data-tab=book],a[href^="#library"],a[href^="#origins"],summary')) return 'page'
  if (matches('[data-slide],[data-pan]') || ['prev', 'next'].includes(action)) return 'slide'
  if (matches('[data-tag],[data-epoch]')) return 'filter'
  if (matches('#travel,#move,#follow') || ['road', 'bridge', 'voyage', 'overland'].includes(action)) return 'route'
  if (
    matches('a:is([href^="#realm/"],[href^="#atlas"],[href^="#instrument"],[href^="#chart"],[href^="#relay"])') ||
    ['realm', 'province', 'landmark', 'site', 'animal'].includes(action)
  )
    return 'enter'
  if (matches('#close-search,[data-close],#cancel,[aria-expanded=true],[aria-pressed=true]')) return 'close'
  if (matches('[aria-expanded=false],[aria-pressed=false],[data-tab]')) return 'open'
  if (matches('a')) return 'navigate'
  if (
    action === 'view' ||
    matches('#play,#step,#apart,#align,#level,#caseToggle,#hourSkip,#daySkip,#firstDay,#split')
  )
    return 'gear'
  return 'tick'
}

export function feedback(doc) {
  const style = doc.createElement('link')
  style.rel = 'stylesheet'
  style.href = new URL('./pointer.css', import.meta.url)
  doc.head.append(style)
  doc.addEventListener(
    'click',
    (event) => {
      const control = event.target.closest('button, a[href], summary, [role="button"], [data-a]')
      if (
        !event.isTrusted ||
        !control ||
        control === toggle ||
        control.matches('#open-search,:disabled,[aria-disabled=true]')
      )
        return
      play(cue(control))
    },
    true,
  )
  doc.addEventListener(
    'change',
    (event) => {
      const field = event.target
      if (!event.isTrusted) return
      if (field.matches('#leaves')) play('page')
      else if (field.matches('select')) play('filter')
      else if (field.matches('input[type=range]')) play('gear')
      else if (field.matches('input:is([type=checkbox],[type=radio])')) play(field.checked ? 'open' : 'close')
    },
    true,
  )

  const chart = doc.querySelector('#chart')
  if (chart || doc.querySelector('#model') || doc.URL.includes('/atlas.html')) {
    let lastWheel = -Infinity
    doc.addEventListener(
      'wheel',
      (event) => {
        if (!event.isTrusted || !event.defaultPrevented || !event.deltaY) return
        if (event.timeStamp - lastWheel > 260) play(event.deltaY < 0 ? 'in' : 'out')
        lastWheel = event.timeStamp
      },
      { passive: true },
    )
    doc.defaultView.addEventListener('keydown', (event) => {
      if (
        !event.isTrusted ||
        event.repeat ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.target.matches('input,select,textarea')
      )
        return
      if (chart && event.key.toLowerCase() === 'r') play('turn')
      else if (chart || doc.URL.includes('/atlas.html')) {
        if (['=', '+'].includes(event.key)) play('in')
        if (event.key === '-') play('out')
      }
    })
  }
}
