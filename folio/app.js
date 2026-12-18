import { feedback, play } from './feedback.js'
feedback(document)
import { loadCatalog, realmFor, fold, animalById } from './catalog.js'
import { icon, directory, mini, button, crumb, eyebrow } from './ui.js'
import { article, canonical } from './reader.js'
import { home, hero, tools, lands, library, realm, gallery, wireGallery, animal, character } from './views.js'

import { calendar, wireRecords } from './lives.js'

const $ = (s) => document.querySelector(s)
const menu = [
  ['home', 'Home'],
  ['atlas', 'Atlas'],
  ['tools', 'Tools'],
  ['realms', 'Realms'],
  ['characters', 'Characters'],
  ['calendar', 'Calendar'],
  ['animals', 'Bestiary'],
  ['library', 'Wiki'],
]
const nav = $('#main-nav'),
  root = $('#view'),
  modal = $('#finder')
nav.innerHTML = menu.map(([key, label]) => `<a href="#${key}">${label}</a>`).join('')
$('#open-menu').innerHTML = icon('Menu', 22)
$('#open-search').innerHTML = icon('Search', 19) + '<span>Search</span><kbd>⌘ K</kbd>'
$('#saved').innerHTML = icon('Bookmark', 21)
$('#close-search').innerHTML = icon('X')
$('#finder label i').innerHTML = icon('Search', 20)
const storageKey = 'world-p.favorites.v1'
let data,
  index,
  request = 0,
  slide = 0,
  active = '',
  saved = new Set()
try {
  saved = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]'))
} catch {}
function bookmarks() {
  $('#saved').classList.toggle('has-saved', saved.size > 0)
  $('#saved').title = saved.size ? `Saved · ${saved.size}` : 'Saved entries'
}
function saveBtn(url) {
  const on = saved.has(url)
  return `<button type="button" class="save round" aria-pressed="${on}" aria-label="${on ? 'Remove from saved' : 'Save entry'}" title="${on ? 'Remove from saved' : 'Save entry'}" data-save="${url}">${icon('Bookmark')}</button>`
}
bookmarks()
function menuState(open) {
  nav.classList.toggle('open', open)
  $('#open-menu').setAttribute('aria-expanded', String(open))
  $('#open-menu').innerHTML = icon(open ? 'X' : 'Menu', 22)
}
function savedView() {
  const entries = [...saved]
    .reverse()
    .map((key) => index.find((e) => e.url === key))
    .filter(Boolean)
  return `<div class="wrap page">${crumb([[null, 'Saved']])}${eyebrow('Your collection')}<h1>Saved entries</h1>
   ${entries.length ? '<div class="link-grid">' + entries.map((e) => '<div class="saved-entry">' + mini(e.url, e.title, e.sub, e.src) + saveBtn(e.url) + '</div>').join('') + '</div>' : '<p class="lead">Use the bookmark on a realm, character or animal to keep it here on this device.</p>' + button('#realms', 'Browse realms', 'Crown')}</div>`
}
function showResults() {
  const q = fold($('#search-field').value.trim())
  const matched = q
    ? index
        .filter((e) => q.split(/\s+/).every((word) => e.key.includes(word)))
        .sort((a, b) => rank(b) - rank(a))
    : ['#atlas', '#character/zuran', '#realm/suyin', '#animal/shirdal', '#origins'].map((key) =>
        index.find((e) => e.url === key),
      )
  function rank(e) {
    const name = fold(e.title)
    return name === q ? 3 : name.startsWith(q) ? 2 : name.includes(q) ? 1 : 0
  }
  $('#results').innerHTML =
    `<small>${q ? matched.length + ' results' : 'Start exploring'}</small>` +
    matched.map((e) => mini(e.url, e.title, e.sub, e.src)).join('') +
    (!matched.length ? '<p>Try a realm, ruler, animal or place name.</p>' : '')
  $('#results').scrollTop = 0
}
function search() {
  menuState(false)
  if (!index) return
  $('#search-field').value = ''
  showResults()
  modal.showModal()
  play('search')
  $('#search-field').focus()
}
$('#open-search').onclick = search
$('#close-search').onclick = () => modal.close()
$('#search-field').oninput = showResults
modal.addEventListener('cancel', () => play('close'))
modal.onclick = (e) => {
  if (e.target === modal) play('close')
  if (e.target === modal || e.target.closest('a')) modal.close()
}
modal.onkeydown = (e) => {
  const links = [...$('#results').querySelectorAll('a')]
  if (e.key === 'Enter' && e.target === $('#search-field') && links.length) {
    play('navigate')
    links[0].click()
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const i = links.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)
    if (i < 0) $('#search-field').focus()
    else links[i]?.focus()
  }
}
document.onkeydown = (e) => {
  if (
    (e.key === '/' && !e.target.matches('input,select,textarea')) ||
    ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')
  ) {
    e.preventDefault()
    if (!modal.open) search()
  }
  if (e.key === 'Escape') menuState(false)
}
document.addEventListener('click', (e) => {
  const target = e.target.closest('a,button')
  if (target?.id === 'open-menu') return menuState(!nav.classList.contains('open'))
  menuState(false)
  if (!target) return
  const { slide: next, pan, save } = target.dataset
  if (next !== undefined) {
    slide = Number(next)
    const group = $('.hero')
    group.innerHTML = hero(slide)
    setTitle('home')
    const selector = target.getAttribute('aria-label')
    if (e.detail === 0) group.querySelector('[aria-label="' + selector + '"]')?.focus({ preventScroll: true })
  }
  if (pan) {
    const row = target.closest('.shelf').querySelector('.rail')
    const step = row.children[1].offsetLeft - row.children[0].offsetLeft
    const end = row.scrollWidth - row.clientWidth
    let x = row.scrollLeft + Number(pan) * step * Math.max(1, Math.floor(row.clientWidth / step) - 1)
    if (+pan === 1 && row.scrollLeft >= end - 2) x = 0
    if (+pan === -1 && row.scrollLeft <= 2) x = end
    row.scrollTo({
      left: x,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  if (save) {
    if (saved.has(save)) saved.delete(save)
    else saved.add(save)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]))
    } catch {}
    bookmarks()
    if (active === 'saved') root.innerHTML = savedView()
    else target.outerHTML = saveBtn(save)
  }
  if (target.hash && target.hash === location.hash) {
    if (target.closest('.empty')) render()
    else scrollTo(0, 0)
  }
})
// Keep the GPU-heavy maps isolated. The parent owns browser history so
// pressing Back traverses a site, a district and its realm exactly once.
function mapView(section, path) {
  const frame = root.querySelector('iframe')
  const src =
    section === 'relay' ? 'relay/index.html' : section === 'instrument' ? 'instrument/index.html' : section === 'chart' ? 'chart.html' : 'atlas.html'
  if (frame?.dataset.map === src) frame.contentWindow.postMessage({ type: 'route', path }, location.origin)
  else {
    const next = document.createElement('iframe')
    next.title =
      section === 'relay' ? 'Signal towers of Vara' : section === 'instrument'
        ? 'The Sun Globe of Vara'
        : section === 'chart'
          ? 'Illustrated world map'
          : 'Interactive 3D atlas'
    next.dataset.map = src
    next.src = src + '#' + path
    root.replaceChildren(next)
    next.onload = () => {
      if (next.contentDocument) feedback(next.contentDocument)
      if (next.isConnected && !modal.open) next.focus({ preventScroll: true })
    }
  }
}
// Both page renders and atlas address messages pass through here.
function pageMusic(section, id, area) {
  const panel = document.querySelector('#score')
  if (!panel) return
  let realm
  if (['realm', 'atlas', 'chart', 'animals', 'characters'].includes(section)) {
    realm = realmFor(id === 'globe' ? area : id)
  } else if (section === 'character') {
    const person = data?.entries.get(id)
    realm = person?.accounts.find(a => a.realm.name === panel.dataset.theme)?.realm || person?.realm
  } else if (section === 'doc' && id === 'Origins') {
    realm = realmFor(area?.replace(/\.md$/, '').toLowerCase())
  } else if (section === 'house') realm = realmFor('aaren')
  const themes = {
    home: 'Overture', realms: 'Trinara', atlas: 'Trinara', chart: 'Trinara',
    characters: 'Coronation', calendar: 'Celebration', animals: 'Tala',
    animal: 'Tala', instrument: 'Intara', relay: 'Turan', timeline: 'Intrigue',
  }
  const theme = realm?.name || themes[section] || 'Peace'
  if (panel.dataset.theme === theme) return
  panel.dataset.theme = theme
  panel.dispatchEvent(new Event('themechange'))
}
function setTitle(route) {
  const [section, id, area] = route.split('/')
  pageMusic(section, id, area)
  const r = realmFor(id)
  const title =
    section === 'relay' ? 'Relays' : section === 'instrument'
      ? 'The Sun Globe'
      : section === 'chart'
        ? 'The world from Vara'
        : section === 'atlas'
          ? r
            ? (r.provinces?.find((p) => p.id === area)?.title || r.name) + ' · Atlas'
            : 'World atlas'
          : root.querySelector('h1')?.textContent
  document.title = section === 'library' ? title : (title || 'Home') + ' · The Whispering Flames'
}
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== root.querySelector('iframe')?.contentWindow) return
  if (e.data?.type === 'search') return search()
  if (e.data?.type !== 'address') return
  const route = active.split('/')[0] + (e.data.path ? '/' + e.data.path : '')
  if (route !== active) {
    history.pushState({ visited: true }, '', '#' + route)
    active = route
    setTitle(route)
  }
})
const scrollMemory = new Map()
history.scrollRestoration = 'manual'
async function render(restore = false) {
  const token = ++request
  const hash = location.hash.slice(1)
  const route = canonical(hash)
  // Mark visited history entries so an ordinary link always starts at the top.
  const normalize = (hash && hash !== route) || location.pathname.endsWith('/index.html')
  history.replaceState({ visited: true }, '', normalize ? './#' + route : location.href)
  if (active)
    scrollMemory.set(active, {
      y: scrollY,
      q: $('.filters input')?.value,
      tag: $('.tags [aria-pressed=true]')?.dataset.tag,
      rails: [...root.querySelectorAll('.rail')].map((n) => n.scrollLeft),
    })
  const memory = restore && scrollMemory.get(route)
  active = route
  if (modal.open) modal.close()
  menuState(false)
  const [section, id] = route.split('/')
  const map = section === 'relay' || section === 'atlas' || section === 'chart' || section === 'instrument'
  const key = map
    ? section === 'relay' || section === 'instrument'
      ? 'tools'
      : 'atlas'
    : {
        realm: 'realms',
        character: 'characters',
        animal: 'animals',
        origins: 'library',
        timeline: 'library',
        peoples: 'library',
        doc: 'library',
        house: 'library',
      }[section] || section
  for (const a of document.querySelectorAll('#main-nav a,#saved')) {
    if (a.hash === '#' + key) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  document.body.classList.toggle('map-view', map)
  if (map) {
    scrollTo(0, 0)
    mapView(section, route.split('/').slice(1).join('/'))
    setTitle(route)
    return
  }
  if (root.querySelector('iframe')) root.replaceChildren()
  try {
    data = await loadCatalog()
    if (token !== request) return
    if (!index) index = directory(data)
    let html
    switch (section) {
      case 'home':
        html = home(data, slide)
        break
      case 'tools':
        html = tools()
        break
      case 'realms':
        html = lands()
        break
      case 'realm':
        html = realm(realmFor(id), data, saveBtn('#' + route))
        break
      case 'calendar':
        html = calendar(data)
        break
      case 'library':
        html = library(data)
        break
      case 'characters':
      case 'animals':
        html = gallery(route, data)
        break
      case 'character':
        html = await character(data.entries.get(id), data, saveBtn('#' + route))
        break
      case 'animal':
        html = await animal(animalById.get(id), saveBtn('#' + route))
        break
      case 'saved':
        html = savedView()
        break
      case 'origins':
      case 'timeline':
      case 'peoples':
      case 'doc':
      case 'house':
        html = await article(route, data)
        break
      default:
        throw Error('Unknown page')
    }
    if (token !== request) return
    root.innerHTML = html
    wireRecords(root, data)
    if ($('.gallery')) {
      wireGallery($('.gallery'))
      if (memory?.q !== undefined) {
        $('.filters input').value = memory.q
        $('.tags [data-tag="' + memory.tag + '"]')?.click()
      }
    }
    for (const row of root.querySelectorAll('.rail')) {
      const update = () =>
        row.closest('.shelf').classList.toggle('fits', row.scrollWidth <= row.clientWidth + 1)
      update()
      new ResizeObserver((_, observer) => {
        if (row.isConnected) update()
        else observer.disconnect()
      }).observe(row)
    }
    setTitle(route)
    root.focus({ preventScroll: true })
    if (memory) root.querySelectorAll('.rail').forEach((el, i) => (el.scrollLeft = memory.rails[i] || 0))
    scrollTo(0, memory?.y || 0)
  } catch (error) {
    if (token !== request) return
    console.error(error)
    root.innerHTML =
      '<div class="wrap page"><h1>Page unavailable</h1><p>We couldn’t open this entry.</p>' +
      button('#home', 'Return home', 'Home') +
      '</div>'
  }
}
// A fast Back action may queue two hashchanges for the same final URL.
function navigate() {
  if ((location.hash.slice(1) || 'home') !== active) render(!!history.state?.visited)
}
addEventListener('popstate', navigate)
addEventListener('hashchange', navigate)
loadCatalog()
  .then((d) => {
    data = d
    index = directory(d)
  })
  .catch(() => {})
render()
