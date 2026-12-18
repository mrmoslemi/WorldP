import { ships, shipSpeed, steamRange, distanceKm } from '../studio/ships.js'
import {
  realms,
  portrait,
  landscape,
  atlas,
  origin,
  site,
  realmFor,
  slug,
  survey,
  animals,
  wildRealms,
  wiki,
  fold,
} from './catalog.js'
import {
  esc,
  crumb,
  eyebrow,
  heading,
  button,
  arrow,
  icon,
  img,
  realmCard,
  portraitCard,
  animalCard,
  mini,
  grid,
  strip,
  sigil,
  reading,
  relays,
  sunGlobe,
} from './ui.js'
import { household, animalNotes, inline } from './reader.js'
export const slides = [
  [
    'vara',
    'The First Age',
    'Before they became gods, they ruled eleven realms.',
    'aaren',
    'Vara, Aaren',
    'A traveler looks across the valley toward the sunlit terraces of Vara.',
  ],
  [
    'pass',
    'The Ivory Sky',
    'Each spring, a moving court follows the mammoths north.',
    'turan',
    'Tusk Ring, Turan',
    'Woolly mammoths crossing the pass beside a ring of ivory arches.',
  ],
  [
    'sails',
    'The Pearl Pilots',
    'On the shores of Tala, every pilot learns two ways home.',
    'tala',
    'Pearl Stair, Tala',
    'Red sails cross a lagoon to the wood halls of Pearl Stair.',
  ],
]
export function hero(index) {
  const [file, title, summary, id, label, alt] = slides[index]
  return `<img class="vista" fetchpriority="high" src="folio/art/${file}.jpg" alt="${alt}">
    <div class="wrap hero-contents">
    <div class="intro">${eyebrow('Year 80,000 AF')}<h1>${title}</h1><p>${summary}</p>
    <div class="actions">${button(index ? '#atlas/' + id : '#atlas', index ? 'Visit ' + realmFor(id).name : 'Explore atlas', 'Globe2')}
    ${button(index ? '#realm/' + id : '#library', index ? 'Realm guide' : 'Open wiki', 'BookOpen', 'ghost')}</div></div>
    <div class="slide-controls"><a class="legend" href="#realm/${id}">${icon('MapPin', 15)}${label}</a>
    <div class="dots">${slides.map((slide, i) => `<button aria-label="Show ${slide[4]}" data-slide="${i}" aria-pressed="${i === index}"><span></span></button>`).join('')}</div>
    <button class="round" data-slide="${(index + slides.length - 1) % slides.length}" aria-label="Previous landscape">${icon('ChevronLeft')}</button><button class="round" data-slide="${(index + 1) % slides.length}" aria-label="Next landscape">${icon('ChevronRight')}</button></div></div>`
}
export function home(data, slide) {
  return `<section class="hero" aria-roledescription="carousel" aria-label="Landscapes" aria-live="polite">${hero(slide)}</section>
  <div class="wrap landing">
  ${strip('The Eleven Realms', realms.map(realmCard), '#realms', 'lands')}
  ${strip(
    'Faces of the First Age',
    realms.map((r) => portraitCard(data.entries.get(slug(r.sovereign)))),
    '#characters',
    'faces',
  )}
  <section class="spotlight"><div>${eyebrow('The bestiary')}<h2>Along the mammoth trail</h2><p>Follow herds across the steppe, look for a shirdal above the Zagros, or explore the reef at Pearl Stair.</p>${button('#animals', 'Browse animals', 'PawPrint', 'ghost')}</div></section>
  ${heading('From the archives', arrow('#library', 'All articles'))}<div class="link-grid">${reading
    .slice(0, 4)
    .map(([id, ...rest]) => mini('#' + id, ...rest))
    .join('')}</div></div>`
}
const cover = (title, tag, details = '') =>
  eyebrow(tag) + `<h1>${title}</h1>` + (details ? `<p class="lead">${details}</p>` : '')
function shipCard(ship) {
  const fuel = ship.fuel
  const steam = fuel ? `<dl class="steam-specs">
    <dt>${fuel.kind}</dt><dd>${fuel.kg.toLocaleString('en-US')} kg</dd>
    <dt>Fuel burn</dt><dd>${fuel.kgPerHour} kg/h</dd>
    <dt>Steam range</dt><dd>${distanceKm(steamRange(ship))}</dd>
    <dt>${fuel.backup} only</dt><dd>${shipSpeed(fuel.knots)}</dd>
  </dl>` : ''
  const capacity = ship.passengers
    ? `<dt>Passengers</dt><dd>${ship.passengers}</dd>`
    : `<dt>Max cargo</dt><dd>${ship.cargo.toLocaleString('en-US')} kg</dd>`
  return `<article class="ship-card">
    ${img('folio/art/tools/ship-' + ship.image + '.jpg', ship.alt)}
    <div class="ship-info">
      <small>${ship.realm} · ${ship.type}</small>
      <h3>${ship.name}</h3>
      <p>${ship.use}</p>
      <dl>
        <dt>Power</dt><dd>${ship.power}</dd>
        ${ship.sailArea
          ? `<dt>Sail area</dt><dd>${ship.sailArea} m²</dd>`
          : `<dt>Drive</dt><dd>${ship.drive}</dd>`}
        <dt>Cruising</dt><dd>${shipSpeed(ship.cruise)}</dd>
        <dt>Max speed</dt><dd>${shipSpeed(ship.speed)}</dd>
        <dt>Length × width</dt><dd>${ship.length} × ${ship.beam} m</dd>
        <dt>Crew</dt><dd>${ship.crew}</dd>
        ${capacity}
      </dl>
      ${steam}
    </div>
  </article>`
}

export function tools() {
  const cards = [...relays, sunGlobe].map(([path, title, detail, src]) =>
    `<a class="tool-card" href="#${path}">
      ${img(src, '', 'eager')}
      <div><h2>${title}</h2>${icon('ArrowRight', 20)}</div>
      <p>${detail}</p>
    </a>`,
  )
  return `<div class="wrap page">
    ${crumb([[null, 'Tools']])}
    ${cover('Tools', 'Vara workshop', 'Try the signal relays and Sun Globe, or compare ships from five realms.')}
    <div class="tool-gallery">${cards.join('')}</div>
    ${heading('Ships of the realms')}
    <div class="ship-gallery">${ships.map(shipCard).join('')}</div>
    <p class="ship-note">Concept estimates for fully loaded vessels. Cruising speed is a steady pace through the water. Steam range assumes a full fuel load at cruising speed before route adjustments. Passenger limits exclude crew.</p>
  </div>`
}
export function lands() {
  return `<div class="wrap page">${crumb([[null, 'Realms']])}${cover('The Eleven Realms', 'Atlas of the first age', 'Meet the people of each land, enter their courts and trace their paths through the world.')}
 ${grid(realms.map(realmCard), 'lands')}</div>`
}
export function library(data) {
  return `<div class="wrap page">${crumb([[null, 'Wiki']])}
 ${cover('The Whispering Flames Wiki', 'The library')}
 <div class="features">${[
   ['characters', 'Characters', data.characters.length + ' faces from eleven courts', portrait('Zuran')],
   ['animals', 'Bestiary', animals.length + ' animals and their habitats', animals[1].image],
   ['chart', 'The world from Vara', 'Open the illustrated map', landscape({ name: 'Trinara' })],
 ]
   .map(
     ([path, name, sub, image]) =>
       `<a href="#${path}" class="feature">${img(image)}<div><h2>${name}</h2><span>${sub}</span></div>${icon('ArrowUpRight')}</a>`,
   )
   .join('')}</div>
 ${heading('The first courts', arrow('#origins', 'Reading guide'))}
 <div class="link-grid courts">${realms.map((r) => mini(origin(r), r.name + ' · ' + r.people, r.culture, portrait(r.sovereign))).join('')}</div>
 ${heading('World and history')}<div class="link-grid">${reading.map(([id, ...rest]) => mini('#' + id, ...rest)).join('')}</div></div>`
}
export function realm(r, data, save) {
  const members = data.casts.get(r.slug),
    fauna = survey(r),
    districts = r.provinces || []
  const figures = members.slice().sort((a, b) => Number(b.crown) - Number(a.crown))
  return `<div class="wrap page">${crumb([
    ['#realms', 'Realms'],
    [null, r.name],
  ])}
 <section class="realm-head">${img(landscape(r), 'The landscape of ' + r.name, 'eager')}<div>
 <div class="kicker">${sigil(r)}${r.epithet}</div><h1>${r.name}</h1><p>${r.story}</p>
 <div class="actions">${button(atlas(r), 'Visit in atlas', 'Globe2')}${button(origin(r), 'Court origins', 'BookOpen', 'ghost')}${save}</div></div></section>
 <div class="stats">${[
   ['People', r.people, '#characters/' + r.slug],
   ['Sovereign', r.ruler, '#character/' + slug(r.sovereign)],
   ['Capital', r.seat, site(r, r.places[0])],
   ['Tradition', r.culture, origin(r)],
 ]
   .map(
     ([label, t, href]) =>
       `<a href="${href}"><small>${label}</small><strong>${t}&nbsp;${icon('ArrowUpRight', 13)}</strong></a>`,
   )
   .join('')}</div>
 <div class="realm-info"><div><h2>The ${r.people}</h2><p>${r.form}</p><p class="meta">${r.height} · Inspired by <i>${r.species}</i></p></div><div><h2>At the court</h2><p>${data.customs.get(r.slug).join(' ')}</p></div></div>
 ${r.slug === 'aaren' ? houseLinks() : ''}
 ${strip('House of ' + r.house, figures.map(portraitCard), '#characters/' + r.slug, 'faces')}
 ${strip('Local wildlife', fauna.map(animalCard), '#animals/' + r.slug)}
 ${
   districts.length
     ? heading('Districts') +
       '<div class="link-grid">' +
       districts
         .map((p) =>
           mini(
             atlas(r, p.id),
             p.title,
             survey(r, p.id)
               .map((a) => a.name)
               .join(' · '),
             'Map',
           ),
         )
         .join('') +
       '</div>'
     : ''
 }
 ${heading('Places', arrow(atlas(r), 'Regional map'))}
 <div class="link-grid">${r.places.map((p) => mini(site(r, p), p.name, p.kind === 'palace' ? r.palace : p.kind, { palace: 'Crown', city: 'Castle', temple: 'Landmark', grove: 'Trees', ruins: 'Mountain', tower: 'Flag' }[p.kind])).join('')}</div>
 ${heading('Beyond the border')}<div class="link-grid">${r.gates
   .map((g) => realmFor(g.id))
   .map((g) => mini('#realm/' + g.slug, g.name, g.people, landscape(g)))
   .join('')}</div></div>`
}
function houseLinks() {
  return `<nav class="subnav">${reading
    .filter(([s]) => s.startsWith('house/'))
    .map(([s, t, , i]) => button('#' + s, t, i, 'soft'))
    .join('')}</nav>`
}
export function gallery(route, data) {
  const [section, id, area] = route.split('/'),
    isCast = section === 'characters',
    r = realmFor(id)
  const district = r?.provinces?.find((p) => p.id === area)
  const word = isCast ? 'Characters' : 'Bestiary'
  const label = isCast ? 'characters' : 'animals'
  const rows = isCast ? (r ? data.casts.get(r.slug) : data.characters) : r ? survey(r, district?.id) : animals
  const filters = isCast ? ['All', 'Rulers'] : ['All', 'Ice Age', 'Mythic', 'Wildlife']
  const tabs = filters
    .map(
      (t, i) =>
        `<button type="button" aria-pressed="${i === 0}" data-tag="${t}">${i === 0 ? 'All ' + label : t}</button>`,
    )
    .join('')
  const select = `<select aria-label="Filter by realm" id="land-filter"><option value="#${section}">All realms</option>${realms.map((l) => `<option value="#${section}/${l.slug}" ${r === l ? 'selected' : ''}>${l.name} · ${l.people}</option>`).join('')}</select>`
  const sub =
    !isCast && r?.provinces
      ? `<select id="district-filter" aria-label="Filter by district"><option value="#animals/${r.slug}">Whole realm</option>${r.provinces.map((p) => `<option value="#animals/${r.slug}/${p.id}" ${p === district ? 'selected' : ''}>${p.title}</option>`).join('')}</select>`
      : ''
  return `<div class="wrap page gallery">${crumb(
    r
      ? [
          ['#' + section, word],
          ['#realm/' + r.slug, r.name],
          [null, district?.name || word],
        ]
      : [[null, word]],
  )}
 ${cover(district?.title || (r ? (isCast ? 'Court of ' + r.name : 'Wildlife of ' + r.name) : word), isCast ? 'The first courts' : 'Field guide', isCast ? 'Search by character, divine name or realm.' : 'Ice Age animals, imagined species and wildlife of the eleven realms. Ranges follow the world of the novel.')}
 <div class="filters"><label>${icon('Search')}<input type="search" autocomplete="off" placeholder="Find ${label}…" aria-label="Find ${label}"></label>${select}${sub}</div>
 <div class="tags">${tabs}<span aria-live="polite"></span></div>
 ${r && isCast && r.slug === 'aaren' ? houseLinks() : ''}
 <div class="grid ${isCast ? 'faces' : ''}">${rows
   .map((a) => {
     const linked = isCast ? data.entries.get(a.id) : null
     const words = linked
       ? [
           a.name,
           ...linked.accounts.flatMap((c) => [
             c.local,
             c.source,
             c.title,
             c.realm.name,
             c.realm.people,
             c.realm.culture,
             c.crown ? c.realm.ruler : '',
           ]),
         ]
       : [a.name, a.habitat, ...wildRealms(a).map((l) => l.name)]
     return (isCast ? portraitCard(a) : animalCard(a)).replace(
       '<a ',
       `<a data-kind="${isCast ? (a.crown ? 'Rulers' : 'Court') : a.kind}" data-key="${esc(fold(words.join(' ')))}" `,
     )
   })
   .join('')}</div>
 <p hidden class="empty">No matches here. <a href="#${section}">Browse all ${label}</a></p></div>`
}
export function wireGallery(root) {
  const q = root.querySelector('input'),
    tags = [...root.querySelectorAll('[data-tag]')]
  function filter() {
    const words = fold(q.value.trim()).split(/\s+/),
      tag = tags.find((el) => el.getAttribute('aria-pressed') === 'true').dataset.tag
    let count = 0
    for (const node of root.querySelectorAll('[data-key]')) {
      node.hidden =
        !words.every((word) => node.dataset.key.includes(word)) ||
        (tag !== 'All' && node.dataset.kind !== tag)
      if (!node.hidden) count++
    }
    root.querySelector('.tags span').textContent = count + (count === 1 ? ' result' : ' results')
    root.querySelector('.empty').hidden = count > 0
  }
  q.oninput = filter
  for (const el of root.querySelectorAll('select')) el.onchange = () => (location.hash = el.value)
  for (const tag of tags)
    tag.onclick = () => {
      for (const node of tags) node.setAttribute('aria-pressed', String(node === tag))
      filter()
    }
  filter()
}
function profileHeader(kind, entry, role, links, save) {
  return `<section class="profile-head">${img(entry.image, entry.name, 'eager')}<div>${eyebrow(kind)}
 <h1>${entry.name}</h1><p class="subtitle">${role}</p>${links}<div class="actions">${save}</div></div></section>`
}
import { dossier } from './lives.js'

export async function character(c, data, save) {
  const r = c.realm
  return `<div class="wrap page profile">${crumb([
    ['#characters', 'Characters'],
    ['#characters/' + r.slug, r.name],
    [null, c.name],
  ])}
 ${profileHeader(
   c.crown ? c.realm.ruler.split(' ')[0] + ' of ' + r.name : c.accounts.map((a) => a.realm.name).join(' & '),
   c,
   c.title,
   c.accounts
     .map((a) => `<p>${c.accounts.length > 1 ? '<b>' + a.realm.name + ' · </b>' : ''}${esc(a.story)}</p>`)
     .join(''),
   button('#realm/' + r.slug, r.name, 'Crown') + button(atlas(r), 'Atlas', 'Globe2', 'ghost') + save,
 )}
 ${dossier(c,data)}
 <div class="paper-layout"><article class="prose">${c.accounts
   .map((a) => {
     const chapter = wiki + 'Origins/' + a.realm.name + '.md'
     return `<section class="account">
   <small>${esc(a.realm.culture)}</small><h2>${a.realm.name} · ${a.local}</h2>
   <p>${inline(a.sourceText, chapter)}</p>
   ${a.relation ? '<p>' + inline(a.relationship, chapter) + '</p>' : ''}
   <div class="sources"><strong>From the court reading list</strong>
   <p><i>${esc(data.traditions.get(a.realm.name))}</i></p>
   ${arrow(origin(a.realm), 'Read the ' + a.realm.name + ' account')}</div></section>`
   })
   .join('')}
 ${c.archive ? await household(c.name, true) : ''}</article>
 <div class="related"><h3>In this story</h3>${c.accounts.map((a) => mini('#realm/' + a.realm.slug, a.realm.name, a.realm.epithet, landscape(a.realm))).join('')}
 ${c.accounts.map((a) => mini('#characters/' + a.realm.slug, 'The ' + a.realm.people, 'House of ' + a.realm.house, 'UserRound')).join('')}
 ${r.slug === 'aaren' ? mini('#house/kin', 'Family record', 'House of Zuran', 'ListTree') : ''}</div></div>
 ${strip(
   'Others at court',
   data.casts
     .get(r.slug)
     .filter((m) => m.id !== c.id)
     .map(portraitCard),
   '#characters/' + r.slug,
   'faces',
 )}</div>`
}
export async function animal(a, save) {
  const range = wildRealms(a),
    first = range[0]
  return `<div class="wrap page profile">${crumb([
    ['#animals', 'Bestiary'],
    [null, a.name],
  ])}
 ${profileHeader(a.kind === 'Wildlife' ? 'The Whispering Flames wildlife' : a.kind + ' animal', a, a.habitat, `<p>${a.note}</p>`, button(atlas(first, 'wildlife/' + a.id), 'Locate in atlas', 'MapPin') + save)}
 ${heading('Where to find it')}<div class="link-grid">${range
   .flatMap((r) => {
     const districts = (r.provinces || []).filter((p) => survey(r, p.id).includes(a))
     return districts.length
       ? districts.map((p) => mini(atlas(r, p.id + '/wildlife/' + a.id), p.title, r.name, landscape(r)))
       : [mini(atlas(r, 'wildlife/' + a.id), r.name, r.place, landscape(r))]
   })
   .join('')}</div>
 ${a.archive ? heading('Field notes') + '<article class="prose">' + (await animalNotes(a)) + '</article>' : ''}
 ${strip(
   'Also in ' + first.name,
   survey(first)
     .filter((b) => b !== a)
     .map(animalCard),
   '#animals/' + first.slug,
 )}</div>`
}
