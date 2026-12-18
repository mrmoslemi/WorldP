import * as T from '../studio/vendor/three.module.min.js'
import { staff } from './crew.js'
import { alphabet, encode, stops } from './protocol.js'
import { paint } from '../instrument/engraving.js'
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
const tau = Math.PI * 2
const canvas = document.querySelector('#model'),
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(32, 1, 0.1, 100)
scene.environment = studio()
scene.environmentIntensity = 0.72
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
scene.add(new T.HemisphereLight(0xfff7dc, 0x806455, 0.84))
for (const [x, y, z, c] of [
  [4, 7, 5, 0xffe6bc],
  [-4, 3, -4, 0xffc674],
  [-3, 1, 3, 0xbbeaff],
]) {
  const l = new T.DirectionalLight(c, x > 0 ? 2.16 : 1.04)
  if (x > 0) {
    l.castShadow = true
    l.shadow.mapSize.set(1024, 1024)
    Object.assign(l.shadow.camera, { left: -6, right: 6, bottom: -6, top: 7, near: 0.2, far: 23 })
    l.shadow.camera.updateProjectionMatrix()
    l.shadow.normalBias = 0.018
    l.shadow.bias = -0.0002
  }
  l.position.set(x, y, z)
  scene.add(l)
}
// Render the illuminated work deck separately from the signal beams.
// These low fill lights are illustrative, not the photometric range test.
const daylight = scene.children.filter((l) => l.isLight).map((l) => [l, l.intensity])
const workLights = [-3.1, 3.1].map((x) => add(scene, new T.PointLight(0xffad5c, 0, 7, 2), x, 3.26, 1.24))
let dark = false
function lighting(night) {
  if (dark === night) return
  dark = night
  for (const [l, power] of daylight) l.intensity = night ? power * 0.39 : power
  for (const light of workLights) light.intensity = night ? 6.1 : 0
  scene.environmentIntensity = night ? 0.33 : 0.72
}
function mat(color, metalness = 0.1, roughness = 0.38) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}
const gold = mat(0xe4ac52, 0.83),
  steel = mat(0x243b40, 0.72),
  cream = mat(0xffe8b3),
  red = mat(0xb03724),
  green = mat(0x11615b),
  silver = mat(0xbdd9ec, 0.95, 0.1),
  rope = mat(0xcf9955),
  wood = mat(0xffffff)
wood.map = paint(512, 512, (c) => {
  c.fillStyle = '#834322'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 850; i++) {
    c.strokeStyle = i % 2 ? '#ffba672d' : '#29100855'
    c.beginPath()
    for (let y = 0; y <= 512; y += 8)
      c.lineTo(i * 0.61 + 4 * Math.sin(y * 0.025 + i * 0.019) + Math.random(), y)
    c.stroke()
  }
})
function add(g, o, x = 0, y = 0, z = 0) {
  g.add(o)
  o.position.set(x, y, z)
  return o
}
const group = (g, ...p) => add(g, new T.Group(), ...p)
const box = (g, m, x, y, z, w, h, d) => add(g, new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z)
function cyl(g, m, x, y, z, r, h, axis = 'y', n = 48) {
  let a = add(g, new T.Mesh(new T.CylinderGeometry(r, r, h, n), m), x, y, z)
  if (axis === 'x') a.rotation.z = Math.PI / 2
  if (axis === 'z') a.rotation.x = Math.PI / 2
  return a
}
function rod(g, m, a, b, r = 0.04) {
  let p = new T.Vector3(...a),
    q = new T.Vector3(...b),
    mid = p.clone().lerp(q, 0.5)
  let obj = cyl(g, m, ...mid.toArray(), r, p.distanceTo(q), 'y', 12)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
  return obj
}
function ring(g, m, x, y, z, r, t = 0.025) {
  return add(g, new T.Mesh(new T.TorusGeometry(r, t, 8, 64), m), x, y, z)
}
function selectorFace() {
  const signs = [...alphabet.trim(), '␣', '↑', '■', '!', '✓', ...'0123456789']
  const map = paint(1024, 1024, (c) => {
    c.translate(512, 512)
    c.fillStyle = '#10282b'
    c.fillRect(-512, -512, 1024, 1024)
    c.textAlign = 'center'
    c.font = 'bold 54px Georgia, serif'
    for (const [i, symbol] of signs.entries()) {
      c.fillStyle = i < alphabet.length ? '#ffebba' : '#ff9870'
      c.fillText(symbol, 0, -411)
      c.fillRect(-3, -395, 6, 47)
      c.rotate(tau / stops)
    }
    c.strokeStyle = '#c69453'
    c.lineWidth = 7
    c.beginPath()
    c.arc(0, 0, 339, 0, tau)
    c.stroke()
  })
  return new T.Mesh(new T.CircleGeometry(0.438, 96), new T.MeshBasicMaterial({ map }))
}
function dial(g, x, y, z, n) {
  const a = group(g, x, y, z)
  cyl(a, steel, 0, 0, 0, 0.49, 0.14, 'z')
  ring(a, gold, 0, 0, 0.08, 0.48, 0.045)
  if (n === stops) add(a, selectorFace(), 0, 0, 0.077)
  else
    for (let i = 0; i < n; i++) {
      let p = group(a)
      p.rotation.z = (i * tau) / n
      box(p, cream, 0, 0.39, 0.08, 0.035, 0.1, 0.02)
    }
  const h = group(a, 0, 0, 0.13)
  box(h, gold, 0, 0.16, 0, 0.07, 0.45, 0.06)
  cyl(h, wood, 0, 0.254, 0.12, 0.064, 0.24, 'z')
  cyl(h, gold, 0, 0, 0, 0.105, 0.15, 'z')
  return h
}
function base(g) {
  for (const x of [-4, 0, 4])
    for (let z of [-1.77, 1.77]) {
      cyl(g, steel, x, 0.09, z, 0.218, 0.36)
      cyl(g, gold, x, 0.055, z, 0.232, 0.053)
    }
  for (const [y, m, w, h, d] of [
    [0.22, steel, 9.12, 0.15, 4.52],
    [0.315, gold, 9.07, 0.043, 4.48],
    [0.442, wood, 9, 0.212, 4.42],
    [0.563, gold, 9.028, 0.051, 4.432],
    [0.609, green, 8.94, 0.075, 4.38],
  ])
    box(g, m, 0, y, 0, w, h, d)
  const plank = wood.clone()
  plank.color.set(0xbea58a)
  for (let i = 0; i < 16; i++) {
    box(g, plank, 0, 0.645, (i - 7.5) * 0.2667, 8.79, 0.01, 0.255)
    if (i % 2 === 0)
      for (let x of [-4.3, 4.3]) cyl(g, gold, x, 0.656, (i - 7.5) * 0.2667, 0.026, 0.008, 'y', 8)
  }
  // The posts and rail enclose the back edge without blocking the sight tubes.
  for (let x of [-4.35, -2.14, 0, 2.14, 4.35]) {
    box(g, wood, x, 1.1, -2.06, 0.105, 0.905, 0.105)
    cyl(g, gold, x, 1.571, -2.06, 0.085, 0.061)
  }
  for (let y of [1, 1.474]) rod(g, wood, [-4.34, y, -2.06], [4.34, y, -2.06], 0.049)
  for (let x of [-4.4, 4.4]) for (let z of [-2.12, 2.12]) cyl(g, gold, x, 0.65, z, 0.066, 0.042)
}
// White bands mark the two faces of a command vane. The small green
// ready signal is kept down until the setting interval has elapsed.
function signals(g, mode) {
  const y = mode === 1 ? 2.978 : 3.72
  const x = mode === 1 ? 0 : 3.23
  if (mode !== 1) mast(g, x, 4.61)
  rod(g, steel, [x - 0.94, y, -0.25], [x + 0.94, y, -0.25], 0.055)
  const vanes = [-0.685, 0.685].map((offset) => {
    const v = group(g, x + offset, y, 0.14)
    cyl(g, gold, x + offset, y, -0.202, 0.067, 0.71, 'z')
    box(v, red, 0, 0.175, 0, 0.165, 0.542, 0.076)
    box(v, cream, 0, 0.335, 0, 0.177, 0.084, 0.085)
    cyl(v, gold, 0, 0, 0, 0.091, 0.102, 'z')
    box(v, red, 0, 0.175, -0.7, 0.145, 0.51, 0.076)
    box(v, cream, 0, 0.335, -0.7, 0.15, 0.076, 0.081)
    v.scale.y = mode === 1 ? 1.33 : 1.09
    v.scale.x = 1.45
    return v
  })
  const ready = group(g, x, y, 0.146)
  cyl(g, gold, x, y, -0.2, 0.063, 0.73, 'z')
  box(ready, green, 0, 0.215, -0.71, 0.19, 0.59, 0.071)
  box(ready, cream, 0, 0.408, -0.71, 0.2, 0.08, 0.08)
  box(ready, green, 0, 0.215, 0, 0.22, 0.59, 0.071)
  box(ready, cream, 0, 0.408, 0, 0.229, 0.08, 0.08)
  ready.scale.set(1.32, 1.14, 1)
  return (f) => {
    ready.rotation.z = f.shown ? 0 : Math.PI / 2
    vanes.forEach((v, i) => (v.rotation.z = f.control ? 0 : ((i ? -1 : 1) * Math.PI) / 2))
  }
}
function mast(g, x, h) {
  box(g, wood, x, (h + 0.65) / 2, -0.25, 0.25, h - 0.65, 0.32)
  for (let y of [0.8, 1.6, h - 0.25, h]) box(g, gold, x, y, -0.25, 0.29, 0.09, 0.36)
  for (let z of [-1, 0.6]) rod(g, wood, [x, 0.66, z], [x, 1.85, -0.25], 0.09)
  cyl(g, gold, x, h + 0.13, -0.25, 0.095, 0.2)
}
function village(g) {
  const move = []
  for (let x of [-1.85, 0, 1.85]) {
    mast(g, x, 5.96)
    let wheel = group(g, x, 5.65, 0.12)
    cyl(wheel, steel, 0, 0, 0, 0.32, 0.15, 'z')
    ring(wheel, gold, 0, 0, 0.1, 0.32)
    for (let j = 0; j < 3; j++) box(wheel, gold, 0, 0, 0.1, 0.04, 0.58, 0.04).rotation.z = (j * tau) / 6
    cyl(wheel, gold, 0, 0, -0.1, 0.08, 0.57, 'z')
    for (let side of [-1, 1]) cyl(g, rope, x + side * 0.32, 3.66, 0.12, 0.026, 3.98)
    let load = group(g, x + 0.32, 0, 0.12)
    cyl(load, steel, 0, 0, 0, 0.145, 0.54)
    for (let h of [-0.23, 0.23]) cyl(load, gold, 0, h, 0, 0.16, 0.065)
    let flag = group(g, x - 0.32, 0, 0.12)
    cyl(flag, red, 0, 0, 0.12, 0.57, 0.07, 'z')
    ring(flag, rope, 0, 0, 0.14, 0.58, 0.047)
    ring(flag, cream, 0, 0, 0.16, 0.45, 0.027)
    box(flag, cream, 0, 0, 0.17, 0.42, 0.42, 0.02).rotation.z = 0.785
    cyl(flag, gold, 0, 0, 0.19, 0.09, 0.04, 'z')
    box(g, wood, x, 1.67, 0.45, 1.14, 1.18, 0.36)
    cyl(g, steel, x, 1.67, 0.13, 0.32, 0.38, 'z')
    let h = dial(g, x, 1.67, 0.79, 12)
    move.push((v) => {
      let y = 2.53 + v * 1.17
      flag.position.y = y
      load.position.y = 7.34 - y
      wheel.rotation.z = h.rotation.z = -(y - 2.53) / 0.32
    })
  }
  return (a) => move.forEach((f, i) => f(a[i]))
}
function provincial(g) {
  const moves = []
  for (let x of [-1.43, 1.43]) {
    mast(g, x, 5.08)
    for (let y of [1.81, 4.84]) {
      cyl(g, steel, x, y, 0, 0.31, 0.51, 'z')
      ring(g, gold, x, y, 0.21, 0.31)
    }
    for (let s of [-1, 1]) cyl(g, rope, x + s * 0.31, 3.325, 0.12, 0.03, 3.03)
    let arm = group(g, x, 4.84, 0.36)
    box(arm, wood, 0, 0.31, 0, 0.18, 1.84, 0.16)
    box(arm, red, 0, 0.82, 0, 0.39, 1.04, 0.17)
    for (let y of [0.46, 1.14]) box(arm, cream, 0, y, 0, 0.4, 0.15, 0.18)
    box(arm, steel, 0, -0.51, 0, 0.35, 0.33, 0.28)
    for (let y of [-0.62, -0.4]) box(arm, gold, 0, y, 0, 0.36, 0.055, 0.29)
    cyl(arm, gold, 0, 0, 0, 0.22, 0.35, 'z')
    // A slim rear witness on the same through-shaft stays in view even
    // when the front paddle is pointing down along the timber mast.
    cyl(arm, steel, 0, 0, -0.483, 0.112, 1.11, 'z')
    box(arm, wood, 0, 0.33, -0.972, 0.127, 1.66, 0.08)
    box(arm, red, 0, 0.821, -0.972, 0.287, 0.982, 0.094)
    for (const y of [0.46, 1.14]) box(arm, cream, 0, y, -0.972, 0.296, 0.14, 0.105)
    cyl(arm, gold, 0, 0, -0.978, 0.188, 0.18, 'z')
    box(arm, steel, 0, -0.45, -0.972, 0.266, 0.24, 0.18)
    cyl(g, gold, x, 1.81, 0.48, 0.09, 0.62, 'z')
    let h = dial(g, x, 1.81, 0.82, 8)
    moves.push((v) => (arm.rotation.z = h.rotation.z = (-v * tau) / 8))
  }
  for (let y of [2.978, 4.84]) rod(g, gold, [-1.43, y, -0.25], [1.43, y, -0.25], 0.07)
  return (a) => moves.forEach((f, i) => f(a[i]))
}
function royal(g) {
  const columns = [-3.24, -1.78, -0.59, 0.6, 1.79, 2.98]
  const wings = []
  const glow = paint(128, 128, (c) => {
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    fade.addColorStop(0, '#fffada')
    fade.addColorStop(0.35, '#ffc45096')
    fade.addColorStop(0.55, '#ffb32f42')
    fade.addColorStop(1, '#ffac1f00')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 128)
  })
  const halo = new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false })
  const sun = new T.MeshBasicMaterial({ color: 0xfff4bd })
  const warm = halo.clone()
  warm.color.set(0xff8837)
  const wick = new T.MeshBasicMaterial({ color: 0xfff1a8 })
  const ember = new T.MeshBasicMaterial({ color: 0xff942a })
  const reflector = new T.MeshBasicMaterial({
    map: paint(256, 256, (c) => {
      const g = c.createRadialGradient(128, 133, 2, 128, 128, 128)
      for (const [d, color] of [
        [0, '#ffec93'],
        [0.23, '#ffb544'],
        [0.68, '#ff9220'],
        [0.83, '#ffbb48'],
        [1, '#a94e12'],
      ])
        g.addColorStop(d, color)
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }),
  })
  const flameGeometry = new T.LatheGeometry(
    [
      [0, -0.103],
      [0.051, -0.082],
      [0.069, -0.036],
      [0.061, 0.014],
      [0.038, 0.075],
      [0, 0.188],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  )
  // Two opposed lamp cartridges at each of the twelve shutter positions.
  // Flame height varies slightly. The binary state comes only from the shutter.
  function lamp(lens) {
    const insert = group(lens, 0, -0.027, 0.072)
    cyl(insert, steel, 0, -0.27, 0, 0.086, 0.3, 'y', 12)
    cyl(insert, gold, 0, -0.143, 0, 0.105, 0.11, 'y', 12)
    const flame = add(insert, new T.Mesh(flameGeometry, wick))
    const shell = add(insert, new T.Mesh(flameGeometry, ember), 0, 0, -0.015)
    shell.scale.set(1.38, 1.28, 0.4)
    return { insert, flame }
  }
  const shade = mat(0x0d2226, 0.04, 0.94)
  for (const x of [-3.96, -2.5, 3.8]) {
    mast(g, x, 5.63)
    cyl(g, gold, x, 5.88, -0.25, 0.143, 0.13, 'y', 8)
    add(g, new T.Mesh(new T.OctahedronGeometry(0.174), gold), x, 6.042, -0.25)
  }
  for (const y of [2.77, 4.2, 5.63]) {
    box(g, wood, -0.08, y, -0.25, 8.12, 0.19, 0.34)
    for (const sign of [-1, 1]) box(g, gold, -0.08, y + 0.078 * sign, -0.25, 8.17, 0.035, 0.365)
  }
  // Opposed sightlines require two separately aimed banks. Both sets of
  // shutters share the same six linkages, including the red order column.
  columns.forEach((x, i) => {
    const pin = (i - 2.5) * 0.425
    box(g, steel, x, 4.2, -0.25, 0.124, 2.77, 0.44)
    for (const side of [-1, 1]) {
      const z = -0.25 + side * 0.32
      cyl(g, steel, x, 5.61, z, 0.105, 0.5, 'y', 12)
      cyl(g, gold, x, 5.805, z, 0.12, 0.043, 'y', 12)
      cyl(g, steel, x, 5.85, z, 0.135, 0.052, 'y', 12)
      add(g, new T.Mesh(new T.ConeGeometry(0.18, 0.109, 12), gold), x, 5.91, z)
    }
    rod(g, rope, [pin, 2.13, 0], [x, 2.78, 0], 0.023)
    for (const dir of [1, -1]) {
      const face = group(g, x, 4.2, -0.25)
      if (dir < 0) face.rotation.y = Math.PI
      const enamel = i ? green : red
      const label = i ? 2 ** (5 - i) : '◆'
      const plate = new T.MeshBasicMaterial({
        map: paint(256, 112, (c) => {
          c.fillStyle = i ? '#123438' : '#872e21'
          c.fillRect(0, 0, 256, 112)
          c.strokeStyle = '#e5b05c'
          c.lineWidth = 7
          c.strokeRect(4, 4, 248, 104)
          c.fillStyle = '#ffe3a2'
          c.textAlign = 'center'
          c.font = 'bold 84px Georgia'
          c.fillText(label, 128, 84)
        }),
      })
      box(face, enamel, 0, 0, 0.25, 0.66, 0.295, 0.19)
      add(face, new T.Mesh(new T.PlaneGeometry(0.66, 0.295), plate), 0, 0, 0.348)
      for (let j = 0; j < 2; j++) {
        const lens = group(face, 0, j ? -0.71 : 0.71, 0.46)
        const tube = add(
          lens,
          new T.Mesh(new T.CylinderGeometry(0.545, 0.545, 0.548, 36, 1, true), steel),
          0,
          0,
          -0.134,
        )
        tube.rotation.x = Math.PI / 2
        cyl(lens, steel, 0, 0, -0.391, 0.543, 0.05, 'z')
        ring(lens, gold, 0, 0, -0.25, 0.545, 0.022)
        const { insert, flame } = lamp(lens)
        ring(lens, gold, 0, 0, 0.146, 0.51, 0.034)
        ring(lens, enamel, 0, 0, 0.216, 0.477, 0.052)
        const glass = add(lens, new T.Mesh(new T.CircleGeometry(0.474, 48), silver), 0, 0, 0.14)
        ring(lens, gold, 0, 0, 0.339, 0.437, 0.025)
        const blades = []
        for (let k = -2; k <= 2; k++) {
          const y = k * 0.171
          const blade = box(lens, shade, 0, y, 0.33, 2 * Math.sqrt(0.439 ** 2 - y * y), 0.17, 0.016)
          blades.push(blade)
        }
        const shine = add(lens, new T.Sprite(halo), 0, 0, 0.447)
        shine.scale.setScalar(2.12)
        wings.push((f) => {
          const shutter = f.shown && !!(f.outgoing.shutters ?? f.lights)[i][j]
          const failed = dir > 0 && shutter && !f.lights[i][j]
          const open = shutter && !failed
          insert.visible = dark && !failed
          flame.scale.y = 1 + 0.07 * Math.sin(f.time * 12 + i * 2 + j)
          glass.material = open ? (dark ? reflector : sun) : steel
          glass.position.z = dark && open ? -0.005 : 0.14
          shine.material = dark ? warm : halo
          // The glow illustrates the sight along the axis, not a light
          // source inside the cabinet. Hide it on the far face.
          shine.visible = open && dir * camera.position.z > 0
          for (const blade of blades) blade.rotation.x = shutter ? 1.54 : 0
        })
      }
    }
  })
  // Each angular stop on this cylinder encodes one complete sign. When
  // its six pegs reach the followers, a raised pin selects an upper light.
  for (const x of [-1.57, 1.57]) {
    box(g, wood, x, 1.1, 0, 0.21, 0.9, 1.1)
    cyl(g, gold, x, 1.445, 0, 0.26, 0.27, 'x')
  }
  const drum = group(g, 0, 1.445, 0)
  cyl(drum, steel, 0, 0, 0, 0.562, 2.68, 'x')
  cyl(drum, gold, 0, 0, 0, 0.126, 3.77, 'x')
  const tracks = []
  for (let i = 0; i < stops; i++) {
    const row = group(drum)
    row.rotation.x = (i * tau) / stops
    const order = i >= alphabet.length
    const pairs = encode(2, order ? i - alphabet.length : i, order)
    tracks.push(pairs)
    pairs.forEach(([top], j) => {
      if (top) box(row, j ? gold : red, (j - 2.5) * 0.425, 0.59, 0, 0.264, 0.083, 0.061)
    })
    for (const end of [-1.34, 1.34]) box(row, gold, end, 0.616, 0, 0.089, 0.089, 0.056)
  }
  for (let i = 0; i <= 6; i++) {
    const x = (i - 3) * 0.425
    cyl(drum, gold, x, 0, 0, 0.57, 0.026, 'x')
  }
  const followers = columns.map((_, i) => {
    const x = (i - 2.5) * 0.425,
      follower = group(g, x, 2.066, 0)
    cyl(follower, cream, 0, 0, 0, 0.058, 0.12, 'x', 12)
    cyl(follower, gold, 0, 0.112, 0, 0.027, 0.182)
    return follower
  })
  cyl(g, gold, 0, 2.23, -0.06, 0.049, 2.75, 'x')
  for (const side of [-1, 1]) cyl(drum, gold, side * 1.34, 0, 0, 0.602, 0.084, 'x')
  box(g, wood, 0, 1.24, 0.72, 0.32, 1.19, 0.172)
  cyl(g, steel, 0, 1.81, 0.64, 0.14, 0.446, 'z')
  const crank = dial(g, 0, 1.81, 0.821, stops)
  const mask = dial(g, -1.33, 1.81, 0.821, 2)
  cyl(g, gold, -1.33, 1.81, 0.615, 0.081, 0.456, 'z')
  rod(g, rope, [-1.33, 2.18, 0.615], [-2.5, 2.78, 0], 0.022)
  box(g, wood, -1.33, 1.24, 0.72, 0.32, 1.19, 0.172)
  return ([position], f) => {
    drum.rotation.x = crank.rotation.z = f.drumAngle
    mask.rotation.z = f.shown ? 0.79 : -0.79
    for (const wing of wings) wing(f)
    const index = Math.round(position)
    const lift = 0.067 * Math.max(0, 1 - 2 * Math.abs(index - position))
    const row = tracks[(index + stops) % stops]
    followers.forEach((pin, i) => (pin.position.y = 2.066 + row[i][0] * lift))
  }
}
const models = [village, provincial, royal].map((build, mode) => {
  let g = group(scene)
  const deck = group(g)
  base(deck)
  if (mode === 2) deck.scale.x = 1.38
  const move = build(g),
    crew = staff(g, mode),
    flags = mode === 2 ? null : signals(g, mode)
  g.traverse((o) => {
    if (o.isMesh && !o.material.transparent) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  return {
    g,
    update(f) {
      move(f.values, f)
      flags?.(f)
      crew(f)
    },
  }
})
let yaw,
  pitch,
  zoom,
  close = false,
  dirty = true
const reverse = document.querySelector('#reverse')
function reset() {
  reverse.setAttribute('aria-pressed', 'false')
  reverse.textContent = 'Checker’s view'
  const sunRelay = canvas.parentElement.classList.contains('royal')
  canvas.parentElement.classList.toggle('detail', close)
  yaw = sunRelay ? (close ? -0.75 : 0.12) : 0.24
  pitch = sunRelay && close ? 0.385 : 0.265
  zoom = 1
  dirty = true
}
reset()
reverse.onclick = () => {
  const back = reverse.getAttribute('aria-pressed') !== 'true'
  close = false
  detail.textContent = 'Inspect drive'
  reset()
  if (back) {
    yaw = Math.PI + 0.055
    pitch = 0.185
    reverse.setAttribute('aria-pressed', 'true')
    reverse.textContent = 'Receiving side'
  }
}
document.querySelector('#home').onclick = () => {
  close = false
  detail.textContent = 'Inspect drive'
  reset()
}
const detail = document.querySelector('#detail')
detail.onclick = () => {
  close = !close
  detail.textContent = close ? 'Full view' : 'Inspect drive'
  reset()
}
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId)
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    yaw -= e.movementX * 0.009
    const back = Math.cos(yaw) < 0
    reverse.setAttribute('aria-pressed', String(back))
    reverse.textContent = back ? 'Receiving side' : 'Checker’s view'
    pitch = T.MathUtils.clamp(pitch + e.movementY * 0.009, -1.3, 1.4)
    dirty = true
  }
}
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom = T.MathUtils.clamp(zoom * Math.exp(0.001 * e.deltaY), 0.32, 2.2)
  dirty = true
}
new ResizeObserver(() => {
  dirty = true
}).observe(canvas)
export function draw(mode, frames, change, night) {
  if (!change && !dirty) return
  dirty = false
  lighting(night)
  models.forEach(({ g }, i) => (g.visible = i === mode))

  let w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  if (camera.aspect !== w / frames.length / h || canvas.width !== Math.floor(w * renderer.getPixelRatio()))
    renderer.setSize(w, h, false)
  camera.aspect = w / frames.length / h
  camera.updateProjectionMatrix()
  const target = new T.Vector3(0, close ? 1.67 : mode === 2 ? 3.48 : 3.21, close ? 0.5 : 0)
  let r =
    zoom *
    (close ? (mode === 2 ? 6.35 : 7.98) : 16.65) *
    Math.max(1, (close ? 1.52 : mode === 2 ? 1.64 : 1.27) / camera.aspect)
  camera.position.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(target)
  camera.lookAt(target)
  renderer.setScissorTest(true)
  frames.forEach((frame, i) => {
    models[mode].update(frame)
    renderer.setViewport((i * w) / frames.length, 0, w / frames.length, h)
    renderer.setScissor((i * w) / frames.length, 0, w / frames.length, h)
    renderer.render(scene, camera)
  })
  renderer.setScissorTest(false)
}
