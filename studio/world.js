import { profile } from './figures.js'
export const categories = ['Terrain', 'Cities', 'Places', 'People', 'Animals', 'Nature', 'Paths', 'Lore']
export const templates = {
  Cities: [
    ['citadel', 'Citadel', '#237887', 1],
    ['village', 'Village', '#a54926', 1],
    ['camp', 'Encampment', '#c59151', 1],
  ],
  Places: [
    ['house', 'House', '#a24123', 1.65],
    ['tower', 'Watchtower', '#236c76', 1],
    ['temple', 'Great hall', '#247681', 1],
    ['ruins', 'Ancient ruins', '#c2ab84', 1],
    ['bridge', 'Bridge', '#d7bb8d', 1],
    ['boat', 'Sailboat', '#f6dfb4', 1],
    ['marker', 'Named place', '#d5aa64', 1],
  ],
  Nature: [
    ['grove', 'Forest', '#426923', 1],
    ['pine', 'Cypress', '#225234', 2.4],
    ['oak', 'Oak', '#678528', 2.8],
    ['rock', 'Boulder', '#8b795f', 2],
  ],
  People: [['person', 'New character', '#903828', 1]],
  Animals: [['giant-deer', 'New animal', '#986332', 1]],
  Paths: [
    ['road', 'Road', '#ebcb8f', 1],
    ['trail', 'Trail', '#bd854c', 0.48],
    ['route', 'Trade route', '#f2d578', 1.48],
  ],
}
export function item(category, model, name, x, z, extra = {}) {
  const [, label, color, scale] = templates[category].find((a) => a[0] === model) || templates[category][0]
  return {
    id: crypto.randomUUID(),
    category,
    model,
    name: name || label,
    x,
    z,
    color,
    scale,
    angle: 0,
    notes: '',
    ...extra,
  }
}
export function fresh() {
  const items = []
  function add(cat, model, name, x, z, angle, scale, notes, label = true, extra = {}) {
    items.push(item(cat, model, name, x, z, { angle, scale, notes, label, ...extra }))
  }
  add(
    'Cities',
    'citadel',
    'Fossara',
    -4,
    0,
    0.4,
    1.08,
    'A settlement named on the royal map of Trinara. The two council courts and the terraces above the lake are a draft interpretation.',
  )
  add(
    'Cities',
    'village',
    'Tovara',
    21,
    7,
    -0.09,
    0.92,
    'A settlement of Toma on the royal map. Farms lead down to the road across the water.',
  )
  add('Cities', 'village', 'Vardena', -22, -7, 0.45, 0.94, 'A village in Vada, named on the royal map.')
  add('Places', 'tower', 'Rift Watch', -15, 12, 0.19, 0.95, 'A draft lookout beside the west road.', false)
  add(
    'Places',
    'temple',
    'Highland Court',
    14,
    -17,
    0.45,
    0.94,
    'A proposed gathering place for the two councils of seven.',
  )
  add(
    'Places',
    'bridge',
    'The Crossing',
    6.55,
    10.94,
    -0.249,
    1,
    'A proposed stone causeway on the approach to Via Aksara.',
    false,
  )
  add(
    'Nature',
    'grove',
    'Edo',
    -23,
    15,
    0,
    1.14,
    'The mountain forest of Trinara. The limits of the forest are still open.',
  )
  add(
    'Places',
    'marker',
    'Fossa Magna',
    -0.5,
    20,
    0,
    1,
    'The great rift and central lake. Via Aksara branches from the lakeshore toward Aksara.',
  )
  add('Places', 'marker', 'Serrak', -25, -39, 0, 1, 'The mountains of western Arabia, east of Rava.', false)
  add('Places', 'ruins', 'Old pillars', 24, -27, 0.58, 1, 'A possible ruin above the valley.', false)
  for (const [x, z, a, s] of [
    [4.4, 17.4, 0.54, 1.13],
    [-6, 21, -0.5, 0.67],
    [6.5, 6, 0.1, 0.67],
    [11, 1, 0.28, 0.54],
    [0.6, 26, 0.1, 0.65],
  ]) {
    add('Places', 'boat', 'Lake sail', x, z, a, s, '', false)
  }
  for (const [name, points] of [
    [
      'Via Aksara',
      [
        [15.2, 13.2],
        [17.6, 12.7],
        [19.1, 10],
        [22, 9],
        [26, 10],
        [28, 14],
        [32, 17],
        [34, 23],
        [31, 32],
        [44, 41],
      ],
    ],
    [
      'West road',
      [
        [-2, 8.7],
        [-4.8, 11.4],
        [-8.2, 11.6],
        [-11.3, 9],
        [-16, 7],
        [-18, 4],
        [-20, 1],
        [-19, -4],
        [-22, -7],
        [-27, -10],
        [-28, -16],
        [-43, -20],
      ],
    ],
    [
      'Orchard road',
      [
        [-10, 9.6],
        [-13, 11.2],
        [-16, 15],
        [-21, 18],
        [-23, 21],
        [-21, 26],
        [-23, 31],
        [-30, 33],
      ],
    ],
    [
      'Court road',
      [
        [22, 10],
        [20, 5],
        [18, -1],
        [19, -6],
        [15, -10],
        [14, -17],
        [20, -24],
        [21, -31],
      ],
    ],
  ])
    add('Paths', 'road', name, ...points[0], 0, 1.16, '', false, { points })
  for (const [name, x, z, angle, scale, label] of [
    ['Zuran', -12.6, 11.3, 0.57, 0.99, true],
    ['Ormez', -5.8, 9, 0.6, 0.87, false],
    ['Ormen', 15.84, 14.4, -0.79, 0.9, false],
    ['Sepenta', 18.7, 9.5, -0.4, 0.84, false],
    ['Ashir', -22, -2, 0.7, 0.92, false],
    ['giant-deer', 17.2, 20.8, -1.03, 1.02, true],
    ['giant-deer', 19.1, 19.7, -1.34, 0.72, false],
    ['long-horned-buffalo', -26.2, 4, 1.2, 0.78, false],
    ['shirdal', -18.2, -10.2, 0.68, 1.04, false],
    ['woolly-mammoth', -19, 22.5, 0.89, 1.57, false],
    ['dire-wolf', 23, -4, -1.2, 0.88, false],
    ['saber-toothed-cat', -15, -22, 0.77, 0.81, false],
  ]) {
    const p = profile(name)
    add(p.category, p.model, p.name, x, z, angle, scale, '', label, p)
  }
  return { version: 1, regions: [], biome: 'valley', name: 'Trinara', year: '80,000 AF', items, marks: [] }
}

export const landscapes = {
  valley: 'Rift valley',
  coast: 'Island coast',
  glacier: 'Snowy highlands',
  dunes: 'Sand dunes',
  meadow: 'Rolling meadow',
  steppe:'Mammoth steppe',
  mesa:'Red mesas',
  flat: 'Flat land',
}

// Keep the active region at the root for compatibility with single-region saves.
export function switchRegion(world, index, added) {
  const { regions = [], planet, ...current } = world
  const others = regions.slice()
  const next = added || others.splice(index, 1)[0]
  return { ...next, ...(planet ? { planet } : {}), regions: [current, ...others] }
}
