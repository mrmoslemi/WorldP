import { realms } from './realms.js'
import * as T from './vendor/three.module.min.js'
import { clamp, mix, smooth } from './land.js'
import { Batch } from './mesh.js'
import { buildModel } from './valley.js'
import { figure } from './figures.js'
import { rad, wrap, normalAt, frameAt, geographic, stamp } from './geography.js'
import { planetArt, planetSurface, planetForest, makeClouds } from './planet-art.js'

function atlas() {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./atlas-worker.js', import.meta.url), { type: 'module' })
    w.onmessage = ({ data }) => {
      w.terminate()
      data.error ? reject(Error(data.error)) : resolve(data)
    }
    w.onerror = (e) => {
      w.terminate()
      reject(Error(e.message))
    }
  })
}
const scales = {
  citadel: 1.78,
  village: 1.68,
  temple: 3,
  tower: 2.41,
  bridge: 0.64,
  house: 3.3,
  boat: 4.7,
  grove: 1.34,
  pine: 2.38,
  oak: 2.28,
  rock: 2.65,
  camp: 2.06,
  ruins: 1.35,
  shirdal: 1.97,
  person: 5.48,
}
const radiusOf = {
  citadel: 7.6,
  village: 5.2,
  temple: 1.9,
  tower: 0.88,
  house: 1,
  grove: 4.86,
  camp: 2.75,
  ruins: 2.11,
}
const up = new T.Vector3(0, 1, 0)
const home = { lon: 20, lat: -11, zoom: 1, tilt: 0, shift: 0 }
function size(e) {
  return (scales[e.model] || 4.16) * e.scale * (e.atlasScale||1)
}
function create(e, material) {
  const b = new Batch(371)
  if (e.category === 'People' || e.category === 'Animals') figure(b, e)
  else buildModel(b, e, () => 0)
  if (!b.pos.length) return null
  const mesh = b.mesh(material)
  mesh.userData.id = e.id
  return mesh
}
export async function makePlanet(canvas, hooks) {
  const source = await atlas()
  const field = { ...source, values: source.base.slice(), cover: source.native.slice() }
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 860)
  const art = planetArt(renderer, scene),
    surface = planetSurface(field, art),
    trees = planetForest(surface, art)
  const models = new T.Group()
  const clouds = makeClouds(art.U)
  scene.add(surface.land, surface.sea, trees.forest, models, clouds.group)
  const ray = new T.Raycaster(),
    vec = new T.Vector3(),
    probe = new T.Vector3(),
    forward = new T.Vector3()
  const entries = new Map(),
    anchors = new Map(),
    hidden = new Set()
  let view = { ...home },
    world,
    dirty = true,
    cast = true,
    active = true,
    mode = 'orbit',
    flight,
    preview,
    ghost,
    draft
  let last = 0,
    lastPaint = '',
    radius = 3.5,
    painting,
    scale = 1,
    span,
    offset
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.max(1, 2240 / innerWidth)))
    renderer.setSize(innerWidth, innerHeight)
    dirty = true
  }
  resize()
  addEventListener('resize', resize)
  function cameraUpdate() {
    const blend = clamp((view.zoom - 1) / 1.13)
    const tilt = clamp(view.tilt * blend, view.lat - 90, view.lat + 90)
    forward.copy(normalAt(view.lon, view.lat - tilt))
    camera.position.copy(forward).multiplyScalar(330)
    camera.up.copy(normalAt(view.lon, view.lat - tilt + 90))
    camera.lookAt(0, 0, 0)
    const W = innerWidth,
      H = innerHeight
    const phone = W < 736 && H > 540 && W <= H
    const gap = phone ? 148 : W < 736 || H <= 540 ? 85 : 135
    const top = phone ? 150 : W < 736 || H <= 540 ? 63 : 84
    const availableWidth = phone ? W * 0.41 : Math.min(W * 0.432, (W - 156) * 0.45)
    const fit = Math.max(50, Math.min(availableWidth, (H - top - gap) * 0.452))
    scale = (fit * view.zoom) / 100
    offset = (gap - top) * 0.5 - 100 * scale * Math.sin(tilt * rad)
    if(W<736&&art.U.activeRealm.value>0)offset+=Math.min(H*.16,132)
    const leftShift = innerWidth > 735 ? view.shift * innerWidth : 0
    span = H / scale
    camera.top = span * 0.5 - offset / scale
    camera.bottom = -span * 0.5 - offset / scale
    camera.left = (-0.5 * W + leftShift) / scale
    camera.right = (0.5 * W + leftShift) / scale
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    art.U.disk.value.set(W / 2, H / 2, 100 * scale)
    art.U.offset.value = offset
    art.U.shift.value = leftShift
    // Taper miniatures as their bases pass over the horizon. Otherwise a
    // magnified tower on the far hemisphere appears to float above the rim.
    for (const mesh of models.children) {
      const { dimensions, category } = mesh.userData
      if (!dimensions) continue
      const facing = mesh.position.dot(forward) / mesh.position.length()
      const fade = smooth(-0.04, 0.21, facing)
      mesh.visible = fade > 0.02 && !hidden.has(category)
      mesh.scale.copy(dimensions).multiplyScalar(fade)
    }
  }
  function fly(to) {
    flight = { start: performance.now(), from: { ...view }, to: { ...view, ...to } }
    if (to.lon !== undefined) flight.to.lon = view.lon + wrap(to.lon - view.lon)
  }
  function zoom(factor) {
    flight = null
    view.zoom = clamp(view.zoom / factor, 0.69, 9)
    dirty = true
    if (view.tilt) cast = true
  }
  function project(p) {
    if (!p) return { visible: false }
    const ok = p.dot(forward) > 13
    vec.copy(p).project(camera)
    let x = ((vec.x + 1) * innerWidth) / 2,
      y = ((1 - vec.y) * innerHeight) / 2
    if (p.foot) {
      vec.copy(p.foot).project(camera)
      const baseY = ((1 - vec.y) * innerHeight) / 2 - p.radius * scale * 0.72
      if (baseY < y) {
        y = baseY
        x = ((vec.x + 1) * innerWidth) / 2
      }
    }
    return { x, y, visible: ok, depth: p.dot(forward) / p.length() }
  }
  function tick(now) {
    requestAnimationFrame(tick)
    if (!active || document.hidden) return
    if (flight) {
      const u = clamp(
        (now - flight.start) / (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 680),
      )
      for (const key in view) view[key] = mix(flight.from[key], flight.to[key], u * u * (3 - 2 * u))
      dirty = cast = true
      if (u === 1) flight = null
    }
    if (!dirty && (now - last < 80 || matchMedia('(prefers-reduced-motion: reduce)').matches)) return
    if (dirty) cameraUpdate()
    art.U.time.value = now / 1000
    if (cast) {
      const show = ghost?.visible
      if (show) ghost.visible = false
      clouds.group.visible = false
      art.shadows(camera)
      if (show) ghost.visible = true
      cast = false
    }
    clouds.update(camera, now / 1000, view.zoom, !hidden.has('Clouds'))
    if(dirty){
      art.U.political.value=hidden.has('Realms')?0:1
      hooks.project(anchors,project,{yaw:0,...view})
    }
    renderer.render(scene, camera)
    last = now
    dirty = false
  }
  function plotted(e, mesh, temporary = false) {
    const { x, z, model } = e,
      n = normalAt(x, z)
    const stretch =
      model === 'citadel'
        ? 1.39
        : model === 'village'
          ? 1.72
          : model === 'tower'
            ? 1.4
            : model === 'boat'
              ? 1.5
              : 1
    const s = size(e) * world.magnification
    let y = surface.height(x, z)
    if (model === 'shirdal') y += 4.4
    if (mesh) {
      mesh.position.copy(n).multiplyScalar(100 + y)
      mesh.quaternion.copy(frameAt(x, z)).multiply(new T.Quaternion().setFromAxisAngle(up, e.angle))
      mesh.scale.set(s, s * stretch, s)
      mesh.userData.dimensions = mesh.scale.clone()
      mesh.userData.category = e.category
      mesh.visible = temporary || !hidden.has(e.category)
    }
    if (temporary) return
    const top = (mesh?.geometry.boundingBox?.max.y || 0) * s
    const base = n.clone().multiplyScalar(100 + y)
    const anchor = n.multiplyScalar(100 + y + top * stretch)
    anchor.foot = base
    anchor.radius = (radiusOf[e.model] || 0.42) * s
    anchors.set(e.id, anchor)
  }
  function road(points, width, color) {
    const path = []
    for (let i = 0; i < points.length - 1; i++) {
      const a = normalAt(...points[i]),
        b = normalAt(...points[i + 1])
      const axis = new T.Vector3().crossVectors(a, b)
      if (axis.length() < 0.000001) continue
      axis.normalize()
      const arc = a.angleTo(b),
        steps = Math.ceil(arc * 270)
      for (let j = 0; j <= steps; j++) {
        if (j === 0 && path.length) continue
        const v = a.clone().applyAxisAngle(axis, (arc * j) / steps)
        const p = geographic(v)
        path.push(v.multiplyScalar(100.18 + surface.height(p.x, p.z)))
      }
    }
    if (path.length < 2) return
    const mesh = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(path), Math.min(8000, path.length), width, 5),
      new T.MeshBasicMaterial({ color }),
    )
    return mesh
  }
  function remove(mesh) {
    if (!mesh) return
    mesh.removeFromParent()
    mesh.geometry.dispose()
    if (mesh.material !== art.models) mesh.material.dispose()
  }
  function sync(data) {
    world = data
    const key = JSON.stringify(data.marks)
    const changed = key !== lastPaint
    if (changed) {
      field.zones.set(field.origin)
      field.values.set(field.base)
      field.cover.set(field.native)
      for (const mark of data.marks) stamp(field, mark)
      surface.update()
      lastPaint = key
    }
    const ids = new Set(),
      obstacles = []
    for (const e of data.items) {
      ids.add(e.id)
      const signature = JSON.stringify([
        e.model,
        e.color,
        e.source,
        e.lineage,
        e.style,
        e.points,
        e.points ? e.scale : 0,
      ])
      let entry = entries.get(e.id)
      if (!entry || entry.key !== signature || (changed && e.points)) {
        remove(entry?.mesh)
        const mesh = e.points ? road(e.points, 0.226 * e.scale, e.color) : create(e, art.models)
        if (mesh) {
          mesh.userData.id = e.id
          models.add(mesh)
        }
        entry = { mesh, key: signature }
        entries.set(e.id, entry)
      }
      if (e.points) {
        if (entry.mesh) entry.mesh.visible = !hidden.has(e.category)
        plotted(e, null)
      } else {
        plotted(e, entry.mesh)
        if (entry.mesh?.visible)
          obstacles.push({
            x: e.x,
            z: e.z,
            clearance: size(e) * data.magnification * (radiusOf[e.model] || 0.87),
          })
      }
    }
    for (const [id, entry] of entries)
      if (!ids.has(id)) {
        remove(entry.mesh)
        anchors.delete(id)
        entries.delete(id)
      }
    trees.forest.visible = !hidden.has('Wild forest')
    if (trees.forest.visible) trees.update(obstacles)
    dirty = cast = true
  }
  function realmAt(x,z){
    return realms[field.zones[surface.cell(x,z)]]
  }
  function point(e, select = false) {
    ray.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }, camera)
    if (select) {
      const hit = ray
        .intersectObjects(
          models.children.filter((m) => m.visible),
          false,
        )
        .find((h) => h.point.dot(forward) > 0)
      return hit?.object.userData.id
    }
    const p = ray.ray.intersectSphere(new T.Sphere(new T.Vector3(), 100), probe)
    if (!p) return
    // Refine against displaced terrain rather than the ocean at the base.
    for (let n = 0; n < 3; n++) {
      const a = geographic(p)
      const hit = ray.ray.intersectSphere(new T.Sphere(new T.Vector3(), 100 + surface.height(a.x, a.z)), p)
      if (!hit) break
    }
    const a = geographic(p)
    return { x: +a.x.toFixed(5), z: +a.z.toFixed(5) }
  }
  function previewPlacement(e) {
    remove(ghost)
    ghost = null
    draft = e
    if (!e || e.points) return
    ghost = create(
      e,
      new T.MeshBasicMaterial({ color: 0xffdd8f, transparent: true, opacity: 0.61, depthWrite: false }),
    )
    if (ghost) {
      ghost.visible = false
      scene.add(ghost)
    }
  }
  let pointer, ghostAt, prevPinch
  const fingers = new Map()
  function hide() {
    if (ghost) ghost.visible = false
    art.U.brush.value.w = 0
    dirty = true
  }
  function hover(ev) {
    if (!['paint', 'place', 'path'].includes(mode)) return
    const p = point(ev)
    ghostAt = p
    if (!p) return hide()
    const n = normalAt(p.x, p.z)
    art.U.brush.value.set(n.x, n.y, n.z, 2 * Math.sin((mode === 'paint' ? radius : 1.16) * rad * 0.5))
    if (ghost) plotted({ ...draft, ...p }, ghost, true)
    if (painting) {
      const last = painting.at(-1)
      if (!last || n.angleTo(normalAt(last.x, last.z)) > radius * rad * 0.25) {
        const mark = {
          ...p,
          ...hooks.brush(),
          r: radius,
          level: painting[0]?.level ?? field.values[surface.cell(p.x, p.z)],
        }
        painting.push(mark)
        stamp(field, mark, surface.preview)
        surface.upload()
      }
    }
    dirty = true
  }
  canvas.onpointerleave = hide
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    flight = null
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
    if (fingers.size > 1) {
      pointer = null
      prevPinch = null
      return
    }
    pointer = {
      x: e.clientX,
      y: e.clientY,
      button: e.button,
      hand: e.shiftKey || e.button !== 0 || mode === 'pan',
    }
    if (mode === 'paint' && !pointer.hand) {
      painting = []
      hover(e)
    }
  }
  function turn(dx, dy) {
    flight = null
    view.lon = wrap(view.lon - dx / (scale * 100 * rad * Math.max(0.47, Math.cos(view.lat * rad))))
    view.lat = clamp(view.lat + dy / (scale * 100 * rad), -90, 90)
    dirty = cast = true
  }
  canvas.onpointermove = (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, e)
    if (fingers.size > 1) {
      const [a, b] = [...fingers.values()],
        len = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      if (prevPinch) zoom(prevPinch / (len || 1))
      prevPinch = len
      return
    }
    if (!pointer || painting) return hover(e)
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (!pointer.moving && Math.hypot(dx, dy) < 3) return
    pointer.moving = true
    turn(dx, dy)
    hide()
    pointer.x = e.clientX
    pointer.y = e.clientY
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId)
    if (painting) {
      if (painting.length) hooks.painted(painting)
      painting = null
    } else if (pointer && !pointer.moving && pointer.button === 0 && e.type !== 'pointercancel') {
      if (mode === 'place' || mode === 'path') hooks.drop(point(e))
      else {
        const id=point(e,true)
        const p=!id&&point(e)
        const realm=p&&!hidden.has('Realms')&&field.values[surface.cell(p.x,p.z)]>0?realmAt(p.x,p.z):null
        if(realm&&mode==='orbit')hooks.realm(realm)
        else hooks.select(id)
      }
    }
    if (pointer?.moving) cast = true
    pointer = null
    dirty = true
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      const before = point(e)
      zoom(Math.exp(clamp(e.deltaY * 0.0019, -0.35, 0.35)))
      if (before && view.zoom > 1.01) {
        cameraUpdate()
        const after = point(e)
        if (after) {
          view.lon = wrap(view.lon + wrap(before.x - after.x))
          view.lat = clamp(view.lat + before.z - after.z, -90, 90)
          cast = true
        }
      }
    },
    { passive: false },
  )
  const locate = (e) => {
    const focusZoom = clamp(3.5 / Math.sqrt(Math.max(1, (size(e) * world.magnification) / 2)), 2.32, 4)
    fly({
      lon: e.x,
      lat: e.z,
      zoom: focusZoom,
      tilt: e.model === 'marker' || e.points ? 0 : e.z < -47 ? -42 : 47,
      shift: 0.14,
    })
  }
  function tool(name, r) {
    mode = name
    radius = r ?? radius
    if (mode !== 'place') previewPlacement()
    canvas.dataset.mode = name
    hide()
  }
  function path(points) {
    remove(preview)
    preview = null
    if (points?.length > 1) {
      preview = road(points, 0.41, '#ffc460')
      if (preview) scene.add(preview)
    }
    dirty = true
  }
  cameraUpdate()
  requestAnimationFrame(tick)
  return {
    sync,
    hidden,
    magnify: (n) => {
      world.magnification = n
      for (const e of world.items) if (!e.points) plotted(e, entries.get(e.id)?.mesh)
      cast = dirty = true
    },
    tool,
    path,
    previewPlacement,
    zoom,
    locate,
    pan: turn,
    rotateGhost: () => {
      if (ghostAt && ghost) {
        plotted({ ...draft, ...ghostAt }, ghost, true)
        dirty = true
      }
    },
    time: (t) => {
      art.setTime(t)
      cast = dirty = true
    },
    north: () => fly({ lat: 0, tilt: 0, shift: 0 }),
    home: () => fly(home),
    top: () => fly({ tilt: 0, shift: 0 }),
    invalidate: () => (dirty = true),
    position: (e) => {
      plotted(e, entries.get(e.id)?.mesh)
      dirty = cast = true
    },
    setActive: (enabled) => {
      active = enabled
      dirty = cast = true
    },
    realmAt,
    highlight(r){
      art.U.activeRealm.value=r?r.index+1:0
      dirty=true
    },
    visit(r){
      const [lon,lat]=r.look
      fly({lon,lat,tilt:0,zoom:innerWidth<736?1.37:1.75,shift:.125})
    },
    fromSave: source.fromSave,
  }
}
