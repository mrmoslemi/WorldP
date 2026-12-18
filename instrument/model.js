import * as T from '../studio/vendor/three.module.min.js'
import { binding, paint } from './engraving.js'
import { gears, setting, axisX as X, axisY as Y, pivot, centre, along } from './mechanism.js'
import { nowruzOffset } from './receiver.js'
import { rad } from './sky.js'
async function volume(name) {
  const response = await fetch('./build/stl/' + name + '.stl')
  if (!response.ok) throw Error(name)
  const bytes = new DataView(await response.arrayBuffer())
  const n = bytes.getUint32(80, true)
  if (84 + n * 50 !== bytes.byteLength) throw Error(name)
  const positions = new Float32Array(n * 9)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 9; j++) positions[i * 9 + j] = bytes.getFloat32(96 + 50 * i + 4 * j, true)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}
export function build(scene, redraw) {
  const mat = (color, metalness = 0.3, map = null) =>
    new T.MeshStandardMaterial({ color, metalness, map, roughness: 0.48 })
  const wood = mat(0xe4b98e, 0.1, binding(true)),
    brass = mat(0xd89a41, 0.78),
    edge = mat(0xffda8c, 0.7),
    blue = mat(0x166569),
    ink = mat(0x142427),
    red = mat(0xb03718),
    steel = mat(0xb7c7c9, 0.7)
  const group = (parent, ...xyz) => {
    const a = new T.Group()
    parent.add(a)
    if (xyz.length) a.position.set(...xyz)
    return a
  }
  const mesh = (parent, geometry, material, ...xyz) => {
    const m = new T.Mesh(geometry, material)
    parent.add(m)
    m.position.set(...xyz)
    return m
  }
  const box = (parent, color, w, h, d, ...v) => mesh(parent, new T.BoxGeometry(w, h, d), color, ...v)
  const tube = (parent, color, r, h, x, y, z) => {
    const a = mesh(parent, new T.CylinderGeometry(r, r, h, 60), color, x, y, z + h / 2)
    a.rotation.x = Math.PI / 2
    return a
  }
  const bank = new Map()
  function stl(parent, name, color, ...xyz) {
    if (!bank.has(name)) bank.set(name, volume(name))
    const part = group(parent, ...xyz)
    bank
      .get(name)
      .then((g) => {
        mesh(part, g, color, 0, 0, 0)
        redraw()
      })
      .catch(() => {
        document.querySelector('#warning').textContent = 'Missing print file · ' + name
      })
    return part
  }
  function paper(name) {
    const t = new T.TextureLoader().load('./build/' + name + '.png', redraw)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
    return mat(0xeed4a1, 0.04, t)
  }
  function face(p, m, r, z, ri = 0, ratio = 1) {
    const geo = new T.RingGeometry(ri, r, 144)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * ratio, 0.5 + (uv.getY(i) - 0.5) * ratio)
    return mesh(p, geo, m, 0, 0, z)
  }
  const world = group(scene)
  world.rotation.x = -Math.PI / 2
  // All assemblies share the same millimetre datum used by the cutting files.
  const parts = []
  function part(offset, focus, size, view = [-2.55, 0.47]) {
    const g = group(world)
    parts.push({
      g,
      offset: new T.Vector3(...offset),
      focus: new T.Vector3(focus[0], focus[2], -focus[1]),
      size,
      view,
    })
    return g
  }
  const foot = part([0, 0, -235], [50, 140, -65], 690)
  const train = part([0, -80, -30], [50, 85, 14], 512, [-2.9, 1.08])
  const sphere = part([-115, -45, 180], [0, 0, 140], 222, [-3, 0.53])
  const chamber = part([0, -165, 255], [0, 25, 145], 375)
  const glass = part([-90, 145, 185], [27, 210, 158], 392, [-0.6, 0.32])
  const compass = part([-160, 180, 25], [-95, 295, 15], 168, [-3, 1.22])
  const drive = part([196, 65, 58], [97, 236, 96], 389, [-1.38, 0.67])
  function rod(o, m, r, a, b) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const bar = mesh(
      o,
      new T.CylinderGeometry(r, r, from.distanceTo(to), 20),
      m,
      ...from.clone().lerp(to, 0.5).toArray(),
    )
    bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
    return bar
  }
  // Optional cabinet skins fit between the corner posts. Keep the clock datum unchanged.
  const cabinet = group(foot)
  const lacquer = mat(0x103d40, 0.21)
  const walnut = mat(0xe6bc98, 0.06, paint(1024, 1024, (c, w, h) => {
    c.fillStyle = '#693620'
    c.fillRect(0, 0, w, h)
    let seed = 43
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < 2600; i++) {
      const y = random() * 1061 - 18
      c.strokeStyle = random() > .52 ? '#ffbd761c' : '#1e08052a'
      c.beginPath()
      for (let x = 0; x <= w; x += 8)
        c.lineTo(x, y + 14 * Math.sin(x / 166 + y / 67) + 2 * Math.cos(x / 41 + i))
      c.stroke()
    }
  }))
  box(foot, walnut, 400, 540, 12, 50, 140, -6)
  box(foot, walnut, 400, 540, 12, 50, 140, -158)
  box(foot, blue, 401, 541, 3, 50, 140, -12)
  for (const z of [-159, -4]) for (const x of [-150, 250]) box(foot, brass, 2, 540, 3, x, 140, z)
  for (const x of [-140, 240])
    for (const y of [-120, 400]) {
      tube(foot, brass, 10, 140, x, y, -152)
      for (const z of [-152, -141, -32, -22]) tube(foot, edge, 13, 7, x, y, z)
    }
  for (const [x, y] of [
    [-128, -108],
    [228, -108],
    [50, 388],
  ]) {
    tube(foot, brass, 3, 40, x, y, -180)
    tube(foot, edge, 11, 5, x, y, -182)
  }
  const nameplate = mat(0xffffff, 0.42, paint(768, 180, (c,w,h) => {
    c.fillStyle = '#ebbd70'
    c.fillRect(0,0,w,h)
    c.strokeStyle = c.fillStyle = '#30221a'
    c.lineWidth = 5
    c.strokeRect(12,12,w-24,h-24)
    c.font = 'bold 100px Georgia'
    c.textAlign = 'center'
    c.fillText('V A R A   II', w/2, 125)
    for (const x of [48,w-48]) {
      c.beginPath()
      c.arc(x,90,10,0,Math.PI*2)
      c.fill()
    }
  }))
  for (const [x,y,angle,width] of [[-142,140,-90,492],[242,140,90,492],[50,402,180,352],[50,-122,0,352]]) {
    const wall = group(cabinet,x,y,-82)
    wall.rotation.z = angle * rad
    box(wall, walnut, width, 10, 138, 0, 0, 0)
    for (const z of [-59,59]) {
      box(wall, brass, width, 5, 5, 0,-6,z)
      box(wall, edge, width, 2, 1, 0,-9,z)
    }
    const bays = width > 400 ? 3 : 2
    const span = (width-12)/bays
    for (let j=0; j<bays; j++) {
      const bay = group(wall, (j-(bays-1)/2)*span, -5, 0)
      box(bay, brass, span-12, 3, 98, 0,0,0)
      box(bay, lacquer, span-16, 3, 94, 0,-1,0)
      box(bay, walnut, span-27, 3, 83, 0,-2,0)
      if (bays===3 && j===1) {
        mesh(bay, new T.PlaneGeometry(118,28), nameplate, 0,-4,0).rotation.x = Math.PI/2
      } else {
        for (const [r,m,depth] of [[18,brass,4],[15,ink,5],[9,edge,6]])
          rod(bay,m,r,[0,-depth+1,0],[0,-depth,0])
        rod(bay, brass, 3, [0,-6,0],[0,-16,0])
        mesh(bay,new T.TorusGeometry(17,2.1,10,48),edge,0,-13,-15).rotation.x = Math.PI/2
      }
    }
  }
  for (const z of [-156,-7]) {
    for (const y of [-130,410]) box(foot,brass,400,2,4,50,y,z)
  }
  // Fine brass stringing on the work surface.
  for (const inset of [8,12]) {
    for (const x of [-150+inset,250-inset]) box(foot,brass,1,540-2*inset,.35,x,140,.18)
    for (const y of [-130+inset,410-inset]) box(foot,brass,400-2*inset,1,.35,50,y,.18)
  }
  // Interface volume for a purchased spring movement. No hidden electric drive.
  tube(foot, ink, 65, 109, 0, 0, -152)
  for (const z of [-150, -51]) tube(foot, brass, 66, 5, 0, 0, z)
  tube(foot, edge, 28, 6, 0, 0, -43)
  const wheels = [0, 60.15, 143.3, 242.45].map((r, i) => {
    const x = (r * X) / 242.45,
      y = (r * Y) / 242.45,
      p = group(train, x, y)
    stl(p, ['A20', 'B100-20', 'C146-18', 'D180'][i], [edge, blue, brass, blue][i], 0, 0, [2, 2, 10, 18][i])
    if (i) {
      stl(train, ['', 'B-foot', 'C-foot', 'D-foot'][i], brass, x, y, 0)
      tube(train, steel, 3, [0, 18, 26, 65][i], x, y, 0)
      tube(train, steel, 6, 0.5, x, y, [0, 1.5, 9.5, 17.5][i])
    }
    return p
  })
  const A = wheels[0]
  stl(A, 'thrust', edge, 0, 0, 0)
  stl(A, 'dog', brass, 0, 0, -31)
  tube(A, steel, 3, 132, 0, 0, -32)
  tube(A, brass, 1.5, 12, 15, 0, -37)
  stl(A, 'seat', brass, 0, 0, 34)
  stl(A, 'noon-ring', blue, 0, 0, 32)
  const dial = (year) =>
    mat(
      0xffffff,
      0.1,
      paint(1536, 1536, (c) => {
        c.translate(768, 768)
        c.fillStyle = '#153939'
        c.fillRect(-768, -768, 1536, 1536)
        c.fillStyle = '#ffda8b'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = 'bold 31px Georgia'
        const n = year ? 365 : 360
        for (let i = 0; i < n; i++) {
          c.save()
          c.rotate(((year ? 1 : -1) * i * 2 * Math.PI) / n)
          c.fillRect(-1, -761, 2, i % 5 ? 13 : 29)
          if (i % (year ? 10 : 15) === 0) c.fillText(i + (year ? 1 : 0), 0, -704)
          c.restore()
        }
      }),
    )
  const dialA = face(A, dial(false), 102.5, 34.2, 90)
  const dialD = face(wheels[3], dial(true), 87, 23.2, 73)
  box(train, edge, 20, 3, 2, -103, 0, 36)
  tube(train, red, 2, 2, -97, 0, 37)
  tube(train, brass, 3, 35, -111, 0, 0)
  box(train, edge, 17, 3, 2, X + 89, Y, 25)
  tube(train, brass, 3, 24, X + 96, Y, 0)
  tube(train, red, 2, 2, X + 84, Y, 26)
  // Clockwise east engraving cancels the parity of the one reflection.
  const earth = group(sphere, 0, 0, 140)
  const map = paper('earth')
  map.color.set(0xffffff)
  const globe = mesh(earth, new T.SphereGeometry(80, 144, 96), map, 0, 0, 0)
  globe.rotation.x = Math.PI / 2
  globe.scale.z = -1
  const caps = group(earth)
  stl(caps, 'north-cap', blue, 0, 0, 0)
  stl(caps, 'south-cap', brass, 0, 0, 0).rotation.x = Math.PI
  // Blackened hood and hooded north window. Section removes its skin.
  const skin = group(chamber)
  function pierced(w, h, z, r, y = 0) {
    const sheet = new T.Shape()
    sheet.moveTo(-w / 2, -h / 2)
    sheet.lineTo(w / 2, -h / 2)
    sheet.lineTo(w / 2, h / 2)
    sheet.lineTo(-w / 2, h / 2)
    sheet.closePath()
    const hole = new T.Path()
    hole.absarc(0, y, r, 0, Math.PI * 2, true)
    sheet.holes.push(hole)
    return new T.ExtrudeGeometry(sheet, { depth: z, bevelEnabled: false })
  }
  mesh(skin, pierced(196, 230, 3, 12, -20), ink, 0, 20, 49)
  box(skin, ink, 196, 230, 3, 0, 20, 230.5)
  for (const x of [-96.5, 96.5]) box(skin, wood, 3, 230, 177, x, 20, 140.5)
  box(skin, wood, 190, 3, 177, 0, -93.5, 140.5)
  for (const x of [-82.5, 82.5]) box(skin, blue, 25, 3, 177, x, 133.5, 140.5)
  box(skin, blue, 140, 3, 56, 0, 133.5, 80)
  box(skin, blue, 140, 3, 12, 0, 133.5, 210)
  box(skin, blue, 55, 3, 13, -42.5, 133.5, 222.5)
  box(skin, blue, 34, 3, 13, 53, 133.5, 222.5)
  box(skin, blue, 4, 3, 13, 17, 133.5, 222.5)
  for (const z of [217.5, 227.5]) box(skin, blue, 17, 3, 3, 27.5, 133.5, z)
  for (const x of [-98, 98]) {
    for (const y of [-95, 135]) {
      tube(chamber, brass, 3.8, 183, x, y, 49)
      tube(chamber, edge, 5, 6, x, y, 226)
    }
  }
  for (const z of [50, 231]) for (const y of [-94, 134]) rod(chamber, brass, 2.5, [-98, y, z], [98, y, z])
  for (const x of [-111, 111])
    for (const y of [-85, x > 0 ? 0 : 125]) {
      tube(chamber, brass, 5, 49, x, y, 0)
      box(chamber, edge, 21, 10, 3, x > 0 ? 105 : -105, y, 48)
    }
  // Noon witness. Its north-going shadow is centred at meridian transit.
  const shadow = box(skin, ink, 1.95, 1, 0.25, 68, -65, 232.7)
  tube(skin, brass, 1, 70, 68, -65, 232)
  box(skin, edge, 2, 188, 0.5, 68, 29, 232.3)
  for (const x of [62, 74]) box(skin, brass, 0.6, 188, 0.5, x, 29, 232.3)
  const eye = group(chamber, 0, 132, along(132).z)
  mesh(eye, pierced(54, 16, 0.05, 0.3), brass, 0, 0, 0).rotation.x = Math.PI / 2
  box(eye, ink, 30, 0.3, 14, 27, -0.28, 0)
  for (const z of [-8.65, 8.65]) box(chamber, edge, 78, 2, 1.3, 0, 131.7, along(132).z + z)

  const crystal = mat(0xaccdd9, 0.68)
  crystal.roughness = 0.16
  crystal.emissive.set(0x415767)
  const pivotArm = group(glass, 0, Y, pivot.z)
  const mirror = group(pivotArm)
  stl(mirror, 'silver-cradle', blue, 0, 0, -6)
  box(mirror, crystal, 40, 80, 2, 0, 0, -1)
  for (const x of [-46, 46]) {
    const post = group(glass, x, Y, 0)
    box(post, wood, 10, 32, 220, 0, 0, pivot.z - 86)
    box(post, brass, 10, 32, 6, 0, 0, pivot.z + 24)

    const block = stl(post, 'bearing-block', edge, x > 0 ? 5 : -11, 0, pivot.z)
    rod(post, steel, 9.45, [x > 0 ? 5 : -11, 0, pivot.z], [x > 0 ? 11 : -5, 0, pivot.z])
    rod(post, ink, 6.6, [x > 0 ? 4.8 : -11.2, 0, pivot.z], [x > 0 ? 11.2 : -4.8, 0, pivot.z])
    rod(post, steel, 4.6, [x > 0 ? 4.65 : -11.35, 0, pivot.z], [x > 0 ? 11.35 : -4.65, 0, pivot.z])
    block.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZXY')
  }
  box(glass, brass, 112, 32, 8, 0, Y, pivot.z - 200)
  // The foot spans over the date rim and the equation slide.
  for (const x of [-47, 10]) box(glass, blue, 11, 7, pivot.z - 204, x, Y - 15, (pivot.z - 204) / 2)
  rod(pivotArm, brass, 3, [-61, 0, 0], [-20, 0, 0])
  rod(pivotArm, brass, 3, [20, 0, 0], [X + 1, 0, 0])
  const arm = stl(pivotArm, 'lever', brass, X - 11, 0, 0)
  arm.rotation.set(-Math.PI / 2, 0, -Math.PI / 2, 'ZXY')
  rod(pivotArm, edge, 5, [X - 5, 0, -100], [X + 3, 0, -100])
  const cams = group(drive, X, Y, 0)
  stl(cams, 'hub', edge, 0, 0, 23)
  stl(cams, 'declination', brass, 0, 0, 29)
  stl(cams, 'bridge', brass, 0, 0, 35)

  stl(cams, 'equation', blue, 0, 0, 49)
  tube(cams, edge, 6, 5, 0, 0, 55)
  const tilt = group(drive, X, Y, 0)
  tube(tilt, steel, 5, 4, 0, 55, 30)
  tube(tilt, brass, 1.5, 10, 0, 55, 29)
  box(tilt, brass, 12, 135, 3, 0, 116.5, 37)
  box(tilt, brass, 21, 6, 4, 9, 126.5, 39)
  box(tilt, brass, 8, 8, 135, 16, 126.5, 104)
  box(tilt, brass, 21, 6, 6, 9, 126.5, 171)
  box(tilt, brass, 5, 120, 6, 0, 66.5, 171)
  stl(tilt, 'fork', edge, -2.5, 0, 171).rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZXY')
  const slide = group(drive, X - 55, Y, 0)
  tube(slide, steel, 5, 4, 0, 0, 50)
  tube(slide, brass, 1.5, 10, 0, 0, 49)
  box(slide, brass, 94, 12, 3, -41, 0, 57)
  box(slide, brass, 6, 40, 5, -16, -18, 59)
  box(slide, brass, 6, 6, 164, -16, -36, 140)
  box(slide, brass, 6, 41, 5, -16, -56.5, 222.5)
  box(slide, edge, 25, 3, 5, -28, -73, 222.5)
  box(slide, brass, 3, 6, 4, -39, -75, 222.5)
  for (const [x, y, z] of [
    [X, 366, 37],
    [X, 308, 37],
    [-6, Y, 57],
    [18, Y, 57],
  ]) {
    const type = z === 37 ? 'Y' : 'X'
    const guide = group(drive, x, y, 0)
    if (type === 'X') guide.rotation.z = Math.PI / 2
    stl(guide, 'guide-' + type, ink, 0, 0, 0)
    stl(guide, 'lid-' + type, edge, 0, 0, z + 1.675)
  }
  // With the clock stopped, the rollers are held against both falling flanks.
  function coil(parent, x, y, z, vertical) {
    const c = group(parent, x, y, z)
    const points = Array.from({ length: 241 }, (_, j) => {
      const a = (j * Math.PI) / 6
      return new T.Vector3(j / 240, 2.4 * Math.cos(a), 2.4 * Math.sin(a))
    })
    mesh(c, new T.TubeGeometry(new T.CatmullRomCurve3(points), 240, 0.35, 6, false), steel, 0, 0, 0)
    if (vertical) c.rotation.z = Math.PI / 2
    return c
  }
  tube(drive, brass, 3, 46, 100, 308, 0)
  tube(tilt, brass, 1.1, 8, 0, 182, 38)
  rod(tilt, brass, 1.1, [-21.17, 182, 46], [0, 182, 46])
  const springY = coil(drive, 100, 308, 46, true)
  box(drive, blue, 62, 6, 6, 75, 210, 112)
  box(drive, blue, 6, 42, 6, 104, 192, 112)
  const springX = coil(drive, 104, 174, 112, false)
  springX.rotation.z = Math.PI
  const cup = group(compass, -98, 294, 0)
  // One recessed escutcheon surrounds both cups.
  const bezel = group(cup)
  for (const [w,h,m,z] of [[98,63,brass,1],[94,59,ink,2],[90,55,lacquer,3]]) {
    const outline = new T.Shape()
    const l=15-w/2, r=15+w/2, b=-h/2, t=h/2
    outline.moveTo(l+8,b)
    outline.lineTo(r-8,b)
    outline.quadraticCurveTo(r,b,r,b+8)
    outline.lineTo(r,t-8)
    outline.quadraticCurveTo(r,t,r-8,t)
    outline.lineTo(l+8,t)
    outline.quadraticCurveTo(l,t,l,t-8)
    outline.lineTo(l,b+8)
    outline.quadraticCurveTo(l,b,l+8,b)
    for (const [x,radius] of [[0,25],[42,13]]) {
      const hole = new T.Path()
      hole.absarc(x,0,radius,0,Math.PI*2,true)
      outline.holes.push(hole)
    }
    mesh(bezel,new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false}),m,0,0,z-1)
  }
  for (const x of [-26,56]) for (const y of [-23,23]) {
    tube(bezel,edge,2,1,x,y,3)
    box(bezel,ink,3,.45,.2,x,y,4).rotation.z = .6
  }
  stl(cup, 'north-cup', brass, 0, 0, 0)
  tube(cup, blue, 22, 4, 0, 0, 2)
  for (let i = 0; i < 36; i++) {
    const t = group(cup)
    t.rotation.z = (i * Math.PI) / 18
    box(t, edge, 0.7, i % 9 === 0 ? 5 : 2, 0.5, 0, 19, 6)
  }
  const needle = group(cup)
  for (const i of [-1, 1]) box(needle, i > 0 ? red : steel, 3, 17, 1, 0, i * 8, 7)
  stl(cup, 'level-cup', edge, 42, 0, 0)
  tube(cup, blue, 10, 4, 42, 0, 2)
  const bead = tube(cup, edge, 3.6, 1, 42, 0, 6)
  // Scaled sky marker. Its direction is the reverse of the optical incident ray.
  const sun = group(world)
  mesh(sun, new T.SphereGeometry(31, 64, 40), new T.ShaderMaterial({
    vertexShader: `
      varying vec3 normalView;
      varying vec3 surface;
      void main() {
        normalView = normalMatrix * normal;
        surface = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 normalView;
      varying vec3 surface;
      void main() {
        float limb = pow(max(normalize(normalView).z,0.),.65);
        vec3 p = surface * 83.;
        float grain = sin(p.x + sin(p.y)) * cos(p.y + p.z) * sin(p.z + p.x);
        vec3 color = mix(vec3(1.,.26,.012),vec3(1.,.97,.64),limb);
        gl_FragColor = vec4(color + grain * vec3(0.,.11,.16),1.);
        #include <colorspace_fragment>
      }`,
  }), 0, 0, 0)
  const aura = new T.Sprite(new T.SpriteMaterial({
    map: paint(512, 512, (c) => {
      const g = c.createRadialGradient(256,256,0,256,256,256)
      for (const [r,color] of [[0,'#fffacc'],[.27,'#fff2a1'],[.31,'#ffc34799'],[.43,'#ff912a40'],[.7,'#ff901717'],[1,'#ff901700']])
        g.addColorStop(r,color)
      c.fillStyle = g
      c.fillRect(0,0,512,512)
    }),
    transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending,
  }))
  aura.scale.setScalar(220)
  sun.add(aura)
  const sunlight = new T.DirectionalLight(0xffe6b6, 1)
  world.add(sunlight, sunlight.target)
  const beam = group(world)
  const hot = new T.MeshBasicMaterial({
    color: 0xffe683,
    transparent: true,
    opacity: 0.96,
    toneMapped: false,
  })
  const segments = Array.from({ length: 2 }, () => tube(beam, hot, 1.8, 1, 0, 0, 0))
  function join(i, start, end) {
    const s = segments[i]
    s.scale.y = start.distanceTo(end)
    s.position.copy(start).lerp(end, 0.5)
    s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.clone().sub(start).normalize())
  }
  const dot = group(sphere)
  mesh(dot, new T.SphereGeometry(1.6, 18, 12), new T.MeshBasicMaterial({ color: 0xffffde }), 0, 0, 0)
  for (const [r, m] of [
    [5, ink],
    [5.65, hot],
  ])
    mesh(dot, new T.TorusGeometry(r, 0.42, 8, 50), m, 0, 0, 0.4)
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: paint(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
        g.addColorStop(0, '#ffffcd')
        g.addColorStop(0.26, '#ffb13caa')
        g.addColorStop(1, '#ff8b0000')
        c.fillStyle = g
        c.fillRect(0, 0, 128, 128)
      }),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  glow.scale.set(27, 27, 1)
  dot.add(glow)
  return {
    parts,
    world,
    move(f, split, selected, rays, crown, cut, cased) {
      cabinet.visible = cased && !split
      bezel.visible = cased && !split
      parts.forEach(({ g, offset }, i) => {
        g.visible = crown ? i === 2 : selected < 0 || selected === i
        g.position.copy(offset).multiplyScalar(selected < 0 ? split : 0)
      })
      const { annual, mean, pitch, lever, dx } = setting(f)
      const { spot, mirror: hit, eye: stop } = f.route
      const dir = f.sourceRay
      const daylight = !!dir && f.route.reason !== 'night'
      sun.visible = daylight && rays && !split && selected < 0 && !crown
      sunlight.visible = daylight && !split && selected < 0 && !crown
      if (daylight) {
        sun.position.copy(pivot).addScaledVector(dir, -195)
        sunlight.position.copy(sun.position)
        sunlight.target.position.copy(pivot)
        sunlight.intensity = .85 * Math.max(0, -dir.z)
      }
      shadow.visible = daylight && dir.z < 0 && dir.y > 0
      if (shadow.visible) {
        const run = Math.min(70 / -dir.z, 187 / dir.y, (dir.x > 0 ? 29 : 165) / Math.abs(dir.x))
        shadow.position.set(68 + (dir.x * run) / 2, -65 + (dir.y * run) / 2, 232.7)
        shadow.scale.y = Math.hypot(dir.x, dir.y) * run
        shadow.rotation.z = Math.atan2(-dir.x, dir.y)
      }
      skin.visible = !cut && !split
      globe.visible = !split
      caps.visible = !!split
      cams.rotation.z = annual
      pivotArm.rotation.x = pitch - 77 * rad
      mirror.rotation.x = 77 * rad
      springX.scale.x = 104 - (X - 71 + dx)
      springY.scale.x = 84 + lever
      tilt.position.y = Y + lever
      slide.position.x = X - 55 + dx
      eye.position.x = dx
      needle.rotation.z = f.north ? 0 : -42 * rad
      bead.position.x = f.flat ? 42 : 47
      const angles = gears(f.turnDays),
        bearing = Math.atan2(Y, X)
      wheels.forEach((g, i) => (g.rotation.z = angles[i] + bearing))
      dialD.rotation.z = annual - (2 * Math.PI * nowruzOffset) / 365 - wheels[3].rotation.z - Math.PI / 2
      dialA.rotation.z = -wheels[0].rotation.z + Math.PI / 2 - f.uniform * rad
      earth.rotation.z = Math.PI / 2 + (54 - mean) * rad
      dot.visible = !!spot && !split
      beam.visible = dot.visible && rays && selected < 0 && !crown
      if (spot) {
        dot.position.copy(spot)
        dot.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), spot.clone().sub(centre).normalize())
        join(0, hit, stop)
        join(1, stop, spot)
      }
    },
  }
}
