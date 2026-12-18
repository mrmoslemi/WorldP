import * as T from './vendor/three.module.min.js'
import { realms, resident } from './realms.js'
import { Batch } from './mesh.js'
import { figure } from './figures.js'

// A shared orthographic scale preserves the height difference between courts.
// The display uses the same geometry as the sovereigns on the globe.
export function courts(face, icon, go) {
  const dialog = document.createElement('dialog')
  dialog.id = 'courts'
  dialog.setAttribute('aria-labelledby', 'court-title')
  const cells = realms
    .map(
      (r) =>
        '<button data-court="' +
        r.id +
        '" style="--hue:' +
        r.color +
        '" aria-label="Visit ' +
        r.name +
        '">' +
        face(r) +
        '<b>' +
        r.people +
        '</b><span>' +
        r.name +
        '</span><i>' +
        r.species +
        '</i><em>' +
        r.height +
        '</em></button>',
    )
    .join('')
  dialog.innerHTML =
    '<header><div><small>THE WHISPERING FLAMES &nbsp; / &nbsp; ELEVEN REALMS</small><h2 id="court-title">The eleven peoples</h2></div><button aria-label="Close comparison">' +
    icon('X', 24) +
    '</button></header>' +
    '<section><div class="lineup"><canvas aria-label="The eleven adult court figures shown at a common scale"></canvas><div class="portraits">' +
    cells +
    '</div></div></section>' +
    '<footer><label>' +
    icon('RotateCw', 17) +
    ' Rotate figures <input aria-label="Turn the figures" type="range" min="-180" max="180" value="0"></label><span>Adult heights in the novel · Select a portrait to visit</span></footer>'
  document.body.append(dialog)
  dialog.showModal()
  const canvas = dialog.querySelector('canvas'),
    bar = dialog.querySelector('input')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  const scene = new T.Scene(),
    width = 1.65 * realms.length,
    height = 3.42
  const camera = new T.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0.01, 60)
  canvas.style.aspectRatio = width + '/' + height
  dialog.querySelector('.portraits').style.gridTemplateColumns = 'repeat(' + realms.length + ',minmax(0,1fr))'
  camera.position.set(0, 2.77, 16)
  camera.lookAt(0, 1.42, 0)
  scene.add(new T.HemisphereLight(0xfff2d6, 0x80698d, 1.75))
  const light = new T.DirectionalLight(0xffe6c6, 2.5),
    rim = new T.DirectionalLight(0x99deff, 3.8)
  light.position.set(-5, 9, 6)
  rim.position.set(4, 4, -3)
  scene.add(light, rim)
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.65 })
  const color = new T.Color()
  const figures = realms.map((r) => {
    const b = new Batch(371)
    figure(b, resident(r))
    for (let i = 0; i < b.col.length; i += 3) {
      color.fromArray(b.col, i)
      if (color.r > 1) color.r -= 1
      color.convertSRGBToLinear().toArray(b.col, i)
    }
    const model = b.mesh(mat)
    const x = ((r.index - (realms.length - 1) * 0.5) * width) / realms.length
    model.position.x = x
    scene.add(model)
    for (const [y, radius, h, c] of [
      [-0.085, 0.745, 0.135, 0x344354],
      [-0.017, 0.736, 0.018, 0xcfac70],
      [-0.143, 0.754, 0.027, parseInt(r.color.slice(1), 16)],
    ]) {
      const base = new T.Mesh(
        new T.CylinderGeometry(radius, radius + 0.007, h, 64),
        new T.MeshStandardMaterial({ color: c, roughness: 0.39, metalness: 0.25 }),
      )
      base.position.set(x, y, 0)
      scene.add(base)
    }
    return model
  })
  function draw() {
    for (const f of figures) f.rotation.y = (Number(bar.value) * Math.PI) / 180
    renderer.render(scene, camera)
  }
  const resize = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    draw()
  })
  resize.observe(canvas)
  bar.oninput = draw
  let grab
  canvas.onpointerdown = (e) => {
    grab = [e.clientX, Number(bar.value)]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (grab) {
      bar.value = ((((grab[1] + (e.clientX - grab[0]) * 0.65 + 540) % 360) + 360) % 360) - 180
      draw()
    }
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    grab = null
  }
  dialog.querySelector('header button').onclick = () => dialog.close()
  dialog.querySelectorAll('[data-court]').forEach(
    (el, i) =>
      (el.onclick = () => {
        dialog.close()
        go(realms[i])
      }),
  )
  dialog.onclose = () => {
    resize.disconnect()
    scene.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose()
        m.material.dispose()
      }
    })
    renderer.dispose()
    renderer.forceContextLoss()
    dialog.remove()
  }
}
