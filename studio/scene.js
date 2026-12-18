import * as T from './vendor/three.module.min.js'
import { landscape, clamp, mix } from './land.js'
import { lighting } from './light.js'
import { Batch } from './mesh.js'
import { setDressing, buildModel } from './valley.js'
import { flock } from './flock.js'
import { figure } from './figures.js'

export function makeScene(canvas, hooks) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.04, 720)
  const light = lighting(renderer, scene),
    ground = landscape(light.land)
  const dressing = setDressing(light, ground.height),
    models = new T.Group()
  const birds = flock(light.model, ground.height)
  scene.add(ground.mesh, dressing.forest, models, birds.mesh)
  const ray = new T.Raycaster(),
    focus = new T.Vector3(),
    vec = new T.Vector3()
  const hidden = new Set(),
    entries = new Map(),
    anchors = new Map()
  let active = true
  let world,
    dirty = true,
    cast = true,
    frame = 0,
    last = 0,
    flight,
    mode = 'orbit',
    radius = 3,
    painting,
    stillTime = 0
  const home = () => ({
    x: 0,
    y: 6,
    z: 0,
    pitch: 0.375,
    yaw: 0,
    distance: 66.48 * Math.max(1, Math.min(1.43, (1.15 * innerHeight) / innerWidth)),
  })
  let view = home()
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75, Math.max(1, 2000 / innerWidth)))
    renderer.setSize(innerWidth, innerHeight)
    dirty = true
  }
  resize()
  addEventListener('resize', resize)
  function updateCamera() {
    const { x, y, z, pitch, yaw, distance } = view
    focus.set(x, y, z)
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw).add(focus)
    const floor = ground.height(camera.position.x, camera.position.z)
    camera.position.y = Math.max(0.31, floor + 0.43, camera.position.y)
    // Clear ridgelines between the camera and its pivot at map scale.
    // Close views remain low enough to inspect a face or walk the shoreline.
    if (distance > 12) {
      let required = camera.position.y
      for (let i = 12; i <= 60; i++) {
        const t = i / 60
        const rise = ground.height(mix(x, camera.position.x, t), mix(z, camera.position.z, t)) - y
        const buffer = 2.45 * t + 0.036 * distance * t
        required = Math.max(required, y + (rise + buffer) / t)
      }
      camera.position.y = mix(
        camera.position.y,
        Math.min(required, camera.position.y + distance * 0.44),
        clamp((distance - 12) / 14),
      )
    }
    camera.lookAt(focus)
    camera.updateMatrixWorld()
  }
  function fly(next) {
    const from = { ...view },
      to = { ...view, ...next }
    if (Math.abs(to.yaw - from.yaw) > Math.PI)
      from.yaw = to.yaw + Math.atan2(Math.sin(from.yaw - to.yaw), Math.cos(from.yaw - to.yaw))
    flight = {
      from,
      to,
      start: performance.now(),
      length: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 690,
    }
  }
  function tick(now) {
    requestAnimationFrame(tick)
    if (!active) return
    if (flight) {
      const t = clamp((now - flight.start) / flight.length)
      for (const k in view) view[k] = mix(flight.from[k], flight.to[k], t * t * (3 - 2 * t))
      if (t === 1) {
        flight = null
        cast = true
      }
      dirty = true
    }
    if (
      !dirty &&
      (now - last < 48 || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches)
    )
      return
    if (dirty) updateCamera()
    light.U.time.value = now / 1000
    birds.animate(now / 1000)
    if (cast) {
      const show = ghost?.visible,
        flyers = birds.mesh.visible
      birds.mesh.visible = false
      if (show) ghost.visible = false
      light.shadows(focus)
      cast = false
      if (show) ghost.visible = true
      birds.mesh.visible = flyers
    }
    if (dirty) {
      if (frame % 2 === 0 || !(pointer?.moving || flight) || now - stillTime > 200) {
        light.reflect(camera, focus)
        stillTime = now
      }
      hooks.project(anchors, project, view)
    }
    renderer.render(scene, camera)
    frame++
    dirty = false
    last = now
  }
  function project(p) {
    vec.copy(p).project(camera)
    return {
      x: ((vec.x + 1) * innerWidth) / 2,
      y: ((1 - vec.y) * innerHeight) / 2,
      visible: vec.z > 0 && vec.z < 1,
    }
  }
  function terrainAt(e) {
    if (e.model === 'boat') return 0
    if (e.model === 'bridge') {
      const c = Math.cos(e.angle) * 9 * e.scale,
        s = Math.sin(e.angle) * 9 * e.scale
      return Math.max(
        0,
        Math.max(ground.height(e.x - c, e.z + s), ground.height(e.x + c, e.z - s)) - 3.55 * e.scale,
      )
    }
    const y = Math.max(ground.height(e.x, e.z), 0)
    return y + (e.model === 'shirdal' ? 5 * e.scale : 0)
  }
  function place(e, mesh) {
    const y = terrainAt(e)
    if (mesh) {
      mesh.position.set(e.x, y, e.z)
      mesh.scale.setScalar(e.scale)
      mesh.rotation.y = e.angle
      mesh.visible = !hidden.has(e.category)
    }
    const top = mesh?.geometry.boundingBox.max.y || 0.02
    anchors.set(e.id, new T.Vector3(e.x, y + top * e.scale, e.z))
    cast = dirty = true
  }
  function build(e, preview = false) {
    const b = new Batch(371)
    const base = terrainAt(e),
      a = e.angle,
      s = e.scale
    function dy(x, z) {
      const h = ground.height(
        e.x + s * (Math.cos(a) * x + Math.sin(a) * z),
        e.z + s * (-Math.sin(a) * x + Math.cos(a) * z),
      )
      return preview ? 0 : (h - base) / s
    }
    if (e.category === 'People' || e.category === 'Animals') figure(b, e)
    else buildModel(b, e, dy)
    if (!b.pos.length) return
    const mesh = b.mesh(light.model)
    mesh.userData.id = e.id
    if (!preview) models.add(mesh)
    return mesh
  }
  let lastMarks, lastDressing
  function sync(data) {
    world = data
    const marks = JSON.stringify(data.marks)
    const reshape = ground.region(data.biome) || lastMarks !== marks
    if (reshape && (lastMarks || data.marks.length)) ground.refresh(data.marks)
    lastMarks = marks
    const map = new Map(data.items.map((e) => [e.id, e]))
    for (const [id, entry] of entries) {
      if (
        !map.has(id) ||
        signature(map.get(id)) !== entry.key ||
        (reshape && ['grove', 'ruins', 'village', 'camp'].includes(map.get(id).model))
      ) {
        if (entry.mesh) {
          models.remove(entry.mesh)
          entry.mesh.geometry.dispose()
        }
        entries.delete(id)
        anchors.delete(id)
      }
    }
    for (const e of data.items) {
      if (!entries.has(e.id)) entries.set(e.id, { key: signature(e), mesh: build(e) })
      place(e, entries.get(e.id).mesh)
    }
    const visible = data.items.filter((e) => !hidden.has(e.category))
    const hash = JSON.stringify(
      visible.map((e) => [e.model, e.x, e.z, e.scale, e.angle, e.points, e.points ? e.color : '']),
    )
    if (hash !== lastDressing || reshape) {
      dressing.draw({ items: visible, biome: data.biome }, reshape)
      lastDressing = hash
    }
    birds.mesh.visible = data.biome !== 'flat' && !hidden.has('Animals')
    dressing.forest.visible = !hidden.has('Wild forest')
    cast = dirty = true
  }
  function signature(e) {
    const cluster = ['grove', 'village', 'camp', 'ruins'].includes(e.model)
    return JSON.stringify([
      e.model,
      e.source,
      e.color,
      e.style,
      e.lineage,
      cluster ? [e.x, e.z, e.angle, e.scale] : null,
    ])
  }
  function locate(e) {
    const p = anchors.get(e.id)
    if (!p) return
    const h = p.y - terrainAt(e)
    const distance = Math.max(
      5,
      {
        bridge: 31,
        boat: 7,
        shirdal: 13,
        citadel: 32,
        village: 19,
        grove: 18,
        marker: 36,
        road: 33,
        trail: 30,
        route: 36,
      }[e.model] * e.scale || h * 2.85,
    )
    const side = innerWidth > 750 ? Math.min(0.184, (innerWidth / innerHeight) * 0.105) * distance : 0
    fly({
      x: p.x + side * Math.cos(e.angle),
      z: p.z - side * Math.sin(e.angle),
      y: p.y - h * 0.52,
      distance,
      pitch: e.category === 'People' ? 0.16 : 0.37,
      yaw: e.angle - 0.16,
    })
  }
  function worldPoint(ev, select = false) {
    ray.setFromCamera({ x: (ev.clientX / innerWidth) * 2 - 1, y: 1 - (ev.clientY / innerHeight) * 2 }, camera)
    const { origin, direction } = ray.ray
    const hit =
      select &&
      ray.intersectObjects(
        models.children.filter((m) => m.visible),
        false,
      )[0]
    // March against the same interpolated height field used by the brush.
    let t = 0.03,
      prev = t
    for (let i = 0; i < 2000 && t < 330; i++) {
      if (hit && hit.distance <= t) return hit.object.userData.id
      const p = vec.copy(origin).addScaledVector(direction, t)
      const above = p.y - Math.max(0, ground.height(p.x, p.z))
      if (above <= 0) {
        for (let k = 0; k < 8; k++) {
          const mid = (t + prev) * 0.5
          p.copy(origin).addScaledVector(direction, mid)
          if (p.y > Math.max(0, ground.height(p.x, p.z))) prev = mid
          else t = mid
        }
        if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 78) return
        if (select) {
          let near,
            best = 0.55
          for (const e of world.items)
            if (e.points && !hidden.has('Paths')) {
              for (let k = 1; k < e.points.length; k++) {
                const [x, z] = e.points[k - 1],
                  dx = e.points[k][0] - x,
                  dz = e.points[k][1] - z
                const a = clamp(((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1))
                const d = Math.hypot(p.x - x - a * dx, p.z - z - a * dz)
                if (d < best) {
                  best = d
                  near = e.id
                }
              }
            }
          return near
        }
        return { x: +p.x.toFixed(3), z: +p.z.toFixed(3) }
      }
      prev = t
      t += clamp(above * 0.42, 0.05, 1.5)
    }
  }
  function pan(dx, dz) {
    const c = Math.cos(view.yaw),
      s = Math.sin(view.yaw),
      unit = (view.distance * 0.84) / innerHeight
    dx *= unit
    dz *= unit / Math.max(0.26, Math.sin(view.pitch))
    view.x = clamp(view.x - dx * c - dz * s, -74, 74)
    view.z = clamp(view.z + dx * s - dz * c, -74, 74)
    view.y = mix(view.y, Math.max(0.1, ground.height(view.x, view.z)) + 0.7, 0.15)
    dirty = true
  }
  function zoom(factor) {
    flight = null
    view.distance = clamp(view.distance * factor, 1.32, 165)
    dirty = true
  }
  const fingers = new Map()
  let pointer, prevPinch
  function markAt(p) {
    if (!p) return
    const last = painting.at(-1)
    if (last && Math.hypot(last.x - p.x, last.z - p.z) < radius * 0.26) return
    const m = { ...p, r: radius, level: painting[0]?.level ?? ground.height(p.x, p.z), ...hooks.brush() }
    painting.push(m)
    ground.apply(m)
    dirty = true
  }
  let ghost, draft, ghostAt
  const previewMaterial = new T.MeshBasicMaterial({
    color: 0xffdc92,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    side: T.FrontSide,
  })
  function previewPlacement(e) {
    if (ghost) {
      scene.remove(ghost)
      ghost.geometry.dispose()
      ghost = null
    }
    draft = e
    if (!draft) return
    ghost = build(draft, true)
    if (!ghost) return
    ghost.material = previewMaterial
    ghost.visible = false
    scene.add(ghost)
  }
  function positionGhost(p) {
    ghostAt = p
    if (!ghost) return
    ghost.visible = !!p
    if (!p) return
    ghost.position.set(p.x, terrainAt({ ...draft, ...p }), p.z)
    ghost.rotation.y = draft.angle
    ghost.scale.setScalar(draft.scale)
    dirty = true
  }
  function hover(ev) {
    if (!['paint', 'place', 'path'].includes(mode)) return
    const p = worldPoint(ev)
    positionGhost(p)
    if (p) {
      light.U.brush.value.set(p.x, p.z, mode === 'paint' ? radius : mode === 'path' ? 0.56 : 1, 0)
      if (painting) markAt(p)
    } else light.U.brush.value.z = 0
    dirty = true
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
    flight = null
    pointer = {
      x: e.clientX,
      y: e.clientY,
      button: e.button,
      hand: e.shiftKey || e.button !== 0 || mode === 'pan',
    }
    if (fingers.size > 1) {
      pointer = null
      prevPinch = null
      return
    }
    if (mode === 'paint' && !pointer.hand) {
      painting = []
      hover(e)
    }
  }
  canvas.onpointermove = (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, e)
    if (fingers.size > 1) {
      const [a, b] = [...fingers.values()],
        span = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      if (prevPinch) {
        zoom(prevPinch.span / (span || 1))
        pan((a.clientX + b.clientX - prevPinch.x) / 2, (a.clientY + b.clientY - prevPinch.y) / 2)
      }
      prevPinch = { span, x: a.clientX + b.clientX, y: a.clientY + b.clientY }
      return
    }
    if (!pointer || painting) return hover(e)
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (!pointer.moving && Math.hypot(dx, dy) < 3) return
    pointer.moving = true
    if (pointer.hand) pan(dx, dy)
    else {
      view.yaw -= dx * 0.006
      view.pitch = clamp(view.pitch + dy * 0.004, 0.045, 1.56)
    }
    pointer.x = e.clientX
    pointer.y = e.clientY
    dirty = true
  }
  canvas.onpointerleave = () => {
    positionGhost(null)
    light.U.brush.value.z = 0
    dirty = true
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId)
    if (painting) {
      if (painting.length) hooks.painted(painting)
      painting = null
    } else if (pointer && !pointer.moving && pointer.button === 0 && e.type !== 'pointercancel') {
      if (mode === 'place' || mode === 'path' || mode === 'paint') hooks.drop(worldPoint(e))
      else hooks.select(worldPoint(e, true))
    }
    if (pointer?.moving) cast = true
    pointer = null
    dirty = true
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(Math.exp(clamp(e.deltaY * 0.0019, -0.35, 0.35)))
    },
    { passive: false },
  )
  function tool(name, r) {
    mode = name
    radius = r ?? radius
    if (name !== 'place') previewPlacement()
    canvas.dataset.mode = name
    light.U.brush.value.z = 0
    dirty = true
  }
  let preview
  function path(points) {
    if (preview) {
      scene.remove(preview)
      preview.geometry.dispose()
      preview.material.dispose()
      preview = null
    }
    if (points?.length > 1) {
      const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
      const sample = path.getPoints(Math.min(5000, Math.ceil(path.getLength() * 6) + 2))
      for (const p of sample) p.y = Math.max(0, ground.height(p.x, p.z)) + 0.18
      preview = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(sample), sample.length, 0.106, 6),
        new T.MeshBasicMaterial({ color: 0xffbf4b }),
      )
      scene.add(preview)
    }
    dirty = true
  }
  requestAnimationFrame(tick)
  return {
    sync,
    setActive: (enabled) => {
      active = enabled
      dirty = cast = true
    },
    locate,
    zoom,
    tool,
    path,
    hidden,
    pan,
    previewPlacement,
    rotateGhost: () => positionGhost(ghostAt),
    home: () => fly(home()),
    north: () => fly({ yaw: 0 }),
    top: () => fly({ pitch: 1.55 }),
    time: (t) => {
      light.setTime(t)
      cast = dirty = true
    },
    invalidate: () => (dirty = true),
    position: (e) => place(e, entries.get(e.id)?.mesh),
    center: () => ({ x: view.x, z: view.z }),
    height: ground.height,
  }
}
