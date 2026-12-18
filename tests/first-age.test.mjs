import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import {
  assemble,
  chapters,
  realms,
  landscape,
  slug,
  wiki,
  survey,
  animals,
  wildRealms,
  site,
} from '../folio/catalog.js'
import { canonical } from '../folio/reader.js'
import { directory } from '../folio/ui.js'
import { slides, gallery, realm } from '../folio/views.js'

const asset = (file) => new URL('../' + file, import.meta.url)
const texts = new Map(chapters.map((key) => [key, readFileSync(asset(wiki + key + '.md'), 'utf8')]))
const data = assemble(texts)
const links = directory(data)

test('Each realm has one sovereign, a source tradition, a local custom and a complete illustrated court', () => {
  assert.equal(realms.length, 11)
  assert.equal(realms.filter((r) => r.ruler.startsWith('Queen ')).length, 5)
  assert.equal(data.characters.length, 122)
  assert.equal(data.casts.get('aaren').length, 26)
  assert.equal([...data.casts.values()].flat().length, 124)
  for (const r of realms) {
    const members = data.casts.get(r.slug)
    assert.deepEqual(
      members.filter((c) => c.crown).map((c) => c.name),
      [r.sovereign],
    )
    assert.ok(r.people && r.species && r.culture && data.traditions.get(r.name))
    assert.ok(data.customs.get(r.slug).length)
    assert.ok(existsSync(asset(landscape(r))))
    assert.doesNotMatch(realm(r, data, ''), /undefined|\[object Object\]/)
    for (const c of members) assert.ok(c.local && c.title && c.source && c.story, c.name)
  }
  for (const [name] of slides) assert.ok(existsSync(asset('folio/art/' + name + '.jpg')))
  for (const c of data.characters) assert.ok(existsSync(asset(c.image)), c.image)
  assert.deepEqual(
    data.characters
      .filter((c) => c.accounts.length > 1)
      .map((c) => c.id)
      .sort(),
    ['indar', 'mita'],
  )
  assert.deepEqual(
    data.entries.get('mita').accounts.map((c) => c.local),
    ['Mita', 'Mitar'],
  )
  assert.doesNotMatch(gallery('characters', data), /undefined|\[object Object\]/)
})

test('All illustrated animals have ranges and every district survey belongs to the wider realm', () => {
  assert.equal(animals.length, 45)
  assert.equal(new Set(animals.map((a) => a.image)).size, 45)
  for (const a of animals) {
    assert.ok(existsSync(asset(a.image)), a.image)
    assert.ok(a.habitat && a.note && wildRealms(a).length, a.id)
    if (a.archive) assert.ok(existsSync(asset(wiki + 'Bestiary/' + a.id + '.md')))
  }
  const districts = new Set()
  for (const r of realms) {
    const local = new Set(survey(r))
    assert.ok(local.size >= 7 && !local.has(undefined), r.name)
    for (const p of r.provinces || []) {
      districts.add(p.id)
      const species = survey(r, p.id)
      assert.ok(new Set(species).size >= 3 && species.every((a) => local.has(a)), r.slug + '/' + p.id)
    }
  }
  assert.equal(districts.size, 15)
})
test('Legacy URLs use public names while search finds all sites, rulers and mythic names', () => {
  for (const r of realms) {
    assert.equal(canonical(r.id), 'atlas/' + r.slug)
    assert.equal(canonical('atlas/' + r.id + '/court'), 'atlas/' + r.slug + '/court')
    assert.ok(links.some((e) => e.url === '#character/' + slug(r.sovereign)))
    for (const place of r.places) assert.ok(links.some((e) => e.url === site(r, place)))
  }
  assert.equal(new Set(links.map((e) => e.url)).size, links.length)
  for (const [from, to] of Object.entries({
    'characters/Ormez.html': 'character/armez',
    'characters/Ormen.html': 'character/armen',
    'characters/kin.html': 'house/kin',
    'doc/Bestiary/shirdal': 'animal/shirdal',
    'doc/Origins/README': 'origins',
    'tera/indus': 'atlas/aaren/indus',
    'globe/lakes': 'atlas/globe/lakes',
    'sahul/sunda': 'atlas/tala/sunda',
    map: 'atlas',
  }))
    assert.equal(canonical(from), to)
  for (const [name, id] of [
    ['zeus', 'zeon'],
    ['ahura mazda', 'armez'],
    ['mitar', 'mita'],
    ['yima', 'yama'],
  ]) {
    assert.ok(links.find((e) => e.url === '#character/' + id).key.includes(name))
  }
})

import { births, calendar, dossier, updateRecord } from '../folio/lives.js'
test('Fire records follow every character and preserve AF chronology', () => {
 assert.equal(births.size,23)
 for(const c of data.characters) assert.doesNotMatch(dossier(c,data),/undefined/)
 assert.match(calendar(data),/120,001 years ago/)
 assert.match(dossier(data.entries.get('zuran'),data),/Age 137/)
})

test('Personal records link both profiles and reject dates outside a lifetime', (t) => {
 const saved = new Map()
 const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
 Object.defineProperty(globalThis, 'localStorage', {configurable:true,value:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}})
 t.after(()=>{if(prior) Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage})
 const f = new FormData()
 for(const [k,v] of Object.entries({born:79900,year:79925,event:'First court',age:25,height:175,weight:75,kind:'Parent',person:'urva'}))f.set(k,v)
 updateRecord('yama',f)
 assert.match(dossier(data.entries.get('urva'),data),/class="branch".*#character\/yama/)
 assert.match(dossier(data.entries.get('yama'),data),/175 cm/)
 assert.match(calendar(data),/First court/)
 f.set('death',79920)
 assert.throws(()=>updateRecord('yama',f),/lifetime/)
})
