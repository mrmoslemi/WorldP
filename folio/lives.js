import { esc } from './ui.js'
import { atlas } from './catalog.js'

// House-of-Zuran/years.html, ages reached during each AF year.
export const births = new Map(
  Object.entries({
    zuran: 79863,
    armez: 79898,
    armen: 79898,
    voman: 79901,
    ashah: 79902,
    savar: 79903,
    sepenta: 79904,
    akoman: 79905,
    jahi: 79906,
    hourva: 79908,
    indar: 79909,
    shater: 79911,
    zirik: 79912,
    tairev: 79915,
    amera: 79917,
    tormat: 79919,
    ashir: 79943,
    eeshma: 79944,
    mita: 79945,
    sosha: 79947,
    rosha: 79949,
    dina: 79951,
    atar: 79954,
  }),
)

const af = (y) => Number(y).toLocaleString('en-US') + ' AF'
const key = (id) => 'first-age.life.1.' + id
function read(id) {
  try {
    return JSON.parse(localStorage.getItem(key(id))) || {}
  } catch {
    return {}
  }
}
const twins = 'armen armez',
  children = 'ashir mita sosha rosha dina atar'
// Recognized households only. Private parentage stays in the archive.
const houses = [
  ['zuran', twins],
  ['armez sepenta', children],
  ['iset osir', 'horu'],
  ['osan', 'obi olun'],
  ['in', 'hwan'],
]
const traditions = [
  ['atum', 'shu tefna'],
  ['shu tefna', 'geb nuta'],
  ['geb nuta', 'osir iset set nefa'],
  ['styra', 'zelo nika krato bia'],
  ['zeon', 'thena'],
  ['papa rangi', 'tane tawhi taroa rongo haumi tu'],
  ['taroa', 'punga'],
  ['punga', 'ika wehi'],
  ['kashi chima', 'zipa kabra'],
  ['muka', 'huna balan', 'Grandparents', 'Grandchildren'],
]
const ties = [
  ['Spouses', 'armez sepenta', 'armen jahi', 'iset osir'],
  ['Twins', twins],
  ['Siblings', 'iset set'],
  [
    'Council counterparts',
    'voman akoman',
    'ashah indar',
    'shater savar',
    'sepenta tormat',
    'hourva tairev',
    'amera zirik',
  ],
  ['At the gate', 'yama urva karsha'],
  ['Disputed verdict', 'sosha eeshma'],
  ['Rival claimants', 'horu set'],
  ['First assembly', 'varun mita arya baga daksha ansha'],
  ['Lake dispute', 'indar vitra'],
  ['Weather lords', 'pung usa unsa'],
  ['Sky repairs', 'nuwa ao heilong ying'],
  ['Creation council', 'tepe kuma hura chipi rasha'],
  ['Source siblings', 'hera zeon hesta demer hades posan', 'killa intan'],
  ['Source twins', 'huna balan'],
  ['Source spouses', 'hera zeon', 'killa intan', 'kashi chima'],
  ['Paired rulers', 'nuwa fushi'],
]
const kinds = [
  'Parent',
  'Child',
  'Sibling',
  'Spouse',
  'Partner',
  'Ally',
  'Rival',
  'Friend',
  'Mentor',
  'Student',
]
function connections(data) {
  return data.characters.flatMap(({ id }) => (read(id).links || []).map(([kind, to]) => [id, kind, to]))
}
function family(c, data) {
  const has = (s) => s.split(' ').includes(c.id)
  const faces = (s) =>
    s
      .split(' ')
      .map((id) => data.entries.get(id))
      .map(
        (p) =>
          `<a href="#character/${p.id}" ${p.id === c.id ? 'aria-current="page"' : ''}><img src="${p.image}" alt="">${p.name}</a>`,
      )
      .join('')
  function branch([parents, kids, up = 'Parents', down = 'Children']) {
    return `<div class="branch"><small>${up}</small><div>${faces(parents)}</div><small>${down}</small><div>${faces(kids)}</div></div>`
  }
  const trees = (list) =>
    list
      .filter(([a, b]) => has(a) || has(b))
      .map(branch)
      .join('')
  const personal = [],
    extra = []
  for (const [from, kind, to] of connections(data)) {
    if (from !== c.id && to !== c.id) continue
    if (kind === 'Parent') extra.push([to, from])
    else if (kind === 'Child') extra.push([from, to])
    else
      personal.push([
        from === c.id ? kind : { Mentor: 'Student', Student: 'Mentor' }[kind] || kind,
        from + ' ' + to,
      ])
  }
  const kin = trees([...houses, ...extra]),
    source = trees(traditions)
  const links = [...ties, ...personal]
    .map(([label, ...sets]) =>
      sets
        .filter(has)
        .map(
          (s) =>
            `<div class="tie"><small>${label}</small>${faces(
              s
                .split(' ')
                .filter((id) => id !== c.id)
                .join(' '),
            )}</div>`,
        )
        .join(''),
    )
    .join('')
  return `<section><h2>Family tree</h2>${kin || '<p>Story parentage is open.</p>'}
 ${source ? '<h3>Source tradition</h3>' + source : ''}
 <h3>Relations</h3>${links || '<p>Individual ties remain open.</p>'}
 ${c.accounts.map(({ realm: r }) => `<p><a href="#characters/${r.slug}">${r.name} court</a> · <a href="${atlas(r)}">Realm map</a> · <a href="#atlas/globe/seat/${r.slug}">${r.seat} on globe</a></p>`).join('')}
 <a href="#chart">World map from Vara ↗</a></section>`
}
const anchors = [
  [1, 'Fire Calendar begins'],
  [79963, 'House of Zuran portrait'],
  [80000, 'Book 1 map'],
]
function life(c) {
  const record = read(c.id),
    born = births.get(c.id) || record.born
  const events = [...(record.events || [])]
  if (born) events.push([born, 'Born'])
  if (record.death) events.push([record.death, 'Death'])
  return { ...record, born, events: events.sort((a, b) => a[0] - b[0]) }
}
function line(y, t, born) {
  return `<div class="year-line"><b>${af(y)}</b><span>${t}</span><small>${born ? 'Age ' + (y - born) : ''}</small></div>`
}
function field(name, label, value = '', min = 1, step = 1) {
  return `<label>${label}<input type="number" min="${min}" step="${step}" name="${name}" value="${value}" max="200001"></label>`
}
function journal(c, data) {
  const { born, death, events, measures = [] } = life(c)
  const dated = events.slice()
  if (births.has(c.id)) dated.push(...anchors.slice(1).filter(([y]) => !death || y <= death))
  for (const [parents, kids] of houses)
    if (parents.split(' ').includes(c.id))
      for (const child of kids.split(' ')) {
        const year = births.get(child)
        if (year && (!death || year <= death))
          dated.push([year, 'Birth of ' + child[0].toUpperCase() + child.slice(1)])
      }
  return `<h2>Life record</h2><p>Born · ${born ? af(born) : 'Open'} &nbsp; Death · ${death ? af(death) : c.id === 'osir' ? 'Before the first flood of Iset’s regency, year open' : 'Undecided'}</p>
 ${dated
   .sort((a, b) => a[0] - b[0])
   .map(([y, t]) => line(y, esc(t), born))
   .join('')}
 <p><a href="#calendar">Fire Calendar ↗</a></p>
 <h3>Height & weight</h3>
 ${measures.length ? measures.map(([age, h, w]) => `<div class="year-line"><b>Age ${age}</b><span>${h ? h + ' cm' : '—'} · ${w ? w + ' kg' : '—'}</span><small>${born ? af(born + age) : ''}</small></div>`).join('') : '<p>No measurements recorded.</p>'}
 <details><summary>Edit life record</summary><p>Saved in this browser. Dates use AF years. Enter the same age to update a measurement.</p>
 <form>${births.has(c.id) ? '' : field('born', 'Birth AF', born)}${field('death', 'Death AF', death)}
 <fieldset><legend>Add life event</legend>${field('year', 'Year AF')}<label>Event<input name="event" maxlength="180"></label></fieldset>
 <fieldset><legend>Measurements</legend>${field('age', 'Age', '', 0)}${field('height', 'Height (cm)', '', 0.1, 0.1)}${field('weight', 'Weight (kg)', '', 0.1, 0.1)}</fieldset>
 <fieldset><legend>Add a relation to ${c.name}</legend>
 <label>Role<select name="kind">${kinds.map((k) => `<option>${k}</option>`).join('')}</select></label>
 <label>Character<select name="person"><option value="">Choose someone</option>${data.characters
   .filter((p) => p.id !== c.id)
   .sort((a, b) => a.name.localeCompare(b.name))
   .map((p) => `<option value="${p.id}">${p.name} · ${p.realm.name}</option>`)
   .join('')}</select></label>
 </fieldset>
 ${(read(c.id).links || []).map(([kind, id], i) => `<label class="remove"><input type="checkbox" name="links${i}"> Remove ${kind} · ${data.entries.get(id).name}</label>`).join('')}
 ${['events', 'measures'].map((k) => (read(c.id)[k] || []).map(([v, ...rest], i) => `<label class="remove"><input type="checkbox" name="${k}${i}"> Remove ${k === 'events' ? af(v) : 'age ' + v} · ${esc(rest.join(' / '))}</label>`).join('')).join('')}
 <button class="btn primary">Save record</button><output role="alert"></output></form></details>`
}
export function dossier(c, data) {
  return `<div class="lives"><section data-life="${c.id}">${journal(c, data)}</section>${family(c, data)}</div>`
}

function ages(data, y) {
  return (
    `<p>${af(y)} · ${(200001 - y).toLocaleString('en-US')} years ago</p>` +
    data.characters
      .map((c) => [c, life(c)])
      .filter(([, r]) => r.born)
      .sort((a, b) => a[1].born - b[1].born)
      .map(
        ([c, { born, death }]) =>
          `<a class="year-line" href="#character/${c.id}"><b>${c.name}</b><span>Born ${af(born)}</span><small>${y < born ? 'Before birth' : death && y > death ? 'Deceased' : 'Age ' + (y - born)}</small></a>`,
      )
      .join('')
  )
}
export function calendar(data) {
  const rows = anchors.map(([y, t]) => [y, t])
  for (const c of data.characters) {
    const r = life(c)
    for (const [y, t] of r.events)
      rows.push([y, `<a href="#character/${c.id}">${c.name}</a> · ${esc(t)}`, r.born])
  }
  return `<div class="wrap page"><small>Prehistoric chronology</small><h1>Fire Calendar</h1>
 <p class="lead">Year 1 AF marks 200,000 years ago. The family portrait precedes the Book 1 map by 37 years. Ages show years reached during each year.</p>
 <div class="lives"><section><h2>Age by year</h2><form id="age-form">${field('year', 'Fire year (AF)', 80000)}<button class="btn primary">Show ages</button></form>
 <p>${anchors
   .slice(1)
   .map(([y, t]) => `<button data-epoch="${y}">${t}</button>`)
   .join(' · ')}</p>
 <div id="ages">${ages(data, 80000)}</div></section>
 <section><h2>Chronicle</h2><p><a href="#timeline">World timeline</a> · <a href="#house/years">Original records</a></p>
 ${rows
   .sort((a, b) => a[0] - b[0])
   .map((row) => line(...row))
   .join('')}</section></div></div>`
}
export function updateRecord(id, f) {
  const r = read(id),
    born = births.get(id) || Number(f.get('born')),
    death = Number(f.get('death')),
    year = Number(f.get('year')),
    event = f.get('event').trim()
  const age = f.get('age'),
    h = Number(f.get('height')),
    w = Number(f.get('weight'))
  const keep = (k) => (r[k] || []).filter((_, i) => !f.has(k + i))
  const links = keep('links'),
    person = f.get('person'),
    kind = f.get('kind')
  if (person && !links.some(([k, p]) => k === kind && p === person)) links.push([kind, person])
  const events = keep('events'),
    measures = keep('measures')
  if (Boolean(year) !== Boolean(event)) throw Error('Include both a year and an event.')
  if (year) events.push([year, event])
  if ((age !== '') !== Boolean(h || w)) throw Error('Include an age and at least one measurement.')
  if (age !== '') {
    const old = measures.find((m) => m[0] === Number(age))
    if (old) {
      old[1] = h || old[1]
      old[2] = w || old[2]
    } else measures.push([Number(age), h, w])
  }
  if (
    (death && death < born) ||
    events.some(([y]) => y < born || (death && y > death)) ||
    (born && death && measures.some(([a]) => born + a > death))
  )
    throw Error('Check the dates. Events and measurements must fall within this lifetime.')
  localStorage.setItem(
    key(id),
    JSON.stringify({
      links,
      born: born || undefined,
      death: death || undefined,
      events,
      measures: measures.sort((a, b) => a[0] - b[0]),
    }),
  )
}
export function wireRecords(root, data) {
  const panel = root.querySelector('[data-life]')
  if (panel)
    panel.onsubmit = (e) => {
      e.preventDefault()
      const c = data.entries.get(panel.dataset.life)
      try {
        updateRecord(c.id, new FormData(e.target))
      } catch (err) {
        e.target.querySelector('output').textContent = err.message
        return
      }
      panel.parentElement.outerHTML = dossier(c, data)
      wireRecords(root, data)
      root.querySelector('[data-life] summary').focus()
    }
  const form = root.querySelector('#age-form')
  if (form) {
    const input = form.elements.year
    input.required = true
    form.onsubmit = (e) => {
      e.preventDefault()
      root.querySelector('#ages').innerHTML = ages(data, Number(input.value))
    }
    for (const b of root.querySelectorAll('[data-epoch]'))
      b.onclick = () => {
        input.value = b.dataset.epoch
        form.requestSubmit()
      }
  }
}
