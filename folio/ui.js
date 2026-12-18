import { icons } from '../studio/vendor/icons.js'
import { realms, portrait, landscape, atlas, origin, site, wildRealms, fold, animals } from './catalog.js'
const extra = {
  Bookmark: '<path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z"/>',
  Menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  Back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  Star: '<path d="m12 1 2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5Z" fill="currentColor"/>',
}
export const icon = (name, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[name] || extra[name]}</svg>`
const signs = {
  aaren:
    '<path d="M21 5c0 11-11 11-9 22-4-3-4-9-3-13-10 16 2 22 11 22 15 0 18-14 8-24 0 5-2 8-4 9 2-6 0-13-3-16Z"/><path d="M20 19c0 5-6 7-5 12q5 7 10 0c1-5-3-8-5-12Z"/>',
  turan:
    '<circle cx="20" cy="20" r="7"/><path d="M7 6c-4 15 1 24 13 29C32 30 37 21 33 6q0 17-13 25Q7 24 7 6Zm13 0v4m-7-2 2 3m12-3-2 3"/>',
  kemet:
    '<circle cx="20" cy="12" r="6"/><path d="M4 13q16 12 32 0L32 29l-10 5V21h-4v13L8 29Zm5 6 2 8 4 2-1-8m17-2-2 8-4 2 1-8"/>',
  alba: '<path d="M5 15 20 6l15 9H5Zm4 4v10m7-10v10m8-10v10m7-10v10M6 30h28M4 34h32M20 10v2"/>',
  suyin: '<path d="M20 4v6M7 30c6-6 0-17 13-20 13 3 7 14 13 20ZM12 25h16M18 33q2 5 4 0M16 17l4-3 4 3-4 4z"/>',
  tala: '<path d="M4 26q14 5 32-1l-5 7H10ZM18 22 11 5q16 4 19 15ZM8 11l6 12M4 35q7 2 16 0 8 2 16 0"/>',
  itza: '<path d="M4 33v-6h5v-6h5v-6h12v6h5v6h5v6ZM17 33l2-14h2l2 14M20 4v6m-7-3 2 4m12-4-2 4M8 11l3 2m21-2-3 2"/>',
  intara: '<path d="M28 7a15 15 0 1 0 6 20A15 15 0 0 1 28 7ZM28 14l2 4 4 2-4 1-2 4-2-4-4-1 4-2Z"/>',
  edo: '<path d="m5 17 7-9 12-3 10 9v11l-9 8-12-1-6-7 1-8 9-6 10 2 3 8-7 7-8-2-2-6 6-5 5 2 1 5-5 2-2-4"/>',
  gora: '<path d="m6 22 8 8h12l8-8M20 4l-6 14 6 11 6-11ZM7 9l4 15m22-15-4 15M20 8v17M11 34h18"/>',
  aksara:
    '<path d="m20 4 4 12 12 4-12 4-4 12-4-12-12-4 12-4ZM10 10l4 4m16-4-4 4M10 30l4-4m16 4-4-4"/><circle cx="20" cy="20" r="2"/>',
}
export const sigil = (r) =>
  `<svg class="sigil" viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${signs[r.slug]}</svg>`
export const esc = (t) =>
  String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const img = (src, alt = '', loading = 'lazy') =>
  `<img src="${src}" alt="${esc(alt)}" loading="${loading}" decoding="async">`
export const button = (href, text, symbol, cls = 'primary') =>
  `<a href="${href}" class="btn ${cls}">${icon(symbol, 19)}${text}</a>`
export const arrow = (href, label) => `<a href="${href}" class="more">${label} ${icon('ArrowRight', 17)}</a>`
export const crumb = (items) =>
  '<nav class="crumbs" aria-label="Breadcrumb"><a href="#home">Home</a>' +
  items
    .map(
      ([href, t]) =>
        icon('ChevronRight', 13) + (href ? `<a href="${href}">${esc(t)}</a>` : `<span>${esc(t)}</span>`),
    )
    .join('') +
  '</nav>'
export const star = '<i class="star"></i>'
export const eyebrow = (text) => `<div class="eyebrow">${star}${text}</div>`
export const heading = (name, action = '') =>
  `<div class="section-title"><h2>${name}</h2><i></i>${action}</div>`
export const realmCard = (r) =>
  `<a class="realm-card" href="#realm/${r.slug}">${img(landscape(r))}<div class="stamp">${sigil(r)}</div><div><h3>${r.name}</h3><span>${r.people}</span></div></a>`
export const portraitCard = (c) =>
  `<a class="art-card" href="#character/${c.id}">${img(c.image)}<div>${c.crown ? icon('Crown', 18) : ''}<h3>${c.local}</h3><span>${c.realm.name} · ${c.crown ? c.realm.ruler.split(' ')[0] : c.title}</span></div></a>`
export const animalCard = (a) =>
  `<a class="art-card beast" href="#animal/${a.id}">${img(a.image)}<div><h3>${a.name}</h3><span>${a.habitat}</span></div></a>`
export const mini = (href, title, sub, src) =>
  `<a class="mini" href="${href}">${src.includes('.') ? img(src) : icon(src, 23)}<div><strong>${esc(title)}</strong><small>${esc(sub)}</small></div>${icon('ChevronRight', 16)}</a>`
export function strip(label, cards, href, kind = '') {
  return `<section class="shelf ${kind}">${heading(label, arrow(href, 'View all') + `<div class="paddles"><button data-pan="-1" aria-label="Previous ${label}">${icon('ChevronLeft')}</button><button data-pan="1" aria-label="Next ${label}">${icon('ChevronRight')}</button></div>`)}<div class="rail">${cards.join('')}</div></section>`
}
export const grid = (cards, more = '') => '<div class="grid ' + more + '">' + cards.join('') + '</div>'
export const sunGlobe = ['instrument', 'The Sun Globe', 'A navigator’s instrument and maker’s book', 'folio/art/tools/sun.jpg']
export const relays = [
  ['relay/village', 'Village relay', '4 on duty · Up to 2 km per hop', 'folio/art/tools/village.jpg'],
  ['relay', 'Provincial relay', '8 on duty · Up to 6 km per hop', 'folio/art/tools/provincial.jpg'],
  ['relay/royal', 'Royal relay', '12 on duty · Up to 12 km per hop', 'folio/art/tools/royal.jpg'],
]
export const reading = [
  ['origins', 'The first courts', 'Myths, families and sources', 'Crown'],
  ['timeline', 'Fire Calendar', 'From the first flame to the ice', 'CalendarDays'],
  ['peoples', 'Peoples and lineages', 'The eleven lineages and their lands', 'UserRound'],
  [
    'doc/Realm-cultures-draft',
    'Customs of the courts',
    'The emblems, laws and rituals of each people',
    'Sun',
  ],
  ['doc/Geography', 'Geography', 'Trinara, mountains and waters', 'Mountain'],
  ['doc/Regions', 'Regions', 'Territories, routes and borders', 'MapPin'],
  ['doc/Peoples-and-voyages', 'Peoples and voyages', 'The first journeys between lands', 'Sailboat'],
  ['doc/Names', 'Gazetteer', 'Names of the world', 'ListTree'],
  ['house/kin', 'House of Zuran', 'The family and its descendants', 'Crown'],
  ['house/councils', 'Two councils of seven', 'The voices behind the seals', 'BookOpen'],
  ['house/years', 'Aren chronology', 'Births, ages and dates', 'CalendarDays'],
  ['house/Vara', 'Vara in winter', 'The shelter and the great winter', 'MountainSnow'],
  sunGlobe,
  ['doc/Cartography', 'The world from Vara', 'Five views of the atlas and its sources', 'Map'],
  ['doc/Sources', 'Source notes', 'Research and open questions', 'NotebookPen'],
]
export function directory(data) {
  const links = []
  add("#calendar", "Prehistoric Fire Calendar", "Births and life events · AF", "ListTree")
  function add(url, title, sub, src, keywords = '') {
    links.push({ url, title, sub, src, key: fold([title, sub, keywords].join(' ')) })
  }
  for (const r of realms) {
    add(
      '#realm/' + r.slug,
      r.name,
      r.people + ' · ' + r.ruler,
      landscape(r),
      r.culture + ' ' + r.id + ' ' + r.epithet + ' ' + r.species + ' ' + r.house,
    )
    add(origin(r), r.epithet, r.name + ' · Traditions', portrait(r.sovereign), r.culture)
  }
  for (const c of data.characters)
    add(
      '#character/' + c.id,
      c.name,
      c.realm.name + ' · ' + c.title,
      c.image,
      c.accounts
        .map((a) =>
          [
            a.local,
            a.source,
            a.realm.culture,
            a.realm.people,
            a.realm.name,
            a.crown ? a.realm.ruler : '',
          ].join(' '),
        )
        .join(' '),
    )
  for (const a of animals)
    add(
      '#animal/' + a.id,
      a.name,
      a.habitat + ' · Bestiary',
      a.image,
      wildRealms(a)
        .map((r) => r.name)
        .join(' '),
    )
  for (const r of realms) {
    for (const p of r.places)
      add(site(r, p), p.name, r.name + ' · ' + (p.kind === 'palace' ? r.palace : p.kind), 'MapPin')
    for (const p of r.provinces || []) add(atlas(r, p.id), p.title, r.name + ' · District', 'Mountain')
  }
  for (const [path, t, sub, i] of [...reading, ...relays]) add('#' + path, t, sub, i)
  add('#tools', 'Tools', 'Signal relays and the Sun Globe', 'Compass')
  add('#atlas', '3D atlas', 'Explore the globe', 'Globe2')
  add('#chart', 'The world from Vara', 'Illustrated map', 'Map')
  return links
}
