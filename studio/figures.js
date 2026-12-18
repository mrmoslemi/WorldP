import { realmById } from './realms.js'
import { tone, gold } from './mesh.js'
import { TAU } from './land.js'

const dark = 0x291e1a,
  ivory = 0xffedc4
export const people =
  'Zuran Ormez Ormen Sepenta Jahi Ashir Mita Sosha Rosha Dina Atar Voman Akoman Ashah Indar Shater Savar Hourva Tairev Amera Zirik Tormat Eeshma'.split(
    ' ',
  )
export const animals =
  'shirdal savarin martik giant-deer woolly-mammoth long-horned-buffalo saber-toothed-cat dire-wolf woolly-rhinoceros giant-ground-sloth short-faced-bear giant-beaver doedicurus'.split(
    ' ',
  )
const fur = [
  0x774224, 0xb25b32, 0x86331b, 0x9a592a, 0x68351f, 0x422c21, 0xc17b35, 0x666260, 0x644438, 0x8c6b4c,
  0x4e3122, 0x805034, 0x726658,
]
export const title = (s) => s[0].toUpperCase() + s.slice(1).replaceAll('-', ' ')
export function portrait(e) {
  if (e.category === 'People' && people.includes(e.source))
    return 'documents/House-of-Zuran/portraits/' + e.source + '.jpg'
  if (e.category === 'Animals' && animals.includes(e.model))
    return 'documents/The-Whispering-Flames-Wiki/Bestiary/images/' + e.model + '.jpg'
}
export const tint = (n) => '#' + n.toString(16).padStart(6, '0')
export function profile(name) {
  const i = people.indexOf(name)
  if (i >= 0)
    return {
      category: 'People',
      model: 'person',
      source: name,
      color: tint([0x9d3531, 0x236181, 0x3c2d4d, 0x127c76, 0x7d3855, 0xa12235][i % 6]),
      name,
    }
  return { category: 'Animals', model: name, name: title(name), color: tint(fur[animals.indexOf(name)]) }
}
export async function readProfile(e) {
  const who = e.source
  if (e.category === 'People' && people.includes(who)) {
    const path = 'documents/House-of-Zuran/' + who + '.html'
    const html = await (await fetch(path)).text()
    const page = new DOMParser().parseFromString(html, 'text/html')
    return {
      path: 'wiki.html#characters/' + who + '.html',
      role: page.querySelector('main b').textContent,
      text: page.querySelector('main h2 + p').textContent,
    }
  }
  if (e.category === 'Animals' && animals.includes(e.model)) {
    const md = await (await fetch('documents/The-Whispering-Flames-Wiki/Bestiary/' + e.model + '.md')).text()
    return {
      path: 'wiki.html#doc/Bestiary/' + e.model,
      role: md.split('\n')[2].replaceAll('*', ''),
      text: md.split('\n\n')[3],
    }
  }
}

export function figure(b, e) {
  const c = parseInt(e.color.slice(1), 16)
  if (e.category === 'People') person(b, e, c)
  else if (e.model === 'shirdal') raptor(b, c)
  else mammal(b, e.model, c)
}
function person(b, e, c) {
  const r = realmById.get(e.lineage)
  const start = b.pos.length
  const hair = human(b, e, c, r)
  if (!r) return
  regalia(b, r, hair, c)
  // Stature, breadth and cranial proportions vary independently. Compensate
  // normals for non-uniform scaling to keep light on faces and embroidered hems.
  const [height, width, head] = r.body
  for (let i = start; i < b.pos.length; i += 3) {
    const y = b.pos[i + 1],
      face = Math.max(0, Math.min(1, (y - 1.42) * 7))
    const breadth = width + (height * head - width) * face
    const depth = height * 0.55 + width * 0.45
    b.pos[i] *= breadth
    b.pos[i + 1] *= height
    b.pos[i + 2] *= depth
    const x = b.norm[i] / breadth,
      v = b.norm[i + 1] / height,
      z = b.norm[i + 2] / depth,
      n = Math.hypot(x, v, z) || 1
    b.norm[i] = x / n
    b.norm[i + 1] = v / n
    b.norm[i + 2] = z / n
  }
}
function human(b, e, c, r) {
  const id = people.indexOf(e.source),
    old = id === 0 || (r?.sovereign === 'Zuran' && e.name === r.guide),
    skin = r?.skin ?? [0xd69c71, 0xc68a60, 0xa76744, 0xd3986c][(id + 4) % 4]
  const hair = old ? 0xede0c9 : (r?.hair ?? [0x302018, 0x342622, 0x1d1415][(id + 3) % 3])
  const long = e.style === 'gown' || (!e.style && [3, 4, 5, 7, 8, 9, 17, 19, 21].includes(id))
  const beard = e.style === 'beard' || (!e.style && !long && id !== 10)
  // Feet, tunic, pleated over-mantle, belt, clasp, hands and patterned sleeves.
  for (const s of [-1, 1]) {
    b.tube(s * 0.105, 0.43, 0, 0.082, 0.75, 0x442f25, 1.14)
    b.oval(s * 0.104, 0.07, 0.044, 0.091, 0.077, 0.15, dark)
    b.tube(s * 0.105, 0.23, 0, 0.092, 0.29, 0x644332)
    b.tube(s * 0.105, 0.38, 0, 0.095, 0.03, gold)
  }
  b.tube(0, 0.935, 0, 0.223, 0.43, c, 0.81, 16)
  b.oval(0, 1.22, 0, 0.262, 0.315, 0.162, c)
  b.tube(0, 0.99, 0, 0.203, 0.105, 0x563320)
  b.box(0, 0.99, 0.204, 0.123, 0.081, 0.017, gold)
  const hem = long || old ? 0.12 : 0.49
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24
    const point = (u, y, r) => [r * Math.sin(u), y, r * 0.83 * Math.cos(u) - 0.022]
    const p = point(a, hem, 0.34),
      q = point(a + 0.273, hem, 0.34),
      r = point(a, 1, 0.21),
      t = point(a + 0.273, 1, 0.21)
    b.tri(p, q, r, tone(c, i % 2 ? 1 : 0.86))
    b.tri(q, t, r, c)
    b.line(p, q, 0.017, gold)
  }
  b.oval(0, 1.35, -0.061, 0.355, 0.133, 0.206, tone(c, 0.61))
  b.oval(0, 0.87, -0.191, 0.32, 0.699, 0.104, tone(c, 0.67), [0.16, 0, 0])
  for (const s of [-1, 1]) {
    const elbow = [s * 0.352, 1.087, 0.041],
      wrist = [s * 0.316, 0.86, 0.148]
    b.line([s * 0.238, 1.363, 0], elbow, 0.121, c, 0.75, 10)
    b.line(elbow, wrist, 0.091, c, 0.81, 10)
    b.oval(...elbow, 0.09, 0.089, 0.092, c)
    b.tube(...wrist, 0.081, 0.07, gold)
    b.oval(s * 0.31, 0.784, 0.168, 0.059, 0.093, 0.062, skin)
    b.oval(s * 0.282, 0.801, 0.216, 0.026, 0.057, 0.036, skin)
    for (let j = 0; j < 4; j++)
      b.oval(s * (0.29 + 0.014 * j), 0.718, 0.203 - j * 0.023, 0.016, 0.045, 0.013, skin)
    b.line([s * 0.188, 1.395, 0.078], [s * 0.165, 1.115, 0.141], 0.012, 0xf5bd5c)
    b.oval(s * 0.26, 1.33, 0, 0.117, 0.096, 0.141, tone(c, 0.85))
    b.tube(s * 0.326, 0.923, 0.12, 0.088, 0.034, 0xeccd8a, 1, 10, [0, 0, -s * 0.2])
    for (let j = 0; j < 12; j++) {
      const u = j / 12
      b.oval(
        s * (0.187 + 0.024 * Math.cos(j * 0.85)),
        1.44 - u * 0.169,
        0.096 + u * 0.026,
        0.013,
        0.013,
        0.013,
        ivory,
      )
    }
    const edge = [s * 0.188, hem, 0.216],
      waist = [s * 0.098, 1, 0.159]
    b.line(waist, edge, 0.014, gold)
    for (let i = 0; i < 5; i++) {
      const y = hem + ((1 - hem) * (i + 0.5)) / 5
      const x = s * (0.166 - (0.095 * (i + 0.5)) / 5)
      b.box(x, y, 0.228 - (0.062 * (i + 0.5)) / 5, 0.024, 0.024, 0.018, ivory, [0.082, s * 0.54, 0.76])
    }
    b.line([s * 0.19, 1.439, 0.076], [0, 1.18, 0.164], 0.017, gold)
    b.oval(s * 0.205, 1.4, 0.109, 0.05, 0.05, 0.032, gold)
  }
  b.oval(0, 1.17, 0.172, 0.037, 0.057, 0.024, 0x18ad3cd)
  b.tube(0, 1.493, 0, 0.095, 0.2, skin)
  b.oval(0, 1.676, 0, 0.164, 0.217, 0.171, skin, 0, 18)
  b.oval(0, 1.73, -0.052, 0.199, 0.216, 0.19, hair)
  for (const s of [-1, 1]) {
    b.oval(s * 0.164, 1.704, -0.025, 0.044, 0.14, 0.121, hair)
    b.oval(s * 0.158, 1.643, 0.017, 0.032, 0.054, 0.03, skin)
    b.oval(s * 0.065, 1.683, 0.155, 0.036, 0.014, 0.011, ivory)
    const eye = r?.id === 'sahul' ? 1.55 : 1
    b.oval(
      s * 0.068,
      1.683,
      0.164,
      0.017 * eye,
      0.016 * eye,
      0.01,
      { oraya: 0x14e68b, nareth: 0x437cd1, sahul: 0x925719 }[r?.id] ?? dark,
    )
    b.box(s * 0.068, 1.716, 0.159, 0.079, 0.014, 0.018, hair, [0, 0, s * 0.14])
    if (long || old)
      for (let k = 0; k < 6; k++)
        b.oval(s * (0.154 + 0.01 * k), 1.68 - 0.077 * k, -0.067, 0.073, 0.139, 0.11, hair)
    if (long) b.oval(s * 0.17, 1.561, 0.052, 0.021, 0.047, 0.021, gold)
  }
  if (r?.id === 'glaciera' || r?.id === 'torun' || r?.id === 'tera') {
    for (const side of [-1, 1])
      b.oval(side * 0.065, 1.72, 0.149, 0.081, 0.027, 0.039, skin, [0, 0, side * 0.12])
    b.oval(0, 1.65, 0.18, 0.043, 0.071, 0.061, skin)
  } else b.oval(0, 1.644, 0.17, 0.024, 0.049, 0.036, skin)
  b.oval(0, 1.614, 0.189, 0.031, 0.023, 0.024, skin)
  for (const s of [-1, 1]) {
    b.oval(s * 0.119, 1.647, 0.11, 0.043, 0.039, 0.037, skin)
    b.oval(s * 0.063, 1.689, 0.173, 0.004, 0.004, 0.004, ivory)
  }
  b.oval(0, 1.575, 0.15, 0.044, 0.009, 0.012, 0x713826)
  if (beard) {
    b.oval(0, 1.516, 0.085, 0.139, old ? 0.162 : 0.102, 0.088, hair)
    for (let i = -3; i <= 3; i++) {
      b.oval(
        i * 0.036,
        1.475 + Math.abs(i) * 0.028,
        0.116,
        0.032,
        old ? 0.151 : 0.09,
        0.058,
        tone(hair, 0.925 + 0.023 * i),
      )
      b.oval(i * 0.035, 1.516 + Math.abs(i) * 0.019, 0.143, 0.029, 0.054, 0.04, hair)
    }
    for (const s of [-1, 1]) b.oval(s * 0.053, 1.579, 0.168, 0.069, 0.021, 0.027, hair, [0, 0, -s * 0.33])
    if (old) {
      for (let j = 0; j < 8; j++)
        b.oval(0.009 * (j % 2 ? 1 : -1), 1.406 - 0.021 * j, 0.154, 0.055 - j * 0.003, 0.036, 0.04, hair, [
          0,
          0,
          j % 2 ? 0.54 : -0.54,
        ])
      b.tube(0, 1.279, 0.152, 0.051, 0.035, gold)
    }
  }
  b.tube(0, 1.821, 0, 0.195, 0.053, gold, 1, 16)
  if ((old || long) && !r)
    for (let i = 0; i < 9; i++) {
      const a = (TAU * i) / 9
      b.tube(Math.sin(a) * 0.177, 1.881, Math.cos(a) * 0.177, 0.059, i === 0 ? 0.178 : 0.118, gold, 0, 5)
      b.oval(Math.sin(a) * 0.192, 1.835, Math.cos(a) * 0.192, 0.022, 0.031, 0.022, 0x199361b)
      b.oval(
        Math.sin(a) * 0.177,
        1.881 + (i === 0 ? 0.089 : 0.059),
        Math.cos(a) * 0.177,
        0.014,
        0.014,
        0.014,
        ivory,
      )
    }
  return hair
}
function raptor(b, c) {
  b.oval(0, 0.04, 0, 0.32, 0.326, 0.86, c)
  b.oval(0, 0.169, 0.644, 0.246, 0.242, 0.34, ivory)
  b.oval(0, 0.16, 0.96, 0.092, 0.089, 0.197, 0xe29d3c, [-0.28, 0, 0])
  b.oval(0, 0.079, 1.122, 0.05, 0.094, 0.069, dark)
  for (let i = -3; i <= 3; i++)
    b.oval(i * 0.079, 0.023, -0.93, 0.105, 0.052, 0.47, tone(c, 0.62), [0.12, -i * 0.082, 0])
  for (const s of [-1, 1]) {
    b.oval(s * 0.158, 0.226, 0.863, 0.041, 0.046, 0.048, dark)
    b.line([s * 0.13, 0.34, 0.62], [s * 0.17, 0.46, 0.39], 0.062, c, 0.05)
    b.line([s * 0.12, -0.14, -0.38], [s * 0.13, -0.25, -0.61], 0.033, 0xd6943a)
    b.oval(s * 1.14, 0.239, -0.12, 1.22, 0.136, 0.615, c, [0, 0, s * 0.185])
    for (let j = 0; j < 20; j++) {
      const u = j / 19
      b.oval(
        s * (0.34 + 2.88 * u),
        0.125 + u * 0.44,
        -0.374 - u ** 2 * 0.33,
        0.147,
        0.05,
        0.64 - u * 0.16,
        tone(c, 0.55 + u * 0.28),
        [0.13, -s * (u ** 2 * 1.38), 0],
      )
      b.oval(s * (0.43 + 2.46 * u), 0.185 + u * 0.48, -0.115, 0.137, 0.071, 0.46, tone(c, 1.1 - u * 0.54), [
        0.1,
        -s * u * u * 1.41,
        0,
      ])
    }
  }
}
function mammal(b, kind, c) {
  const deer = kind === 'giant-deer',
    mammoth = kind === 'woolly-mammoth',
    wolf = kind === 'dire-wolf',
    cat = kind === 'saber-toothed-cat',
    buff = kind === 'long-horned-buffalo',
    rhino = kind === 'woolly-rhinoceros',
    martik = kind === 'martik',
    glider = kind === 'savarin',
    shell = kind === 'doedicurus',
    beaver = kind === 'giant-beaver',
    bear = kind === 'short-faced-bear'
  const big = mammoth || buff || rhino || bear || shell
  const h = deer ? 1.12 : big ? 1.04 : 0.75,
    thick = deer ? 0.076 : big ? 0.187 : 0.108,
    w = big ? 0.57 : 0.33
  const neck = deer ? 1.94 : mammoth ? 1.52 : big ? 1.1 : 0.99
  b.oval(0, h, 0, w, w * 1.14, 0.917, c)
  b.oval(0, h + 0.053, 0.47, w * 0.94, w * 1.18, 0.516, c)
  b.oval(0, h, -0.55, w * 0.89, w * 1.02, 0.53, c)
  b.line([0, h, 0.53], [0, neck, 0.9], w * 0.86, c, 0.74, 12)
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const x = s * w * 0.57,
        z = end * 0.573 + s * 0.069
      b.oval(x, h * 0.756, z, thick * 1.5, h * 0.401, thick * 1.91, c, [end * 0.18, 0, 0])
      const knee = [x, h * 0.4, z - end * 0.077]
      b.line([x, h * 0.65, z], knee, thick * 1.43, c, 0.72, 9)
      b.line(knee, [x, 0.077, z + 0.02], thick * 0.95, tone(c, 0.71), 0.76, 9)
      b.oval(x, 0.075, z + 0.052, thick * 1.08, 0.087, thick * 1.54, dark)
    }
  b.oval(0, neck, 0.983, w * 0.81, w * 0.91, w * 0.88, c)
  b.oval(0, neck - 0.107, 1.214, w * 0.61, w * 0.52, w * 0.91, tone(c, 1.27), [0.29, 0, 0])
  b.oval(0, neck - 0.16, 1.21 + w * 0.81, w * 0.366, w * 0.245, w * 0.248, dark)
  for (const s of [-1, 1]) {
    b.oval(s * w * 0.545, neck + 0.012, 0.99 + w * 0.667, 0.046, 0.052, 0.048, dark)
    b.oval(s * w * 0.564, neck + 0.024, 1.003 + w * 0.716, 0.012, 0.014, 0.013, ivory)
    b.oval(
      s * w * 0.695,
      neck + w * 0.63,
      0.943,
      mammoth ? 0.21 : 0.076,
      wolf || deer ? 0.225 : mammoth ? 0.314 : 0.107,
      0.071,
      c,
      [0, 0, -s * 0.55],
    )
    if (deer) {
      b.curve(
        [
          [s * 0.16, 2.1, 1],
          [s * 0.47, 2.43, 0.93],
          [s * 0.99, 2.58, 0.89],
          [s * 1.42, 2.91, 0.73],
        ],
        0.092,
        0xb68b53,
        0.91,
      )
      for (let j = 0; j < 6; j++) {
        const x = s * (0.38 + j * 0.164),
          y = 2.32 + j * 0.065
        b.line(
          [x, y, 0.94 - 0.017 * j],
          [x + s * 0.094, y + 0.48 - j * 0.017, 0.98 - 0.048 * j],
          0.062,
          0xe0bb79,
          0.07,
        )
      }
    }
    if (mammoth)
      b.curve(
        [
          [s * 0.23, 1.32, 1.27],
          [s * 0.35, 0.98, 1.68],
          [s * 0.48, 1.09, 2.075],
          [s * 0.39, 1.48, 2.19],
        ],
        0.109,
        ivory,
        0.855,
      )
    if (buff)
      b.curve(
        [
          [0, 1.45, 0.97],
          [s * 0.58, 1.37, 1],
          [s * 1.11, 1.55, 1.1],
          [s * 1.42, 1.9, 1.26],
        ],
        0.185,
        0xb9a382,
        0.81,
      )
    if (cat || martik) b.tube(s * 0.106, 0.719, 1.423, 0.009, cat ? 0.32 : 0.18, ivory, 6)
    if (glider) {
      b.tri([s * 0.12, 0.91, 0.56], [s * 1.53, 0.61, 0.25], [s * 0.23, 0.66, -0.41], tone(c, 1.45))
      b.line([s * 0.22, 0.91, 0.54], [s * 1.51, 0.61, 0.25], 0.056, c, 0.38)
    }
  }
  if (mammoth) {
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * TAU
      b.tube(
        Math.sin(a) * 0.466,
        0.771 + 0.089 * b.rand(),
        Math.cos(a) * 0.819,
        0.03,
        0.77 + b.rand() * 0.23,
        tone(c, 0.86 + 0.22 * b.rand()),
        3.42,
        6,
      )
    }
    b.oval(0, 1.59, 1.055, 0.477, 0.463, 0.429, c)
  }
  if (mammoth)
    b.curve(
      [
        [0, 1.49, 1.38],
        [0, 0.94, 1.55],
        [0.1, 0.38, 1.66],
        [0.28, 0.34, 1.97],
        [0.35, 0.49, 2.03],
      ],
      0.185,
      c,
      0.91,
    )
  if (rhino)
    for (let i = 0; i < 2; i++)
      b.tube(0, 1.5, 1.33 + i * 0.29, 0.162, 0.52 + i * 0.2, ivory, 0.014, 9, [0.38, 0, 0])
  if (martik || glider)
    for (let j = 0; j < 17; j++)
      b.oval(0.324 * Math.cos(j), 0.98 + 0.325 * Math.sin(j), 0.934, 0.147, 0.132, 0.179, 0x9c3d17)
  if (shell) {
    b.oval(0, 1.14, -0.07, 0.75, 0.74, 1.07, 0x665440)
    for (let j = 0; j < 70; j++) {
      const x = b.rand() * 2 - 1,
        z = b.rand() * 2 - 1
      if (x * x + z * z < 1)
        b.rock(
          x * 0.72,
          1.12 + 0.74 * Math.sqrt(1 - x * x - z * z),
          z - 0.07,
          0.165,
          0.088,
          0.157,
          tone(c, 1.19),
          j,
        )
    }
  }
  if (beaver) b.oval(0, 0.35, -1.34, 0.26, 0.1, 0.79, dark, [0.26, 0, 0])
  else if (martik)
    b.curve(
      [
        [0, 0.81, -0.74],
        [0, 1.14, -1.44],
        [0, 1.88, -1.1],
        [0, 1.65, -0.565],
      ],
      0.115,
      dark,
      0.91,
    )
  else
    b.curve(
      [
        [0, h + 0.12, -0.74],
        [0.16, h * 0.68, -1.13],
        [0.28, h * 0.4, -1.25],
        [0.38, h * 0.46, -1.41],
      ],
      wolf ? 0.145 : 0.062,
      c,
    )
}

// The adornments are built in figure space and scaled with the skeleton.
// Body proportions, dress and royal insignia remain distinct at map scale.
function regalia(b, r, hair, c) {
  const bead = (x, y, z, rad, col) => b.oval(x, y, z, rad, rad, rad, col, 0, 8)
  const white = 0xfff1cf,
    wood = 0x39211d
  for (const s of [-1, 1]) {
    switch (r.id) {
      case 'aurelia':
        for (let j = 0; j < 11; j++) {
          const a = (j + 0.5) * 0.136,
            tip = [s * Math.sin(a) * 0.37, 1.77 + Math.cos(a) * 0.43, -0.04]
          b.line([0, 1.78, -0.04], tip, 0.021, gold, 0.46)
          bead(...tip, 0.019, 0x1fbbf55)
        }
        for (let j = 0; j < 5; j++) b.tube(0, 1.42 + j * 0.024, 0, 0.187 - j * 0.016, 0.021, gold, 1, 16)
        break
      case 'azer':
        for (let j = 0; j < 16; j++) {
          const a = j * 2.39
          bead(
            s * (0.055 + 0.133 * Math.abs(Math.sin(a))),
            1.84 + 0.085 * Math.cos(a * 2),
            0.148 * Math.cos(a),
            0.067,
            hair,
          )
          bead(
            s * (0.059 + (j % 5) * 0.018),
            1.665 - 0.012 * Math.floor(j / 5),
            0.17 - (j % 5) * 0.009,
            0.007,
            0x1acfdf2,
          )
        }
        for (let j = 0; j < 6; j++)
          b.tube(
            s * (0.18 + 0.043 * j),
            1.45,
            -0.03,
            0.059,
            0.22 + j * 0.034,
            j % 2 ? white : 0x9beae6,
            0,
            5,
            [0, 0, -s * 0.59],
          )
        break
      case 'tera':
        for (let j = 0; j < 4; j++)
          b.box(0, 1.865 + j * 0.029, 0, 0.295 - j * 0.044, 0.04, 0.32 - j * 0.024, gold)
        b.oval(0, 1.863, 0.193, 0.054, 0.069, 0.023, 0x1a8c8)
        for (let j = 0; j < 9; j++)
          bead(s * (0.085 + 0.012 * Math.sin(j * 1.67)), 1.54 - j * 0.03, 0.158, 0.044, hair)
        b.tube(s * 0.08, 1.327, 0.16, 0.042, 0.027, gold)
        break
      case 'glaciera':
        for (let j = 0; j < 8; j++) {
          b.oval(
            s * (0.15 + 0.063 * Math.sin(j * 0.5)),
            1.75 - j * 0.056,
            -0.045,
            0.106,
            0.157,
            0.14,
            tone(hair, 0.84 + 0.04 * j),
          )
          bead(s * (0.135 + j * 0.038), 1.38 - 0.018 * j, 0.058, 0.103, white)
        }
        b.oval(s * 0.22, 1.37, 0.153, 0.075, 0.075, 0.025, 0xb7ddf1)
        break
      case 'torun':
        for (let j = 0; j < 8; j++) {
          const curve = (k) => [s * (0.28 + 0.18 * Math.sin(k * 0.28)), 1.23 + k * 0.073, 0.11 - 0.015 * k]
          b.line(curve(j), curve(j + 1), 0.072 * (1 - j / 8), white, 0.85)
          bead(s * (0.14 + j * 0.039), 1.36, -0.075, 0.138, j % 2 ? 0x62402e : 0x48271a)
        }
        break
      case 'suyin':
        b.oval(0, 1.998, -0.1, 0.132, 0.23, 0.118, hair, [-0.34, 0, 0])
        for (let j = 0; j < 3; j++) {
          b.line([0, 1.9, -0.08], [s * 0.28, 1.93 + j * 0.063, -0.08], 0.012, 0xc5331e)
          bead(s * 0.28, 1.93 + j * 0.063, -0.08, 0.025, gold)
        }
        b.box(s * 0.17, 1.43, 0.017, 0.24, 0.14, 0.12, c, [0, 0, s * 0.52])
        break
      case 'sahul':
        for (let j = 0; j < 9; j++) {
          const a = j * 0.34 - 0.9
          b.oval(
            0.164 * Math.sin(a),
            1.76 + 0.18 * Math.cos(a),
            0.146,
            0.047,
            0.09,
            0.033,
            j % 2 ? 0xf9ac8e : white,
            [0, 0, -a],
          )
          bead(s * (0.04 + j * 0.022), 1.27 + j * 0.014, 0.164, 0.03, white)
        }
        // The Sunda pilots' gold-threaded braids beneath the shell crown.
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 19; j++) {
            bead(
              s * (0.19 + i * 0.04 + 0.013 * Math.sin(j * 1.37)),
              1.76 - j * 0.044,
              -0.035 - i * 0.05,
              0.039,
              j % 6 === 4 ? gold : hair,
            )
          }
        b.oval(s * 0.105, 0.078, 0.09, 0.102, 0.069, 0.207, 0x5c3726)
        break
      case 'nareth':
        b.oval(s * 0.166, 1.412, -0.145, 0.097, 0.475, 0.111, hair)
        for (let j = 0; j < 4; j++) {
          const a = (k) => [s * (0.148 + k * 0.064), 1.81 + k * k * 0.017, -0.011]
          b.line(a(j), a(j + 1), 0.028 - j * 0.004, wood, 0.73)
          b.line(a(j), [s * (0.156 + j * 0.067), 1.96 + j * j * 0.018, -0.015], 0.021, wood, 0.1)
        }
        break
      case 'silva': {
        for (let i = 0; i < 17; i++) {
          const a = i * 2.39
          bead(
            s * (0.055 + 0.133 * Math.abs(Math.sin(a))),
            1.84 + 0.092 * Math.cos(a * 2),
            0.148 * Math.cos(a),
            0.068,
            hair,
          )
        }
        const coil = (t) => [s * (0.214 + 0.006 * t * Math.cos(t)), 1.718 + 0.006 * t * Math.sin(t), 0.077]
        for (let j = 0; j < 57; j++) b.line(coil(j * 0.235), coil((j + 1) * 0.235), 0.013, 0xdc7931, 1, 6)
        for (let j = 0; j < 9; j++) {
          const a = j * 0.35 - 1.5
          bead(
            s * (0.089 + 0.052 * Math.cos(a)),
            1.67 + 0.05 * Math.sin(a),
            0.156 - 0.023 * Math.cos(a),
            0.009,
            gold,
          )
        }
        for (let j = 0; j < 3; j++)
          b.tube(0, 1.841 + j * 0.02, 0, 0.209, 0.018, j === 1 ? gold : 0xb15922, 1, 20)
        for (let j = 0; j < 5; j++)
          b.tube(0, 1.43 + j * 0.028, 0, 0.233 - j * 0.021, 0.021, j % 2 ? 0xd78043 : gold, 1, 12)
        break
      }
      case 'karsen':
        for (let i = 0; i < 8; i++) {
          b.oval(
            s * (0.151 + 0.064 * Math.sin(i * 0.72)),
            1.82 - 0.046 * i,
            -0.133,
            0.106,
            0.147,
            0.13,
            hair,
            [0.2, 0, -s * 0.43],
          )
          bead(s * (0.115 + i * 0.035), 1.413 - i * 0.016, 0.055, 0.091, i % 2 ? 0xb1bfc9 : white)
        }
        for (let j = 0; j < 4; j++) {
          const a = s * j * 0.46,
            h = 0.3 - j * 0.04
          b.tube(
            0.2 * Math.sin(a),
            1.794 + h * 0.4,
            0.195 * Math.cos(a),
            0.04,
            h,
            j % 2 ? 0x83c0da : 0xd9fbff,
            0.3,
            5,
            [0, 0, -a * 0.3],
          )
          bead(s * (0.165 - j * 0.033), 1.515 - j * 0.02, 0.156, 0.044, hair)
        }
        b.tube(0, 1.812, 0, 0.216, 0.04, 0xced3e3, 1, 24)
        break

      case 'oraya':
        for (let j = 0; j < 6; j++) {
          b.oval(
            s * (0.02 + j * 0.035),
            1.937 - j * 0.04,
            0.041,
            0.046,
            0.16,
            0.032,
            j % 2 ? 0x399c4b : 0x126245,
            [0, 0, -s * (0.15 + j * 0.29)],
          )
          b.oval(
            s * (0.16 + j * 0.05),
            1.337 - j * 0.042,
            -0.13,
            0.089,
            0.332,
            0.063,
            tone(c, 0.85 + j * 0.09),
            [0, 0, s * 0.64],
          )
        }
        break
    }
  }
}
