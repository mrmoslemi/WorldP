import * as T from '../studio/vendor/three.module.min.js'
import { centre as globeCentre } from './mechanism.js'
import { build } from './model.js'
import { paint } from './engraving.js'

function studio() {
  // Soft-box reflections define the profile of polished edges when orbiting.
  const map = paint(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    for (const [t, col] of [
      [0, '#ffecbc'],
      [0.28, '#b6cbda'],
      [0.5, '#352f28'],
      [0.57, '#161814'],
      [1, '#b88657'],
    ])
      g.addColorStop(t, col)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (const x of [18, 210, 599, 856]) {
      c.fillStyle = '#fff7e2'
      c.fillRect(x, 45, 65, 283)
      c.fillStyle = '#080d11'
      c.fillRect(x + 69, 100, 24, 268)
    }
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}
export function viewer(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 15, 4500)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.92
  scene.environment = studio()
  scene.environmentIntensity = 1.04
  const light = (color, power, x, y, z) => {
    const lamp = new T.DirectionalLight(color, power)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  light(0xffe6bd, 2.1, 2, 4, 3)
  light(0xffd69a, 2.4, -3, 3, -2)
  light(0x9be8fa, 0.84, 3, 1, -2)
  scene.add(new T.HemisphereLight(0xfff9ea, 0x806344, 0.6))
  const shade = new T.Mesh(
    new T.PlaneGeometry(550, 550),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: paint(256, 256, (c) => {
        const gradient = c.createRadialGradient(128, 128, 24, 128, 128, 126)
        gradient.addColorStop(0, '#000e')
        gradient.addColorStop(0.55, '#0007')
        gradient.addColorStop(1, '#0000')
        c.fillStyle = gradient
        c.fillRect(0, 0, 256, 256)
      }),
    }),
  )
  shade.rotation.x = -Math.PI / 2
  scene.add(shade)
  let dirty = false
  function redraw() {
    if (dirty) return
    dirty = true
    requestAnimationFrame(() => {
      dirty = false
      renderer.render(scene, camera)
    })
  }
  const instrument = build(scene, redraw)
  let crown = false,
    data,
    split = 0,
    selected = -1,
    cut = true,
    cased = true,
    rays = true,
    zoom = 1,
    az = 1.1,
    el = 0.4
  const centre = new T.Vector3()
  function pose() {
    const part = instrument.parts[selected]
    const size = crown ? 204 : part ? part.size : 915 + 412 * split
    const radius =
      size / (2 * Math.tan((camera.fov * Math.PI) / 360) * zoom * Math.min(1, camera.aspect * 1.04))
    if (crown) centre.set(0, 140, 0)
    else if (part) centre.copy(part.focus)
    else centre.set(49, 42 - 11 * split, -132)
    camera.position
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(radius)
      .add(centre)
    camera.lookAt(centre)
    redraw()
  }
  function update() {
    document.querySelector('#caseToggle').hidden = crown || split > 0 || ![-1,0,5].includes(selected)
    shade.visible = selected < 0 && !crown
    shade.position.set(50, -183 - 235 * split, -140)
    if (data) instrument.move(data, split, selected, rays, crown, cut, cased)
    pose()
  }
  document.querySelector('#caseToggle').onclick = (event) => {
    cased = !cased
    event.currentTarget.textContent = cased ? 'Remove case' : 'Fit case'
    update()
  }
  function setSection(active) {
    cut = active
    const button = document.querySelector('#section')
    button.setAttribute('aria-pressed', String(cut))
    button.title = cut ? 'Close the hood' : 'Remove the hood to trace the light'
    button.setAttribute('aria-label', button.title)
  }
  let mainSection = true
  let follow = false
  function faceMarks() {
    if (!data.route.spot) return
    const n = data.route.spot.clone().sub(globeCentre).normalize()
    az = Math.atan2(n.x, -n.y)
    el = Math.asin(n.z)
  }
  function showCrown(on) {
    crown = on
    document.querySelector('#beam').textContent = on ? 'Return to the instrument' : 'Show light on map'
    for (const id of ['top', 'crown']) {
      const button = document.getElementById(id)
      button.setAttribute('aria-pressed', String(on))
      button.title = on ? 'Restore the instrument' : 'Read the front of the globe'
      button.setAttribute('aria-label', button.title)
    }
  }
  function reset() {
    showCrown(false)
    ;[az, el] = instrument.parts[selected]?.view || [-2.08, 0.64]
    zoom = 1
    update()
  }
  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w * h === 0) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    pose()
  }).observe(canvas)
  function magnify(step) {
    zoom = Math.min(3.2, Math.max(0.5, zoom * step))
    pose()
  }
  const fingers = new Map()
  const distance = () => {
    const [a, b] = [...fingers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const tilt = (d) => (el = Math.max(-1.55, Math.min(1.55, el + d)))
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
  }
  canvas.onlostpointercapture = (e) => fingers.delete(e.pointerId)
  canvas.onpointermove = (e) => {
    const last = fingers.get(e.pointerId)
    if (!last) return
    const d = fingers.size === 2 ? distance() : 0
    fingers.set(e.pointerId, e)
    if (d) return magnify(distance() / d)
    follow = false
    az -= (e.x - last.x) * 0.008
    tilt((e.y - last.y) * 0.007)
    pose()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    magnify(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0018))
  }
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    follow = false
    if (e.key === 'ArrowRight') az += 0.14
    if (e.key === 'ArrowLeft') az -= 0.14
    if (e.key === 'ArrowUp') tilt(0.12)
    if (e.key === 'ArrowDown') tilt(-0.12)
    pose()
  }
  return {
    reset,
    magnify,
    show(f) {
      data = f
      if (crown && follow) faceMarks()
      update()
    },
    inspect(i, amount = 0) {
      selected = i
      setSection(i === 3 ? false : mainSection)
      document.querySelector('#stage').classList.toggle('house', i === 3)
      split = amount
      document.querySelector('#top').disabled = selected >= 0 || split > 0
      document.querySelector('#stage').classList.toggle('isolated', i >= 0)
      reset()
    },
    spread(amount) {
      split = amount
      reset()
      document.querySelector('#top').disabled = amount > 0
    },
    section(on) {
      if (selected !== 3) mainSection = on
      setSection(on)
      update()
    },
    light(on) {
      rays = on
      update()
    },
    top() {
      if (crown) return reset()
      showCrown(true)
      az = -Math.PI
      el = 0.5
      follow = true
      faceMarks()
      zoom = 1
      update()
    },
  }
}
