import { ports, sailingRoutes } from './sailing.js'
import { treeType } from './paleo.js'
import * as T from './vendor/three.module.min.js'
import { clamp, random, smooth, TAU } from './land.js'
import { normalAt, frameAt, rad, wrap } from './geography.js'
import { planetArt, planetSurface, planetForest, makeClouds } from './planet-art.js'
import { geographicNames, globeNames } from './lettering.js'
import { relief } from './relief.js'
import { roadInk, roadBridges, clearApproaches, bridgeView } from './road-art.js'
import { wildlife } from './wildlife.js'
import { displayField } from './display-field.js'
import {
  detailAt,
  dragGlobe,
  orbitFrame,
  zoomGlobe,
  interpolateView,
  scrollStep,
  globeLimits,
} from './globe-view.js'
import { terrainLevels, routeSurvey, forestView, mountainView } from './globe-terrain.js'
import { kingdoms, globeSites } from './atlas-data.js'
import { provincialModel } from './provinces.js'
import { palace, king, standard } from './palaces.js'
import { Batch, boat, gold, temple } from './mesh.js'
import { buildModel, tree } from './valley.js'
function makeCourt(r, material) {
  const group = new T.Group()
  const building = palace(r, material),
    monarch = king(r, material)
  group.add(building, monarch)
  monarch.scale.setScalar(3.05)
  monarch.position.set(-6.02, 0.16, 3.8)

  const b = new Batch()

  b.tube(-6, -0.37, 3.8, 1.76, 1, gold, 1, 16)
  b.tube(1.05, 7.15, -0.5, 0.103, 13.2, gold, 1, 7)
  b.oval(1.05, 13.87, -0.5, 0.22, 0.22, 0.22, gold)
  const flag = standard(r)
  flag.position.set(1.05, 11.95, -0.5)
  group.add(b.mesh(material), flag)
  group.userData = { r, flag, building }
  return group
}
function wood(map, surface, material) {
  const grove = new T.Group(),
    rand = random(7229)
  const mat = new T.Matrix4(),
    col = new T.Color()
  const trees = {}
  for (const kind of ['palm', 'pine', 'oak']) {
    const b = new Batch()
    tree(b, kind, 0xffffff)
    const meshes = new T.InstancedMesh(b.mesh(material).geometry, material, 5200)
    meshes.count = 0
    trees[kind] = meshes
    grove.add(meshes)
  }
  for (let i = 0; i < 38800; i++) {
    const x = rand() * 164 - 82,
      z = rand() * 164 - 82,
      k = map.at(x, z),
      y = map.values[k]
    if (
      y < 0.71 ||
      y > 6.6 ||
      surface.fertility[k] < rand() ||
      map.sites.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + 1.5)
    )
      continue
    const c = map.cover[k],
      kind = treeType(c, rand()),
      meshes = trees[kind]
    if (meshes.count >= 5200) continue
    const size =
      c === 4 ? 0.82 + rand() * 1.55 : c === 6 || c === 10 ? 0.76 + rand() * 1.18 : 0.47 + rand() * 0.79
    mat
      .makeRotationY(rand() * TAU)
      .scale(new T.Vector3(size, size, size))
      .setPosition(x, y - 0.15, z)
    const hue = rand()
    const tint =
      kind === 'palm'
        ? 0x398838
        : kind === 'pine'
          ? hue < 0.48
            ? 0x325331
            : 0x26493b
          : c === 4
            ? hue < 0.65
              ? 0x175632
              : 0x69932c
            : hue < 0.33
              ? 0xb87b2c
              : 0x7d832b
    col.setHex(tint, T.LinearSRGBColorSpace)
    meshes.setMatrixAt(meshes.count, mat)
    meshes.setColorAt(meshes.count++, col)
  }
  return grove
}
function terrainDetails(map, realm, material) {
  const b = new Batch(846 + realm.index)
  const rand = b.rand
  for (const [lon, lat] of Object.values(ports[realm.slug] || {})) {
    const { x, z } = map.project(lon, lat)
    if (Math.max(Math.abs(x), Math.abs(z)) > 86) continue
    const k = map.at(x, z)
    if (map.distance[k] > 12) continue
    const reach = Math.ceil((1.7 * map.w) / map.span)
    if (
      [0, 1, -1, map.w, -map.w, 1 + map.w, 1 - map.w, -1 + map.w, -1 - map.w].some(
        (d) => map.reliefHeight[k + reach * d] > -0.35,
      )
    )
      continue
    b.at(x, 0.06, z, rand() * 0.84 - 0.42, 1.12, () => {
      boat(b, 0xffe6a1)
      for (const s of [-1, 1]) b.line([-1, 0.01, s * 0.24], [-1.85, 0.01, s * 0.56], 0.041, 0xc0ebe1, 0.26, 4)
    })
  }
  // Scatter small clusters along exposed slopes. Leave the drainage and
  // road network unobstructed, with warmer rock in the desert ranges.
  for (let i = 0, placed = 0; i < 4600 && placed < 190; i++) {
    const x = rand() * 154 - 77,
      z = rand() * 154 - 77,
      k = map.at(x, z)
    const y = map.values[k]
    if (
      y < 3.36 ||
      y > 7.6 ||
      map.road[k] ||
      map.river[k] > 0.05 ||
      map.sites.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + 1.6)
    )
      continue
    const tone = map.cover[k] === 2 ? 0xb1693d : y > 6.05 ? 0xb9b4a4 : 0x74695c
    const angle = rand() * TAU
    for (let j = 0; j < 3; j++) {
      const u = x + j * 0.39 * Math.cos(angle),
        v = z + j * 0.39 * Math.sin(angle)
      const idx = map.at(u, v),
        h = map.values[idx],
        r = (0.31 + rand() * 0.41) * (1 - j * 0.25)
      if (h > 2.65 && !map.road[idx] && map.river[idx] < 0.08)
        b.rock(u, h - 0.12, v, r, 0.41 + rand() * 0.49, r * 0.77, tone, [0.18, angle, 0.24])
    }
    placed++
  }
  return b.pos.length ? b.mesh(material) : null
}

function landmark(site, r, material) {
  const b = new Batch(site.id.charCodeAt(1) * 23 + site.name.length)
  const kind = site.kind === 'city' ? 'village' : site.kind
  if (site.style) provincialModel(b, site.style)
  else
    buildModel(
      b,
      { model: kind, color: kind === 'grove' ? '#417738' : kind === 'village' ? '#b84c29' : r.cloth },
      () => 0,
    )
  if (kind === 'village' && !site.style) {
    b.at(0, 0.29, -0.9, 0.05, 0.97, () => temple(b, parseInt(r.cloth.slice(1), 16)))
    for (let i = 0; i < 3; i++) b.tube(0, -0.55 - i * 0.46, 0, 5.2 + 0.22 * i, 1.03, 0xad8757, 1, 20)
  }
  const mesh = b.mesh(material)
  mesh.scale.setScalar(
    site.style ? 1 : { village: 1.04, temple: 1.65, tower: 1.84, ruins: 1.26, grove: 1.18 }[kind],
  )
  mesh.rotation.y = 0.27
  mesh.position.set(site.x, site.y, site.z)
  return mesh
}
const symbolSphere = new T.Sphere()
function inside(frustum, point, radius) {
  symbolSphere.center.copy(point)
  symbolSphere.radius = radius
  return frustum.intersectsSphere(symbolSphere)
}
function globeDetails(globe, field, surface, art, harbors) {
  // Share each court's building templates. Preparing them now keeps mesh
  // generation off the frames where cities and landmarks first appear.
  const templates = new Map()
  const markers = globeSites.map(({ realm, site }) => {
    const { x, z } = site
    const p = normalAt(x, z)
    const pivot = new T.Group()
    pivot.position.copy(p).multiplyScalar(100 + surface.height(x, z))
    pivot.quaternion.copy(frameAt(x, z))
    pivot.userData = { site, normal: p, height: pivot.position.length() }
    const key = site.style || [site.kind, realm.id].join('/')
    if (!templates.has(key)) {
      const model = landmark({ ...site, x: 0, y: 0, z: 0 }, realm, art.models)
      const box = model.geometry.boundingBox
      const width = Math.max(box.max.x - box.min.x, box.max.z - box.min.z, box.max.y - box.min.y)
      model.scale.setScalar((site.kind === 'city' ? 6.6 : 4.7) / width)
      model.rotation.x = -0.44
      templates.set(key, model)
    }
    const model = templates.get(key).clone()
    model.rotation.y += Math.sin(x + z) * 0.34
    pivot.add(model)
    pivot.visible = false
    globe.add(pivot)
    return pivot
  })
  const ships = new T.Group(),
    batch = new Batch(326)
  boat(batch)
  const boatModel = batch.mesh(art.models)
  for (const [lon, lat] of harbors) {
    if (field.values[surface.cell(lon, lat)] >= -0.2) continue
    const ship = boatModel.clone()
    ship.position.copy(normalAt(lon, lat)).multiplyScalar(100.06)
    ship.quaternion
      .copy(frameAt(lon, lat))
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(-0.31, 0.27, 0)))
    ships.add(ship)
  }
  globe.add(ships)
  const cover = planetForest(surface, art, { seed: 874, size: 0.37, samples: 118000 })
  cover.update([
    ...kingdoms.map((r) => ({ x: r.center[0], z: r.center[1], clearance: 6 })),
    ...globeSites.map(({ site }) => ({ ...site, clearance: 3.2 })),
  ])
  const showTrees = forestView(cover.forest)
  globe.add(cover.forest)
  function update(detail, eye, zoom, frustum, settings) {
    for (const pivot of markers) {
      const { site, normal, height } = pivot.userData
      const city = site.kind === 'city'
      const fade = (city ? detail.cities : detail.landmarks) * smooth(0.14, 0.37, normal.dot(eye))
      pivot.position.copy(normal).multiplyScalar(settings.mountains ? height : Math.min(height, 101.1))
      pivot.visible =
        settings.sites && fade > 0.02 && normal.dot(eye) > 0 && inside(frustum, pivot.position, 8)
      if (!pivot.visible) continue
      pivot.scale.setScalar(fade / Math.pow(Math.max(1, zoom / 2.1), 0.54))
    }
    const hull = settings.sailing
      ? Math.max(0.63, detail.landmarks * 0.81)
      : settings.sites
        ? detail.landmarks * 0.81
        : 0
    ships.visible = hull > 0.01
    if (ships.visible) for (const ship of ships.children) ship.scale.setScalar(hull)

    showTrees(
      settings.forests ? detail.cities * 0.26 + detail.landmarks * 0.74 : 0,
      frustum,
      eye,
      !settings.mountains,
    )
  }
  return { markers, update }
}

export async function makeExplorer(canvas, hooks) {
  const field = await displayField()
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1400),
    scene = new T.Scene(),
    art = planetArt(renderer, scene)
  const globe = new T.Group(),
    surface = planetSurface(field, art),
    trees = planetForest(surface, art)
  surface.update()
  const book = new Map()
  const survey = routeSurvey(field, kingdoms, book)
  surface.land.geometry.setAttribute('survey', survey)
  for (let k = 0; k < field.values.length; k++)
    if (survey.getY(k + Math.floor(k / field.w))) surface.fertility[k] = 0
  const worldRoads = [...book.values()].flat()
  const globeInk = roadInk(field, worldRoads)
  const bridges = new T.Group()
  let flatBridges = false
  function placeBridges(flat) {
    for (const mesh of bridges.children) mesh.geometry.dispose()
    bridges.clear()
    for (const r of kingdoms) {
      const routes = book.get(r.slug)
      const mesh = roadBridges(field, r, routes, art.models, flat)
      if (mesh) bridges.add(mesh)
      for (const road of routes) {
        road.realm = r.slug
        road.path = road.points.map(({ x, y, z }) =>
          normalAt(x, z).multiplyScalar(100 + (flat ? Math.min(y, 1.1) : y)),
        )
      }
    }
    flatBridges = flat
  }
  placeBridges(false)
  globe.add(bridges)
  const terrain = terrainLevels(field, surface.land)
  const mountains = mountainView(field, surface.land)
  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  const shipping = sailingRoutes(surface, field)
  const details = globeDetails(globe, field, surface, art, shipping.harbors)
  globe.add(shipping.mesh)
  const clouds = makeClouds(art.U)
  const seats = kingdoms.map((r) => {
    const g = makeCourt(r, art.models)
    const [x, z] = r.center
    g.position.copy(normalAt(x, z)).multiplyScalar(100 + surface.height(x, z))
    g.userData.base = frameAt(x, z)
    g.userData.height = g.position.length()
    return g
  })
  trees.update([
    ...kingdoms.map((r) => ({ x: r.center[0], z: r.center[1], clearance: 10 })),
    ...globeSites.map(({ site }) => ({ x: site.x, z: site.z, clearance: 3.6 })),
  ])
  const showTrees = forestView(trees.forest)
  globe.add(surface.land, surface.sea, trees.forest, clouds.group, ...seats)
  scene.add(globe)
  const start = { lon: 18, lat: 3, zoom: 1, tilt: 0, bearing: 0, x: 0, z: 0, pitch: 57, yaw: 0 }
  const defaults = {
    clouds: true,
    labels: true,
    borders: true,
    palaces: true,
    sites: true,
    mountains: true,
    forests: true,
    rivers: true,
    roads: true,
    sailing: false,
  }
  const settings = { light: 'day', ...defaults }
  let scroll = null,
    motion = null,
    spinning = false,
    last = 0,
    shadowAt = -Infinity
  let state = { ...start },
    realm = null,
    map,
    layer,
    objects = [],
    tracked = null,
    roadGuide = false,
    courtOpen = false,
    dirty = true,
    cast = true,
    previous = 0
  let scale = 1,
    centerX = 0,
    centerY = 0
  const fwd = new T.Vector3(),
    vec = new T.Vector3(),
    ray = new T.Raycaster(),
    up = new T.Vector3(0, 1, 0)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5, Math.max(1, 2300 / innerWidth)))
    renderer.setSize(innerWidth, innerHeight)
    dirty = true
  }
  addEventListener('resize', resize)
  resize()
  function switchMap(r) {
    stop()
    if (layer) {
      map.ink.texture.dispose()
      layer.removeFromParent()
      layer.traverse((m) => {
        if (m.isMesh) {
          if (m.isInstancedMesh) m.dispose()
          m.geometry.dispose()
          if (m.material.map) m.material.map.dispose()
          if (![art.models, art.land, art.sea].includes(m.material)) m.material.dispose()
        }
      })
      layer = null
    }
    // A return from a region keeps the palace in sight, including courts
    // visited by shortcut or a direct link on the far side of the globe.
    state = { ...start }
    if (realm && !r) {
      state.lon = realm.center[0]
      state.lat = realm.center[1] - 13
      map = null
    }
    realm = r
    shipping.focus()
    tracked = null
    roadGuide = false
    art.U.roadFocus.value = 0
    art.U.tableMode.value = realm ? 1 : 0
    art.U.political.value = realm ? 0 : 1
    globe.visible = !r
    if (r) {
      map = relief(field, r, 640, book.get(r.slug))
      map.selected = null
      map.ink = roadInk(map, map.roads)
      map.bridges = roadBridges(map, r, map.roads, art.models)
      const ground = planetSurface(map, art)
      ground.update()
      layer = new T.Group()
      if (map.bridges) layer.add(map.bridges)
      clearApproaches(map, ground.fertility)
      map.fauna = wildlife(map, r, ground, art.models)
      if (map.fauna) layer.add(map.fauna)
      const details = terrainDetails(map, r, art.models)
      if (details) layer.add(details)
      layer.add(ground.land, ground.sea, wood(map, ground, art.models))
      scene.add(layer)
      objects = map.sites.map((p) => {
        const mesh = p.kind === 'palace' ? makeCourt(r, art.models) : landmark(p, r, art.models)
        if (p.kind === 'palace') {
          mesh.scale.setScalar(1.34)
          mesh.rotation.y = 0.25
          mesh.position.set(p.x, p.y, p.z)
        }
        mesh.userData.site = p
        mesh.userData.originalSize = mesh.scale.x
        layer.add(mesh)
        return mesh
      })
    } else objects = [...seats, ...details.markers]
    art.U.roadGrid.value.set((r ? map : field).w, (r ? map : field).h)
    art.U.routes.value = (r ? map.ink : globeInk).texture
    dirty = cast = true
    update()
  }
  function update() {
    const w = innerWidth,
      h = innerHeight,
      mobile = w < 800
    const side = mobile ? 0 : realm ? 315 : w >= 1100 ? 244 : 0
    const y0 = mobile ? 75 : 82,
      y1 =
        h -
        (mobile
          ? courtOpen
            ? h * 0.53 + 18
            : tracked || roadGuide
              ? Math.min(h * 0.41, 310) + (roadGuide ? 76 : 35)
              : realm
                ? 171
                : 106
          : realm
            ? 65
            : 92)
    centerY = (y1 + y0) / 2
    centerX = (w - side) / 2
    const detail = detailAt(state.zoom)
    art.U.groundDetail.value = realm ? 0 : detail.detail
    art.U.roadOpacity.value = !settings.roads ? 0 : realm ? 1 : detail.roads
    art.U.mountains.value = realm || settings.mountains ? 1 : 0
    art.U.rivers.value = realm ? 1 : settings.rivers ? detail.water : 0
    art.U.relief.value = realm ? 1 : 0.22 + 0.78 * detail.relief
    art.U.political.value = !realm && settings.borders ? 1 : 0
    let diskY = centerY
    if (realm) {
      if (map.bridges) map.bridges.visible = settings.roads
      const theta = state.yaw * rad,
        p = state.pitch * rad
      const ww = map.width * Math.abs(Math.cos(theta)) + map.depth * Math.abs(Math.sin(theta))
      const dd = map.depth * Math.abs(Math.cos(theta)) + map.width * Math.abs(Math.sin(theta))
      const unit = Math.min((w - side - (mobile ? 32 : 100)) / (ww + 30), (y1 - y0) / (Math.sin(p) * dd + 42))
      if (state.span) {
        const target = Math.min(290, (w - side) * 0.39, (y1 - y0) * 0.55)
        state.zoom = clamp(target / (state.span.length * Math.max(0.38, unit)), 8, 24)
      } else if (state.road) {
        const { points, from, to } = state.road
        const x = points.map((p) => p.x),
          z = points.map((p) => p.z)
        const left = Math.min(...x),
          top = Math.min(...z)
        const right = Math.max(...x),
          bottom = Math.max(...z)
        const court = from === 0 || to === 0
        const margin = court ? 18 : 12
        const fit = Math.min(
          (w - side - 40) / (right - left + margin),
          (y1 - y0 - 20) / ((bottom - top) * Math.sin(p) + margin + 5),
        )
        state.zoom = clamp(fit / Math.max(0.38, unit), 1, 10)
        state.x = (left + right) / 2
        state.z = (top + bottom) / 2 - (court ? 3.7 : 2.4)
      } else if (state.bounds) {
        const [west, south, east, north] = state.bounds
        const a = map.project(west, north),
          b = map.project(east, south)
        const fit = Math.min(
          (w - side - (mobile ? 20 : 100)) / (b.x - a.x + 10),
          (y1 - y0) / (Math.sin(p) * (b.z - a.z) + 21),
        )
        state.zoom = Math.max(1.05, fit / Math.max(0.38, unit))
        state.x = (a.x + b.x) * 0.5
        state.z = (a.z + b.z) * 0.5 - 2
      }
      scale = Math.max(0.38, unit) * state.zoom
      art.U.roadSpread.value = 0.15 * (1 - smooth(4, 12, scale)) - 0.085 * smooth(23, 55, scale)
      fwd.set(Math.sin(theta) * Math.cos(p), Math.sin(p), Math.cos(theta) * Math.cos(p))
      camera.position
        .copy(fwd)
        .multiplyScalar(370)
        .add(vec.set(state.x, 0, state.z))
      camera.up.copy(up)
      camera.lookAt(state.x, 0, state.z)
    } else {
      art.U.roadSpread.value = 0
      scale = Math.max(0.6, Math.min((w - side - (mobile ? 10 : 50)) / 233, (y1 - y0) / 232)) * state.zoom
      const { outward, up, eye } = orbitFrame(state)
      fwd.copy(eye)
      const pivot = outward.multiplyScalar(100)
      camera.position.copy(fwd).multiplyScalar(330).add(pivot)
      camera.up.copy(up)
      camera.lookAt(pivot)
      diskY += pivot.dot(up) * scale
      mountains(settings.mountains)
      bridges.visible = settings.roads && settings.rivers && state.zoom >= 3.2
      if (bridges.visible && flatBridges === settings.mountains) placeBridges(!settings.mountains)
      for (const g of seats) {
        g.position.setLength(settings.mountains ? g.userData.height : Math.min(101.1, g.userData.height))
        const d = g.position.dot(fwd) / g.position.length()
        g.visible = settings.palaces && d > 0.018
        if (!g.visible) continue
        const local = vec.copy(fwd).applyQuaternion(g.userData.base.clone().invert())
        const tilt = clamp(Math.asin(clamp(local.z, -1, 1)) - 0.88, -0.78, 0.08)
        const yaw = clamp(Math.atan2(local.x, local.y), -0.84, 0.84)
        g.quaternion
          .copy(g.userData.base)
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(tilt, yaw + 0.14, 0, 'XYZ')))
        g.scale.setScalar(detail.court * smooth(0.018, 0.28, d))
      }
    }
    camera.left = -centerX / scale
    camera.right = (w - centerX) / scale
    camera.top = centerY / scale
    camera.bottom = (centerY - h) / scale
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (!realm) {
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      terrain(detail.stride, frustum, fwd)
      showTrees(settings.forests ? detail.forest : 0, frustum, fwd, !settings.mountains)
      details.update(detail, fwd, state.zoom, frustum, settings)
    }
    art.U.disk.value.set(w / 2, h / 2, 100 * scale)
    art.U.offset.value = h / 2 - diskY
    art.U.shift.value = w / 2 - centerX
    scene.updateMatrixWorld()
    const [bearing, tilt] = angles()
    hooks.view({ zoom: state.zoom, level: detail.level, bearing, tilt, spinning, settings })
  }
  function project(p) {
    vec.copy(p).project(camera)
    return { x: ((vec.x + 1) * innerWidth) / 2, y: ((1 - vec.y) * innerHeight) / 2 }
  }
  function roadLabels() {
    if (!settings.roads || tracked || courtOpen || (!realm && state.zoom < 4.2)) return []
    const lines = []
    for (const road of realm ? map.roads : worldRoads) {
      if (realm && map.selected && road !== map.selected) continue
      if (!realm && road.path[Math.floor(road.path.length / 2)].dot(fwd) < 32) continue
      const points = (realm ? road.points : road.path).map(project)
      const spans = realm || bridges.visible ? road.bridges.map((b) => project(b.point)) : []
      lines.push({ road, points, spans, selected: realm && road === map.selected })
    }
    return lines
  }
  // A short stage may not have room for a time badge. The road and the
  // bridge themselves remain tappable, even with text switched off.
  function pickRoute(x, y) {
    let nearest,
      limit = 9
    const routes = roadLabels()
    if (!realm && settings.sailing) routes.push(...shipping.labels(fwd, project))
    for (const { road, voyage, points, spans } of routes) {
      if (realm) {
        const index = spans.findIndex((p) => Math.hypot(p.x - x, p.y - y) <= Math.max(12, scale))
        if (index >= 0) {
          hooks.road(road.id, index)
          return true
        }
      }
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i]
        const dx = b.x - a.x,
          dy = b.y - a.y
        const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))
        const distance = Math.hypot(x - a.x - t * dx, y - a.y - t * dy)
        if (distance < limit) {
          nearest = voyage || road
          limit = distance
        }
      }
    }
    if (!nearest) return false
    if (realm) hooks.road(nearest.id)
    else if (nearest.water) hooks.voyage(nearest.id)
    else hooks.overland(nearest.realm + '/' + nearest.id)
    return true
  }
  function tick(t) {
    requestAnimationFrame(tick)
    const elapsed = Math.min(0.09, (t - last) / 1000)
    last = t
    if (document.hidden || document.querySelector('#courts[open]')) return
    if (scroll) {
      // Integrating on the frame clock avoids freezing on high-rate trackpads
      // whose wheel events arrive shortly before every animation frame.
      const next = scrollStep(state.zoom, scroll.goal, elapsed)
      const radius = 100 * scale
      state = zoomGlobe(state, next / state.zoom, scroll.x - centerX, scroll.y - centerY, radius)
      if (next === scroll.goal) scroll = null
      dirty = cast = true
    }
    if (motion) {
      const t0 = clamp((t - motion.time) / motion.ms)
      state = t0 === 1 ? motion.end : interpolateView(motion.start, motion.end, t0)
      if (t0 === 1) motion = null
      dirty = cast = true
    }
    if (spinning && !pointers.size) {
      if (realm) state.yaw = wrap(state.yaw + elapsed * 11)
      else state.lon = wrap(state.lon + (elapsed * 8) / Math.sqrt(state.zoom))
      dirty = cast = true
    }
    if (!dirty && !cast && (reduced.matches || t - previous < 70)) return
    if (dirty) update()
    const time = t / 1000
    art.U.time.value = time
    for (const g of objects) if (g.visible) g.userData.flag?.userData.wave(time)
    // Zoom changes the camera crop. The sun is still in the same place.
    // Reuse the depth map for the gesture and refresh it once at rest.
    const moving = scroll || motion || spinning || pointers.size
    if (cast && (!moving || (!scroll && t - shadowAt > 360))) {
      shadowAt = t
      clouds.group.visible = false
      shipping.mesh.visible = false
      // A level map receives the shadows of settlements and forests.
      surface.land.visible = settings.mountains
      art.shadows(camera)
      surface.land.visible = true
      cast = false
    }
    if (!realm) {
      shipping.update(settings.sailing, scale, renderer.getPixelRatio())
      clouds.update(camera, time, state.zoom, settings.clouds)
    }
    if (dirty && settings.labels) {
      const labels = objects.map((g) => {
        if (!g.visible) return null
        const p = project(g.position),
          d = realm ? 1 : g.position.dot(fwd) / g.position.length()
        if (!realm && g.userData.site) {
          if (state.zoom < (g.userData.site.kind === 'city' ? 1.76 : 3.14)) return null
          const radius = g.scale.x * (g.userData.site.kind === 'city' ? 3.45 : 2.55) * scale
          return { ...p, depth: d, radius, top: p.y - radius }
        }
        const top = g.userData.flag ? 14 : g.geometry.boundingBox.max.y
        const end = project(new T.Vector3(0, top, 0).applyMatrix4(g.matrixWorld))
        return {
          ...p,
          top: end.y,
          depth: d,
          radius:
            scale *
            (realm ? ((g.userData.site.radius + 1) * g.scale.x) / g.userData.originalSize : g.scale.x * 6.9),
        }
      })
      const gates = realm
        ? realm.gates.map(({ dir: [x, z] }) => {
            if (state.zoom > 1.25) return null
            const local = new T.Vector3((map.width * 0.5 + 14) * x, 0, (map.depth * 0.5 + 15) * z)
            const outside = project(local)
            const inward = project(local.add(vec.set(-x, 0, -z)))
            return { ...outside, angle: Math.atan2(outside.y - inward.y, outside.x - inward.x) + Math.PI / 4 }
          })
        : []
      const notes =
        realm && innerWidth >= 800 && (state.bounds || state.zoom <= 3.25)
          ? geographicNames(map, realm, project).filter((n) => settings.roads || n.kind !== 'road')
          : !realm && settings.labels
            ? globeNames(
                (lon, lat) => {
                  const point = normalAt(lon, lat)
                  if (point.dot(fwd) < 0.23) return null
                  const h = surface.height(lon, lat)
                  return project(point.multiplyScalar(100 + (settings.mountains ? h : Math.min(h, 1.1))))
                },
                state.zoom,
                settings,
              )
            : []
      const marks = tracked?.map((p) => {
        if (!p) return null
        const base = project(new T.Vector3(p.x, p.y, p.z))
        return { ...base, top: base.y - p.size * scale * 2.7, depth: 1, radius: p.size * scale * 1.4 }
      })
      const voyages = settings.sailing && !realm ? shipping.labels(fwd, project) : []
      hooks.project(marks || labels, gates, notes, state.zoom, voyages, roadLabels())
    }
    renderer.render(scene, camera)
    dirty = false
    previous = t
  }
  function reset() {
    stop()
    shipping.focus()
    state = { ...start }
    dirty = cast = true
  }
  function follow(road, bridge = -1) {
    if (!realm) return
    if (map.selected !== road) {
      map.selected = road
      art.U.roadFocus.value = road ? 1 : 0
      map.ink.draw(road)
    }
    if (!road) {
      state.road = state.span = null
      return
    }
    stop()
    const span = road.bridges[bridge]
    if (span) {
      state = { ...start, ...bridgeView(map, span), span }
    } else state = { ...start, pitch: 59, road }
    dirty = cast = true
  }
  function globeTarget(lon, lat, zoom = 1, tilt = 0, crossing) {
    shipping.focus(crossing)
    if (crossing) {
      settings.sailing = true
      if (shipping.course.length) settings.labels = true
      cast = true
    }
    return { ...start, lon, lat, zoom, tilt }
  }
  function faceGlobe(...target) {
    stop()
    state = globeTarget(...target)
    dirty = cast = true
  }
  function frame(bounds) {
    stop()
    state = { ...start, bounds }
    dirty = cast = true
    update()
  }
  function track(animals, district, showCourt, showRoads) {
    courtOpen = showCourt
    if (roadGuide !== showRoads) cast = true
    roadGuide = showRoads
    if (!showRoads) follow(null)
    else if (!settings.roads || !settings.labels) {
      settings.roads = settings.labels = true
      cast = true
    }
    if (realm) {
      // These symbols normally span whole valleys. Scale the miniatures
      // back in the road guide so courtyards leave river crossings visible.
      if (map.fauna) map.fauna.visible = !map.selected
      for (const g of objects) {
        const { originalSize, site } = g.userData
        let size = roadGuide ? (map.selected ? 0.46 : 0.72) : 1
        for (const { point, length } of map.selected?.bridges || []) {
          const room = Math.hypot(point.x - site.x, point.z - site.z) - length * 0.5
          size = Math.min(size, Math.max(0.16, room / (site.radius + 1.2)))
        }
        g.visible =
          !state.span ||
          Math.hypot(state.span.point.x - site.x, state.span.point.z - site.z) > state.span.length / 2 + 2.7
        g.scale.setScalar(originalSize * size)
      }
    }
    tracked = animals?.map((a) =>
      map.herds.find((p) => p.animal.id === a.id && (!district || p.district === district)),
    )
    dirty = true
  }
  function locate(index) {
    stop()
    const herd = tracked?.[index]
    if (!herd) return
    // Project the animal's midline onto the ground along the camera ray.
    const pitch = 34,
      yaw = -12,
      shift = (herd.y + herd.size) / Math.tan(pitch * rad)
    state = {
      ...start,
      x: herd.x - shift * Math.sin(yaw * rad),
      z: herd.z - shift * Math.cos(yaw * rad),
      pitch,
      yaw,
      zoom: innerWidth < 800 ? 9.4 : 7.6,
    }
    dirty = cast = true
  }
  function focus(index) {
    stop()
    state.bounds = null
    const p = objects[index].position
    state.x = p.x
    state.z = p.z - ((index === 0 ? 7 : 2) + p.y) * 1.26
    state.pitch = realm.id === 'tera' && index === 0 ? 26 : 34
    state.yaw = -9
    state.zoom = index === 0 ? 3.4 : 4.7
    dirty = cast = true
  }
  function pan(dx, dy) {
    state.bounds = null
    state.road = null
    state.span = null
    if (!realm) {
      state = dragGlobe(state, dx, dy, scale * 100)
      cast = true
    } else {
      const a = state.yaw * rad,
        v = dy / Math.sin(state.pitch * rad)
      state.x = clamp(state.x - (dx * Math.cos(a) + v * Math.sin(a)) / scale, -85, 85)
      state.z = clamp(state.z - (v * Math.cos(a) - dx * Math.sin(a)) / scale, -85, 85)
    }
    dirty = true
  }
  function stop() {
    scroll = null
    motion = null
    if (spinning) dirty = true
    spinning = false
  }
  function animate(end, ms = 300) {
    stop()
    end.bounds = null
    end.road = null
    end.span = null
    if (!ms || reduced.matches) state = end
    else motion = { start: { ...state }, end, ms, time: performance.now() }
    dirty = cast = true
  }
  function zoom(factor, x = centerX, y = centerY, duration = 210) {
    if (realm) {
      stop()
      state.bounds = null
      const prev = state.zoom
      state.zoom = clamp(prev * factor, 1, 24)
      if (state.zoom <= 1) {
        reset()
        hooks.fit()
        return
      }
      const k = 1 - prev / state.zoom
      pan((centerX - x) * k, (centerY - y) * k)
    } else {
      const from = motion?.end ?? state
      const radius = (100 * scale * from.zoom) / state.zoom
      const end = zoomGlobe(from, factor, x - centerX, y - centerY, radius)
      animate(end, duration)
    }
  }
  function orbit(heading, tilt, ms = 0) {
    const from = motion?.end ?? state
    const end = { ...from }
    if (realm) {
      end.yaw = heading === 180 ? 180 : wrap(heading)
      end.pitch = 90 - clamp(tilt, 5, 67)
    } else {
      end.bearing = heading === 180 ? 180 : wrap(heading)
      end.tilt = clamp(tilt, 0, 60)
      end.zoom = Math.max(from.zoom, 1 + end.tilt / 50)
    }
    animate(end, ms)
  }
  function angles(v = state) {
    return realm ? [v.yaw, 90 - v.pitch] : [v.bearing, v.tilt]
  }
  function turn(dx, dy, ms = 285) {
    const from = motion?.end ?? state
    if (realm) {
      orbit(from.yaw + dx, 90 - from.pitch + dy, ms)
    } else animate({ ...from, lon: wrap(from.lon + dx), lat: clamp(from.lat + dy, -90, 90) }, ms)
  }
  function view(action, value) {
    const from = motion?.end ?? state
    const [bearing, tilt] = angles(from)
    const step = clamp(28 / from.zoom, 4, 36)
    switch (action) {
      case 'left':
        return turn(realm ? -18 : -step, 0)
      case 'right':
        return turn(realm ? 18 : step, 0)
      case 'north':
        return turn(0, realm ? -10 : step * 0.64)
      case 'south':
        return turn(0, realm ? 10 : -step * 0.64)
      case 'tilt':
        return orbit(bearing, value)
      case 'bearing':
        return orbit(value, tilt)
      case 'angle':
        return orbit(bearing, value, 400)
      case 'roll':
        return orbit(bearing + value, tilt, 250)
      case 'upright':
        return orbit(0, realm ? 5 : 0, 400)
      case 'spin':
        scroll = motion = null
        spinning = !spinning
        state.bounds = null
        state.road = null
        state.span = null
        break
      case 'light':
        settings.light = value
        art.setTime(value)
        cast = true
        break
      case 'all':
      case 'bare':
      case 'standard':
        shipping.focus()
        for (const key of Object.keys(defaults))
          settings[key] = action === 'standard' ? defaults[key] : action === 'all'
        cast = true
        break
      case 'sites':
      case 'palaces':
      case 'mountains':
      case 'forests':
      case 'rivers':
      case 'roads':
      case 'sailing':
      case 'borders':
      case 'clouds':
      case 'labels':
        settings[action] = !settings[action]
        if (action === 'sailing') shipping.focus()
        if (['mountains', 'forests', 'palaces', 'sites', 'sailing', 'roads', 'rivers'].includes(action))
          cast = true
        break
      case 'clearVoyage':
        shipping.focus()
        break
      case 'fly':
        if (!realm) animate(globeTarget(...value), 850)
        break
    }
    dirty = true
  }
  const pointers = new Map()
  let gesture, pinch
  function pair() {
    const [a, b] = pointers.values()
    const dx = b.clientX - a.clientX,
      dy = b.clientY - a.clientY
    return {
      x: (a.clientX + b.clientX) * 0.5,
      y: (a.clientY + b.clientY) * 0.5,
      angle: Math.atan2(dy, dx) / rad,
      distance: Math.max(1, Math.hypot(dx, dy)),
    }
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    stop()
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    gesture = pointers.size === 1 ? { x: e.clientX, y: e.clientY, orbit: e.button === 2 || e.shiftKey } : null
    pinch = pointers.size === 2 ? pair() : null
  }
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    if (pointers.size === 2 && pinch) {
      const next = pair()
      zoom(next.distance / pinch.distance, next.x, next.y, 0)
      const [bearing, tilt] = angles()
      orbit(bearing - wrap(next.angle - pinch.angle), tilt)
      pan(next.x - pinch.x, next.y - pinch.y)
      pinch = next
    } else if (gesture) {
      const dx = e.clientX - gesture.x,
        dy = e.clientY - gesture.y
      if (!gesture.moved && Math.hypot(dx, dy) < 3) return
      if (gesture.orbit) {
        const [heading, tilt] = angles()
        orbit(heading - dx * 0.34, tilt - dy * 0.27)
      } else pan(dx, dy)
      gesture.x = e.clientX
      gesture.y = e.clientY
      gesture.moved = true
    }
  }
  function release(e) {
    pointers.delete(e.pointerId)
    gesture = null
    pinch = pointers.size === 2 ? pair() : null
    if (pointers.size === 1) {
      const remaining = pointers.values().next().value
      gesture = { x: remaining.clientX, y: remaining.clientY, moved: true }
    }
  }
  canvas.onpointercancel = release
  canvas.onpointerup = (e) => {
    const tap = gesture && !gesture.moved && e.button === 0 && !e.shiftKey
    release(e)
    if (!tap) return
    ray.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }, camera)
    let obj = ray.intersectObjects(
      objects.filter((g) => g.visible),
      true,
    )[0]?.object
    if (obj) {
      while (obj && !objects.includes(obj)) obj = obj.parent
      if (obj) hooks.pick(objects.indexOf(obj))
    } else if (!pickRoute(e.clientX, e.clientY) && !realm) {
      // A coastline or ice cliff can hide part of a province at the limb.
      const hit = ray.intersectObject(surface.land, false)[0]?.point
      if (hit && hit.lengthSq() > 100 * 100) {
        const k = surface.cell(Math.atan2(hit.x, hit.z) / rad, Math.asin(hit.y / hit.length()) / rad)
        if (field.values[k] > 0 && field.zones[k] >= 0) hooks.pick(field.zones[k])
      }
    }
  }
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.target !== canvas && !e.target.closest('#labels')) return
      e.preventDefault()
      const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1
      const dy = e.deltaY * unit
      if (e.shiftKey) return view('roll', clamp((dy || e.deltaX) * 0.13, -20, 20))
      const factor = Math.exp(clamp(-dy * (e.ctrlKey ? 0.009 : 0.0024), -0.38, 0.38))
      if (realm || reduced.matches) return zoom(factor, e.clientX, e.clientY, 0)
      const goal = clamp((scroll?.goal ?? state.zoom) * factor, globeLimits.min, globeLimits.max)
      if (goal === state.zoom && !scroll) return
      motion = null
      spinning = false
      scroll = { goal, x: e.clientX, y: e.clientY }
    },
    { passive: false },
  )

  switchMap(null)
  requestAnimationFrame(tick)
  return {
    voyages: shipping.available,
    setShip(ship) {
      shipping.setShip(ship)
      dirty = true
    },
    book,
    get roads() {
      return map?.roads || []
    },
    follow,
    switchMap,
    view,
    track,
    locate,
    reset,
    frame,
    faceGlobe,
    focus,
    zoom,
    refresh: () => (dirty = true),
  }
}
