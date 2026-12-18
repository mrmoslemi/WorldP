// Miniatures for the enlarged field guide. Coordinates face +Z, as do
// the older study models. Each silhouette is baked into the regional batch.
import { figure } from './figures.js'
import { tone } from './mesh.js'
const black = 0x241d19,
  ivory = 0xffefca,
  amber = 0xe29946
const herds = {
  'ridge-ibex': ['goat', 0x94613c],
  'sun-oryx': ['goat', ivory],
  'moon-llama': ['llama', ivory],
  'steppe-horse': ['horse', 0xc68642],
  'striped-ass': ['horse', 0xb99c7b],
  'bronze-bison': ['ox', 0x814828],
  aurochs: ['ox', 0x453731],
  'musk-ox': ['ox', 0x523d2d],
  'forest-boar': ['boar', 0x51331f],
}
export const soaring = new Set(['shirdal', 'reef-skimmer', 'cliff-eagle', 'high-condor', 'savarin'])
const birds = {
  'gold-ibis': [ivory, 0xd78d22],
  'crown-crane': [0x778389, 0xeca82d],
  'vermilion-crane': [ivory, 0xca3622],
  thunderbird: [0x83563a, amber],
}
const models = {
  'ash-lynx': ['cat', 0xc2b7a9],
  'river-jaguar': ['cat', 0xdf9221],
  'mist-leopard': ['cat', 0xd89931],
  'dawn-tiger': ['cat', 0xe57521],
  'cave-lion': ['cat', 0xc09860],
  'cave-bear': ['short-faced-bear', 0x654028],
  'white-elk': ['giant-deer', 0xf3efe4],
  'jade-stag': ['giant-deer', 0x9d5425],
  'fire-fox': ['dire-wolf', 0xdc5324],
  'cliff-eagle': ['shirdal', 0x57391e],
  'high-condor': ['shirdal', 0x211f25],
  'reef-skimmer': ['shirdal', 0x171f26],
  'forest-elephant': ['woolly-mammoth', 0x767061],
}
function ungulate(b, id) {
  const [type, c] = herds[id],
    ox = type === 'ox',
    boar = type === 'boar',
    llama = type === 'llama'
  const y = boar ? 0.64 : 1.04,
    w = ox ? 0.59 : boar ? 0.45 : 0.365,
    h = llama ? 2.36 : ox || boar ? y + 0.02 : 1.7
  b.oval(0, y, 0, w, w * 1.13, 1, c)
  if (ox) b.oval(0, y + 0.23, 0.49, 0.59, 0.63, 0.69, tone(c, 0.87))
  b.line([0, y, 0.55], [0, h, 0.95], w * 0.81, c, 0.71)
  b.oval(0, h, 1, w * 0.89, w * 0.84, 0.44, c)
  b.oval(0, h - 0.14, 1.31, w * 0.66, w * 0.51, 0.32, tone(c, 1.26), [0.28, 0, 0])
  b.oval(0, h - 0.2, 1.56, w * 0.52, 0.107, 0.116, black)
  for (const s of [-1, 1]) {
    b.oval(s * w * 0.65, h + 0.058, 1.26, 0.051, 0.056, 0.055, black)
    b.oval(s * w * 0.72, h + w * 0.83, 1, 0.076, 0.154, 0.075, c, [0, 0, -s * 0.44])
    for (const z of [-0.61, 0.62]) {
      const x = s * w * 0.57
      b.oval(x, y * 0.69, z, 0.126, y * 0.4, 0.195, c)
      b.line([x, y * 0.61, z], [x, 0.087, z + 0.04], ox ? 0.114 : 0.078, tone(c, 0.8), 0.64)
      b.oval(x, 0.072, z + 0.075, 0.097, 0.083, 0.127, black)
      if (id === 'striped-ass')
        for (let j = 0; j < 4; j++) b.tube(x, 0.17 + j * 0.066, z + 0.03, 0.082, 0.026, black)
    }
    if (ox)
      b.curve(
        [
          [s * 0.19, h + 0.3, 1],
          [s * 0.52, h + 0.17, 1.08],
          [s * 0.79, h + 0.24, 1.18],
          [s * 0.93, h + 0.5, 1.32],
        ],
        0.116,
        ivory,
        0.62,
      )
    if (boar) b.line([s * 0.14, h - 0.27, 1.39], [s * 0.29, h + 0.03, 1.54], 0.06, ivory, 0.05)
    if (type === 'goat')
      b.curve(
        [
          [s * 0.16, 1.89, 1],
          [s * 0.24, 2.38, 0.86],
          [s * 0.29, 2.56, 0.54],
          [s * 0.32, id === 'sun-oryx' ? 2.83 : 2.33, 0.16],
        ],
        0.102,
        0x5c4231,
        0.71,
      )
  }
  if (type === 'horse') b.oval(0, 1.58, 0.63, 0.117, 0.433, 0.235, black, [0.43, 0, 0])
  b.curve(
    [
      [0, y + 0.17, -0.77],
      [0, y, -1.03],
      [0.14, 0.28, -1.22],
    ],
    0.086,
    black,
    1.1,
  )
}
function wader(b, id) {
  const [c, crest] = birds[id],
    big = id === 'thunderbird'
  const w = big ? 0.56 : 0.35
  b.oval(0, 1.08, 0, w, w, 0.66, c)
  b.curve(
    [
      [0, 1.14, 0.32],
      [0, 1.53, 0.61],
      [0, 1.84, 0.49],
      [0, 2.1, 0.64],
    ],
    big ? 0.184 : 0.09,
    c,
    0.92,
  )
  b.oval(0, 2.1, 0.69, 0.204, 0.2, 0.24, c)
  b.oval(0, 2.24, 0.62, 0.139, id === 'crown-crane' ? 0.24 : 0.089, 0.169, crest)
  b.line([0, 2.1, 0.82], [0, 2, 1.42], big ? 0.153 : 0.071, big ? amber : black, 0.07)
  for (const s of [-1, 1]) {
    b.oval(0.17 * s, 2.14, 0.755, 0.035, 0.038, 0.038, black)
    b.oval(s * w * 0.84, 1.12, -0.122, 0.13, 0.24, 0.53, tone(c, 0.7))
    b.line([s * 0.15, 1, 0], [s * 0.15, 0.02, 0.08], big ? 0.08 : 0.036, black)
    b.oval(s * 0.15, 0.039, 0.18, 0.068, 0.04, 0.176, black)
  }
}
function shoreline(b, turtle) {
  const c = turtle ? 0x925723 : 0x5b692f
  b.oval(0, 0.35, 0, 0.61, turtle ? 0.41 : 0.264, turtle ? 0.79 : 1.09, c)
  b.oval(0, 0.36, 1.04, 0.28, 0.19, turtle ? 0.28 : 0.65, tone(c, 1.29))
  if (!turtle) b.line([0, 0.31, -0.6], [0.51, 0.09, -2.14], 0.37, c, 0.04)
  for (const s of [-1, 1]) {
    b.oval(0.16 * s, 0.5, 1.1, 0.051, 0.04, 0.059, black)
    for (const z of [-1, 1]) b.oval(0.56 * s, 0.16, z * 0.5, 0.34, 0.15, 0.188, tone(c, 0.77), s * z * 0.47)
    for (let j = 0; j < 5; j++)
      b.oval(0.15 * s, 0.63 - Math.abs(j - 2) * 0.047, (j - 2) * 0.285, 0.12, 0.143, 0.123, tone(c, 1.36))
  }
}
function upright(b, id) {
  const roo = id === 'red-kangaroo',
    panda = id === 'cloud-panda'
  const c = roo ? 0xba6034 : panda ? ivory : 0x4c4946
  b.oval(0, 0.95, 0, roo ? 0.37 : 0.64, 0.82, 0.59, c, [0.3, 0, 0])
  b.oval(0, 1.74, 0.47, roo ? 0.24 : 0.46, 0.45, 0.43, c)
  b.oval(0, 1.6, 0.81, 0.235, 0.164, 0.229, panda || roo ? ivory : black)
  b.oval(0, 1.68, 1, 0.115, 0.074, 0.076, black)
  if (roo)
    b.curve(
      [
        [0, 0.64, -0.25],
        [0, 0.2, -0.69],
        [0.2, 0.09, -1.76],
      ],
      0.24,
      c,
      0.45,
    )
  for (const s of [-1, 1]) {
    const x = s * (roo ? 0.14 : 0.24)
    b.oval(x, 2.1, 0.46, 0.116, roo ? 0.32 : 0.126, 0.126, roo ? c : black, [0, 0, -0.34 * s])
    b.oval(x, 1.83, 0.81, panda ? 0.126 : 0.043, panda ? 0.117 : 0.046, 0.066, black)
    b.oval(x, 1.85, 0.868, 0.021, 0.022, 0.015, ivory)
    b.oval(s * 0.32, 0.52, -0.216, 0.237, 0.45, 0.33, panda ? black : c)
    b.oval(s * 0.32, 0.13, 0.047, 0.18, 0.118, roo ? 0.49 : 0.27, black)
    b.line(
      [s * (roo ? 0.256 : 0.54), 1.31, 0.27],
      [s * (roo ? 0.22 : 0.8), roo ? 0.81 : panda ? 0.22 : 0.13, 0.8],
      roo ? 0.108 : 0.227,
      panda ? black : c,
      0.77,
    )
  }
}
export function drawStudy(b, id) {
  if (herds[id]) return ungulate(b, id)
  if (birds[id]) return wader(b, id)
  if (id === 'reef-turtle' || id === 'river-crocodile') return shoreline(b, id === 'reef-turtle')
  if (['grove-ape', 'red-kangaroo', 'cloud-panda'].includes(id)) return upright(b, id)
  const [model, c] = models[id]
  figure(b, { category: 'Animals', model, color: '#' + c.toString(16) })
  if (model === 'cat') {
    if (id === 'ash-lynx' || id === 'cave-lion') return
    for (const s of [-1, 1])
      for (let n = 0; n < 11; n++) {
        const z = -0.72 + n * 0.145
        if (id === 'dawn-tiger') b.oval(0.29 * s, 0.828, z, 0.055, 0.242, 0.043, black, [0.12, 0, 0])
        else
          for (let j = 0; j < 3; j++)
            b.oval(0.323 * s, 0.63 + 0.15 * j, z + b.rand() * 0.09, 0.046, 0.048, 0.045, black)
      }
  }
  if (id === 'reef-skimmer') b.oval(0, 0.023, 0.82, 0.186, 0.22, 0.24, 0xcd2a1c)
}
