import {realmById,legacyCourts} from './realms.js'
import { fresh, templates, landscapes } from './world.js'
import { animals, people } from './figures.js'

const tools = ['raise', 'lower', 'level', 'mountains', 'grass', 'sand', 'snow', 'restore', 'lake']
const numeric = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi
const coord = (x) => numeric(x, -180, 180)
const point = (p) => Array.isArray(p) && p.length === 2 && coord(p[0]) && numeric(p[1], -90, 90)
const path = (p) => Array.isArray(p) && p.length >= 2 && p.length <= 2000 && p.every(point)
export function validate(data, nested = false, planet = false) {
  const check = (test) => {
    if (!test) throw Error('Choose a valid The Whispering Flames builder file.')
  }
  check(data?.version === 1 && typeof data.name === 'string' && typeof data.year === 'string')
  if(data.realm!==undefined)check(realmById.has(data.realm))
  if(data.parentRealm!==undefined)check(realmById.has(data.parentRealm))
  if (data.anchor !== undefined) check(point(data.anchor))
  if (data.planet !== undefined) {
    const globe = data.planet
    check(!nested && numeric(globe?.magnification, 0.5, 2))
    if(globe.realmsVersion!==undefined){
       check(globe.realmsVersion===1)
       const codes=[data,...(data.regions||[])].map(r=>r.realm).filter(Boolean)
       check(codes.length===legacyCourts.length&&legacyCourts.every(r=>codes.includes(r.id)))
    }
    validate({ version: 1, name: 'The Whispering Flames', year: data.year, items: globe.items, marks: globe.marks }, true,true)
    check(globe.items.every((e) => point([e.x, e.z]) && (!e.points || path(e.points))))
    check(globe.marks.every((m) => point([m.x, m.z])))
    const ids = [...data.items, ...globe.items, ...(data.regions || []).flatMap((r) => r.items)].map(
      (e) => e.id,
    )
    check(new Set(ids).size === ids.length)
  }
  if (data.biome !== undefined) check(Object.hasOwn(landscapes, data.biome))
  if (data.regions !== undefined) {
    check(!nested && Array.isArray(data.regions) && data.regions.length <= 110)
    data.regions.forEach((region) => validate(region, true))
  }
  check(
    Array.isArray(data.items) &&
      data.items.length <= 3000 &&
      Array.isArray(data.marks) &&
      data.marks.length <= 1000000,
  )
  const keys = new Set()
  for (const e of data.items) {
    check(typeof e.id === 'string' && /^[\w-]{1,80}$/.test(e.id) && !keys.has(e.id))
    keys.add(e.id)
    if(e.lineage!==undefined)check(e.category==='People'&&realmById.has(e.lineage))
    if(e.atlasScale!==undefined)check(numeric(e.atlasScale,.05,4))
    if (e.pin !== undefined) check(point(e.pin))
    if (e.globePath !== undefined) check(e.category === 'Paths' && path(e.globePath))
    check(
      typeof e.name === 'string' &&
        typeof e.notes === 'string' &&
        coord(e.x) &&
        coord(e.z) &&
        numeric(e.angle, -999, 999) &&
        numeric(e.scale, 0.05, 12),
    )
    check(/^#[a-fA-F0-9]{6}$/.test(e.color))
    check(
      e.category === 'Animals'
        ? animals.includes(e.model)
        : Object.hasOwn(templates, e.category) && templates[e.category].some(([m]) => m === e.model),
    )
    if (e.source) check(people.includes(e.source))
    if (e.category === 'Paths') {
      check(
        Array.isArray(e.points) &&
          e.points.length >= 2 &&
          e.points.length <= 2000 &&
          e.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(coord)),
      )
    } else check(!e.points)
  }
  for (const m of data.marks)
    check(
      (tools.includes(m.tool)||(planet&&m.tool==='border'&&(m.realm==='restore'||realmById.has(m.realm)))) &&
        coord(m.x) &&
        coord(m.z) &&
        numeric(m.r, 0.1, 18) &&
        numeric(m.strength, 0, 2) &&
        Number.isFinite(m.level),
    )
  return data
}

let revision,
  latest,
  timer,
  running,
  blocked = false
export const storageStatus = () => (revision ? 'Saved' : 'Browser save')
export async function load() {
  const req = await fetch('/api/world', { cache: 'no-store' }).catch(() => null)
  if (req?.status === 404 || (req?.ok && !req.headers.get('etag'))) {
    const local = localStorage.getItem('trinaraworld')
    return local ? validate(JSON.parse(local)) : fresh()
  }
  if (!req?.ok) throw Error('The saved world could not be opened.')
  revision = req.headers.get('etag')
  return req.status === 204 ? fresh() : validate(await req.json())
}
export function queue(data, status, delay = 450) {
  latest = JSON.stringify(data)
  clearTimeout(timer)
  if (blocked) return
  status('Saving')
  async function write() {
    if (running || blocked) return
    running = true
    try {
      while (latest) {
        const body = latest
        if (!revision) localStorage.setItem('trinaraworld', body)
        else {
          const req = await fetch('/api/world', {
            method: 'PUT',
            body,
            headers: { 'Content-Type': 'application/json', 'If-Match': revision },
          })
          if (req.status === 412) {
            blocked = true
            throw Error('A different tab saved changes. Export this copy before reloading.')
          }
          if (!req.ok || !req.headers.get('etag')) throw Error('Could not save. Retry or export a copy.')
          revision = req.headers.get('etag')
        }
        if (latest === body) latest = null
      }
      status(revision ? 'Saved' : 'Browser save')
    } catch (error) {
      status('Unsaved', error.message)
    } finally {
      running = false
    }
  }
  if (delay) timer = setTimeout(write, delay)
  else write()
}
globalThis.addEventListener?.('beforeunload', (event) => {
  if (latest) {
    event.preventDefault()
    event.returnValue = true
  }
})
export function download(blob, name) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 3000)
}
