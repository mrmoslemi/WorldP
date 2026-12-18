// Position a name along its feature in geographical coordinates. The two
// points allow the lettering to slide when a town or an arrow is in the way.
const indus = ['Indus', 68, 24, 71.8, 33]
const piska = ['Lake Piska', 5, 39, 29, 34]
const black = ['Black Lake', 28.5, 43.2, 41.2, 43.1]
const caspian = ['Caspian Lake', 50.5, 37.5, 50, 49]
const northern = ['Northern Lake', 78, 64.8, 126, 64.5]
const gibraltar = ['Gibraltar', -6.7, 33.6, -5.7, 38.2, 'ridge']
const astera = ['Astera River', 22, -33, 30, -17]
const toman = ['Toman', 33, 16, 31, 31]
const urals = ['Ural Mountains', 56, 55.7, 60, 65, 'ridge']
const amur = ['Amur', 118, 52.5, 141, 52]
const features = {
  aurelia: [
    gibraltar,
    ['Lake Rava', 34.8, 27, 40, 17.4],
    piska,
    ['Northern Desert', -14, 24, 27, 22, 'province'],
    toman,
  ],
  azer: [
    astera,
    ['Outer Isles', 52, -2, 64, -24, 'ridge'],
    ['Great Rift', 31, 12, 32, -23],
    ['Southern Cape', 12, -35, 31, -37, 'ridge'],
  ],
  tera: [
    black,
    caspian,
    ['Anatolia', 26.4, 39.6, 40.2, 39.4, 'province'],
    ['Indus', 69, 23, 73, 33],
    ['Zagros', 43, 36, 53.8, 28.6, 'ridge'],
    ['Lake Piska', 22, 34, 35.5, 33.5],
    ['Caucasus', 38, 44, 49, 43.2, 'ridge'],
    ['Royal Road', 28, 37.9, 43, 35.2, 'road'],
  ],
  glaciera: [
    gibraltar,
    black,
    caspian,
    ['Northern Ice', -5, 60, 37, 62, 'province'],
    urals,
    piska,
    ['Alps', 5, 46, 16.3, 47, 'ridge'],
    ['Danube', 12, 47, 30, 44],
  ],
  torun: [
    northern,
    caspian,
    urals,
    ['Mammoth Steppe', 55, 55, 103, 54, 'province'],
    ['Altai', 83, 47, 98, 51, 'ridge'],
  ],
  karsen: [
    northern,
    amur,
    ['Eastern Taiga', 114, 58.4, 155, 60, 'province'],
    ['Bering Ice', 146, 66, 168, 60, 'ridge'],
  ],
  suyin: [
    ['Himalayas', 75, 33.8, 97, 30.5, 'ridge'],
    ['Varsha', 66.8, 19.5, 73.2, 6.7, 'province'],
    ['Bay of Bengal', 82, 13.3, 96, 17],
    indus,
    ['Ganges', 77.8, 26.8, 90, 25.8],
    ['Eastern Sea', 121, 24, 136, 30],
  ],
  sahul: [
    ['Sunda Shelf', 98, 8.6, 121, 9.5, 'province'],
    ['Salt Mirror', 135.5, -24, 138.9, -27.7],
    ['Red Hills', 119, -21.2, 133.6, -22.3, 'ridge'],
    ['Ice Coast', 132, -36, 152, -40, 'province'],
    ['Southern Passage', 111, -10.7, 132, -9.4],
    ['Coral Sea', 149, -15, 161, -26],
  ],
  nareth: [
    ['Laurentide Ice', -110, 55, -62, 56, 'province'],
    ['Cordilleran Ice', -141, 61, -122, 49, 'ridge'],
    ['Rocky Mountains', -131, 55, -106, 30, 'ridge'],
    ['Twin Lakes', -89, 44.8, -80, 43.7],
    ['Mississippi', -94, 42, -90, 26],
    ['Gulf of Mexico', -97, 23, -81, 23],
  ],
  oraya: [
    ['Southern Ice', -75, -48, -55, -49, 'province'],
    ['Polar Bridge', -72, -54, -61, -62, 'ridge'],
    ['High Lanterns', -84, -7, -75, -34, 'ridge'],
    ['Cold Steppe', -64, -36, -52, -31, 'ridge'],
    ['Amazon', -71, -5, -47, -3],
    ['Atlantic Ocean', -53, -35, -35, -16],
  ],
  silva: [
    ['Salina', -10, 6, 9, 6.7],
    ['Gulf of Guinea', -10, 1, 7, -2],
  ],
}

export function geographicNames(map, realm, project) {
  const screen = (x, z) => {
    const p = map.project(x, z)
    return project({ x: p.x, y: Math.max(0, map.reliefHeight[map.at(p.x, p.z)] || 0), z: p.z })
  }
  return (features[realm.id] || []).map(([name, x, z, x1, z1, kind = 'water']) => ({
    name,
    kind,
    a: screen(x, z),
    b: screen(x1, z1),
  }))
}

export function letterMap(annotations, occupied, right, bottom) {
  const svg = document.getElementById('lettering')
  let visible = 0
  annotations.forEach(({ name, kind, a, b }) => {
    const caps = kind === 'province'
    const half = name.length * (caps ? 7.4 : 4.81) + 7
    if (a.x > b.x) [a, b] = [b, a]
    const dx = b.x - a.x,
      dy = b.y - a.y
    const length = Math.hypot(dx, dy)
    if (length < half * (caps ? 0.98 : 1.35)) return
    const angle = Math.atan2(dy, dx)
    const w = half * Math.cos(angle) + 13,
      h = half * Math.abs(Math.sin(angle)) + 13
    for (const t of [0.5, 0.36, 0.64, 0.22, 0.78]) {
      const x = a.x + dx * t,
        y = a.y + dy * t
      if (x - w < 8 || x + w > right || y - h < 84 || y + h > bottom - 6) continue
      if (occupied.some(([l, r, top, bot]) => x + w > l && x - w < r && y + h > top && y - h < bot)) continue
      // Preserve text-on-path layouts while zooming. Only the group
      // transform changes for labels that remain in view.
      let group = svg.children[visible]
      if (!group) {
        const id = 'feature' + visible
        group = document.createElementNS(svg.namespaceURI, 'g')
        group.innerHTML = `<path id="${id}" d="M -155 25 Q 0 -19 155 25" fill="none" stroke="none"/><text><textPath startOffset="50%" href="#${id}"></textPath></text>`
        svg.append(group)
      }
      visible++
      const text = group.lastElementChild
      const caption = caps ? name.toUpperCase() : name
      if (text.textContent !== caption) text.firstElementChild.textContent = caption
      if (text.getAttribute('class') !== kind) text.setAttribute('class', kind)
      group.setAttribute('transform', `translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})`)
      occupied.push([x - w, x + w, y - h, y + h])
      break
    }
  })
  while (svg.childElementCount > visible) svg.lastElementChild.remove()
}

// Shared lakes and ranges occur in multiple regional lists. Place one label
// per name on the sphere and skip segments that continue behind the horizon.
const globeFeatures = [
  ...new Map(
    [
      ...Object.values(features).flat(),
      ['Western Ocean', -53, 21, -24, 18],
      ['Eastern Ocean', 141, 23, 176, 21],
      ['Southern Ocean', 67, -33, 105, -32],
      ['Great Ice', -56, 76, 15, 76, 'province'],
    ].map((f) => [f[0], f]),
  ).values(),
]
const rivers = new Set([
  'Indus',
  'Danube',
  'Ganges',
  'Amazon',
  'Mississippi',
  'Amur',
  'Toman',
  'Astera River',
  'Salina',
])
export function globeNames(screen, zoom, layers = {}) {
  if (zoom < 1.43) return []
  const notes = []
  for (const [name, x, z, x1, z1, kind = 'water'] of globeFeatures) {
    if (layers.rivers === false && rivers.has(name)) continue
    if ((zoom < 2.3 || layers.mountains === false) && kind === 'ridge') continue
    if ((zoom < 3.2 || layers.roads === false) && kind === 'road') continue
    const a = screen(x, z),
      b = screen(x1, z1)
    if (a && b) notes.push({ name, kind, a, b })
  }
  return notes
}
