import { house, wiki, castId, legacy, atlas, realmFor, animals } from './catalog.js'
import { esc, crumb, mini, arrow } from './ui.js'

const files = { timeline: 'Timeline', peoples: 'Empires-and-human-species', origins: 'Origins/README' }
const oldDocs = {
  Timeline: 'timeline',
  'Empires-and-human-species': 'peoples',
  'Origins/README': 'origins',
  'Bestiary/README': 'animals',
  README: 'library',
}
const housePages = ['kin', 'councils', 'years', 'Vara']
export function canonical(hash) {
  const [section, id, ...rest] = hash.replace(/^#/, '').split('/')
  if (!section) return 'home'
  if (section === 'map') return 'atlas'
  if (section === 'globe') return 'atlas/' + hash
  if (section === 'sunda') return 'atlas/tala/sunda'
  if (realmFor(section)) return 'atlas/' + realmFor(section).slug + (id ? '/' + id : '')
  if (section === 'atlas' && realmFor(id)) return ['atlas', realmFor(id).slug, ...rest].join('/')
  if (section === 'doc') {
    const file = [id, ...rest].join('/').replace(/\.md$/, '')
    if (Object.hasOwn(oldDocs, file)) return oldDocs[file]
    if (id === 'Bestiary' && rest[0]) return 'animal/' + rest[0].replace(/\.md$/, '')
  }
  if (section === 'characters' && id?.endsWith('.html')) {
    const name = id.slice(0, -5)
    if (name === 'index') return 'characters/aaren'
    return housePages.includes(name) ? 'house/' + name : 'character/' + castId(name)
  }
  return hash
}
function destination(link, file) {
  const url = new URL(link, new URL(file, location.href))
  if (!['https:', 'http:'].includes(url.protocol)) return '#library'
  if (url.origin !== location.origin) return url.href
  const path = url.pathname.slice(1)
  if (path.startsWith(house) && path.endsWith('.html'))
    return '#' + canonical('characters/' + path.slice(house.length))
  if (path.startsWith(wiki) && path.endsWith('.md'))
    return '#' + canonical('doc/' + path.slice(wiki.length, -3))
  if (path === 'chart.html') return url.hash === '#north-up' ? '#chart/north-up' : '#chart'
  if (['wiki.html', 'index.html', ''].includes(path))
    return '#' + canonical(url.hash.slice(1) || (path === 'wiki.html' ? 'library' : 'atlas'))
  return url.href
}
export function inline(line, file) {
  const token = /(!?)\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*|\*([^*]+)\*/g
  let out = '',
    start = 0
  for (const match of line.matchAll(token)) {
    const [, pic, t, path, bold, em] = match
    out += esc(line.slice(start, match.index))
    if (path) {
      const url = esc(destination(path, file))
      out += pic
        ? `<img src="${url}" alt="${esc(t)}">`
        : `<a href="${url}"${url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a>`
    } else out += bold ? '<strong>' + esc(bold) + '</strong>' : '<em>' + esc(em) + '</em>'
    start = match.index + match[0].length
  }
  return out + esc(line.slice(start))
}
export function markdown(text, file, cast = []) {
  let group = '',
    output = ''
  function setGroup(g) {
    if (g === group) return
    if (group) output += group === 'table' ? '</table></div>' : '</' + group + '>'
    if (g) output += g === 'table' ? '<div class="table-wrap"><table>' : '<' + g + '>'
    group = g
  }
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('|')) {
      if (/^\|[-:| ]+\|$/.test(line)) continue
      const tag = group === 'table' ? 'td' : 'th'
      setGroup('table')
      output +=
        '<tr>' +
        line
          .slice(1, -1)
          .split('|')
          .map((cell, i) => {
            let value = inline(cell.trim(), file)
            if (tag === 'td' && cast.length && (i === 0 || (i === 1 && cell.includes(' · ')))) {
              const name = cell
                .replaceAll('*', '')
                .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
                .split(' · ')[0]
                .trim()
                .replace(/^(King|Queen) /, '')
              const person = cast.find((c) => c.local === name)
              if (person)
                value = `<a class="table-person" href="#character/${person.id}"><img loading="lazy" src="${person.image}" alt="">${esc(
                  cell
                    .replaceAll('*', '')
                    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
                    .trim(),
                )}</a>`
            }
            return '<' + tag + '>' + value + '</' + tag + '>'
          })
          .join('') +
        '</tr>'
      continue
    }
    const list = /^\d+\. /.test(line) ? 'ol' : line.startsWith('- ') ? 'ul' : ''
    setGroup(list)
    if (!line.trim()) continue
    const heading = line.match(/^(#{1,3}) /)
    const tag = list ? 'li' : heading ? 'h' + heading[1].length : 'p'
    output += '<' + tag + '>' + inline(line.replace(/^(?:#{1,3}|\d+\.|-) /, ''), file) + '</' + tag + '>'
  }
  setGroup('')
  return output
}
async function read(path) {
  const res = await fetch(path)
  if (!res.ok) throw Error('Missing record')
  return res.text()
}
export async function household(name, profile = false) {
  if (!profile && !housePages.includes(name)) throw Error('Unknown page')
  const path = house + legacy(name) + '.html'
  const main = new DOMParser().parseFromString(await read(path), 'text/html').querySelector('main')
  if (profile) {
    main.querySelector('h1')?.remove()
    main.querySelector('.hero')?.remove()
  }
  for (const a of main.querySelectorAll('a[href]')) {
    a.setAttribute('href', destination(a.getAttribute('href'), path))
    if (a.host !== location.host) {
      a.target = '_blank'
      a.rel = 'noopener'
    }
  }
  for (const img of main.querySelectorAll('img')) img.src = destination(img.getAttribute('src'), path)
  return main.innerHTML
}
export async function animalNotes(animal) {
  if (!animal.archive) return ''
  const path = wiki + 'Bestiary/' + animal.id + '.md'
  return markdown(
    (await read(path))
      .split(/\n/)
      .filter((l) => !l.startsWith('# ') && !l.startsWith('!['))
      .join('\n'),
    path,
  )
}
export async function article(route, data) {
  const [section, sub] = route.split('/')
  const file = Object.hasOwn(files, section) ? files[section] : route.slice(4)
  const r = file.startsWith('Origins/') ? realmFor(file.slice(8).toLowerCase()) : null
  const body =
    section === 'house'
      ? await household(sub)
      : await (async () => {
          if (!/^(?:Origins\/)?[a-zA-Z-]+$/.test(file)) throw Error('Unknown page')
          const path = wiki + file + '.md'
          const raw = data.texts.get(file) ?? (await read(path))
          return markdown(raw, path, data.casts.get(r?.slug))
        })()
  const back = r ? ['#realm/' + r.slug, r.name] : ['#library', 'Library']
  return `<div class="wrap reading">${crumb([back, [null, r ? 'First court' : 'Article']])}
   <div class="paper-layout"><article class="prose">${body}</article>
   <div class="related"><h3>Explore further</h3>${r ? mini('#characters/' + r.slug, r.people, 'Character gallery', 'UserRound') + mini(atlas(r), r.seat, 'Visit ' + r.name, 'Globe2') : ''}
   ${mini('#origins', 'The first courts', 'Myths and sources', 'Crown')}${mini('#characters', 'Characters', 'All eleven realms', 'UserRound')}${mini('#animals', 'Bestiary', animals.length + ' animals', 'PawPrint')}${arrow('#library', 'All articles')}</div></div></div>`
}
