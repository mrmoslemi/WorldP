import { sheetDepth } from './glaciation.js'
import { biomeAt, revisedNorthAmericanIce } from './paleo.js'
// Keep IDs and portrait indices stable across map revisions. Coordinates are degrees east and north.
export const realms = [
  {
    id: 'aurelia',
    name: 'Kemet',
    place: 'Northern Desert & Toman',
    people: 'Kemi',
    house: 'Solen',
    species: 'Homo sapiens',
    seat: 'Fossara',
    center: [28, 22],
    look: [20, 22],
    person: [13, 17],
    guide: 'Queen Iset',
    culture: 'Egyptian · Heliopolis',
    epithet: 'The Golden Fan',
    biome: 'valley',
    color: '#f5b644',
    cloth: '#c47717',
    height: '1.85–2.05 m',
    body: [1.1, 0.94, 1.04],
    skin: 0x75422e,
    hair: 0x1e1311,
    style: 'gown',
    form: 'Long necks, high brows and amber eyes. A fan of hammered gold follows the curve of the head.',
    story:
      'Iset hears two claims to a field after the flood. Set brings the royal cord. Horu finds a burial knot where someone shortened it.',
  },
  {
    id: 'azer',
    name: 'Aksara',
    place: 'Southern Rift, Cape & Isles',
    people: 'Aksari',
    house: 'Oru',
    species: 'Homo naledi',
    seat: 'Lucera',
    center: [46, -19],
    look: [35, -13],
    person: [33.8, -19],
    guide: 'King Mahren',
    culture: 'Aksumite',
    epithet: 'The Star Hands',
    biome: 'coast',
    color: '#38e0d1',
    cloth: '#007975',
    height: '1.28–1.45 m',
    body: [0.76, 0.94, 1.1],
    skin: 0x9a563b,
    hair: 0xe9e9d8,
    style: 'tunic',
    form: 'Compact torsos, long arms and curved fingers. Silver curls frame bands of turquoise freckles that glow underground.',
    story:
      'Mahren promised grain to the harbor through winter. One stone names two witnesses, the other three. Behar brings the missing name upriver.',
  },
  {
    id: 'tera',
    name: 'Aaren',
    place: 'Anatolia · Iran · Indus',
    people: 'Arens',
    house: 'Zuran',
    species: 'Denisovans',
    seat: 'Vara',
    center: [54, 32],
    look: [54, 32],
    person: [61, 31],
    guide: 'King Zuran',
    culture: 'Iranian · Zurvanite',
    epithet: 'The Two Seals',
    biome: 'dunes',
    color: '#6daaff',
    cloth: '#154eac',
    height: '1.90–2.15 m',
    body: [1.13, 1.37, 1.22],
    skin: 0xbf7850,
    hair: 0x241815,
    style: 'beard',
    form: 'Deep chests and massive jaws give the Arens a square silhouette. Stepped lapis circlets and paired braids recall the twin councils.',
    story:
      'King Zuran’s sons Armez and Armen lead two councils of seven. Both seals must touch the same wet clay before Yama can close the gates of Vara.',
  },
  {
    id: 'glaciera',
    name: 'Alba',
    place: 'Europe',
    people: 'Albi',
    house: 'Rime',
    species: 'Homo neanderthalensis',
    seat: 'Hearthfell',
    center: [7, 48],
    look: [13, 49],
    person: [-2, 42],
    guide: 'Queen Hera',
    culture: 'Greek · Hesiod',
    epithet: 'The Copper Mane',
    biome: 'glacier',
    color: '#afdcff',
    cloth: '#557ca4',
    height: '1.48–1.68 m',
    body: [0.89, 1.43, 1.19],
    skin: 0xe5a581,
    hair: 0xaa401b,
    style: 'gown',
    form: 'Broad ribs, short limbs, sweeping brows and deep noses. A mane of copper hair spills over a silver-clasped snow mantle.',
    story:
      'At Hearthfell, Hera hears each treaty sung twice. If the two songs give different rights to a child, both sides stay to compose a third.',
  },
  {
    id: 'torun',
    name: 'Turan',
    place: 'Mammoth Steppe · Central Asia',
    people: 'Turi',
    house: 'Toval',
    species: 'Homo heidelbergensis',
    seat: 'Tusk Ring',
    center: [82, 54],
    look: [78, 54],
    person: [66, 54],
    guide: 'King Varun',
    culture: 'Vedic · Indo-Iranian',
    epithet: 'The Ivory Sky',
    biome: 'steppe',
    color: '#c89afa',
    cloth: '#773a9b',
    height: '2.25–2.55 m',
    body: [1.34, 1.48, 1.16],
    skin: 0xb97954,
    hair: 0xa09283,
    style: 'beard',
    form: 'The tallest people on the steppe, with enormous shoulders, heavy brows and long grey plaits. Twin ivory arcs rise from their fur collars.',
    story:
      'Six voices speak at Varun’s traveling court. At the spring meeting, the first to speak is the family whose cup holds no meltwater.',
  },
  {
    id: 'suyin',
    name: 'Suyin',
    place: 'Eastern Tibet & Varsha',
    people: 'Sheni',
    house: 'Lian',
    species: 'Homo erectus',
    seat: 'Eastern Court',
    center: [112, 30],
    look: [109, 30],
    person: [115, 27],
    guide: 'Queen Nuwa',
    culture: 'Chinese · Huainanzi',
    epithet: 'The Red Crest',
    biome: 'meadow',
    color: '#f17261',
    cloth: '#b4251b',
    height: '1.85–2.10 m',
    body: [1.12, 0.88, 1.02],
    skin: 0xc98656,
    hair: 0x17121c,
    style: 'gown',
    form: 'Long legs, a low forehead and an angular profile. A swept crest of black hair is fixed by red lacquer pins visible above the mountain mist.',
    story:
      'Nuwa melts the bells of the Sheni to brace the broken sky. A child who can sing each note remembers which families gave the bronze.',
  },
  {
    id: 'sahul',
    name: 'Tala',
    place: 'Sunda, New Guinea & the southern shelf',
    people: 'Talai',
    house: 'Nacre',
    species: 'Homo floresiensis',
    seat: 'Pearl Stair',
    center: [146, -20],
    look: [130, -17],
    person: [140, -25],
    guide: 'Queen Papa',
    culture: 'Māori · Aotearoa',
    epithet: 'The Pearl Pilots',
    biome: 'coast',
    color: '#ff9076',
    cloth: '#df5842',
    height: '0.92–1.12 m',
    body: [0.57, 0.79, 0.92],
    skin: 0xad6442,
    hair: 0x32221d,
    style: 'tunic',
    form: 'Very short adults with powerful feet, broad palms and enormous hazel eyes. Gold thread runs through their braids beneath a crescent of pearl shells.',
    story:
      'Papa gives her pilots two ways home. One leads through the reef, the other to a grove above the reach of a wave.',
  },
  {
    id: 'nareth',
    name: 'Itza',
    place: 'North America',
    people: 'Itzi',
    house: 'Vosk',
    species: 'Homo antecessor',
    seat: 'Red Cliffs',
    center: [-100, 36],
    look: [-104, 40],
    person: [-98, 37],
    guide: 'King Tepe',
    culture: 'K’iche’ Maya',
    epithet: 'The Silver River',
    biome: 'mesa',
    color: '#7792ff',
    cloth: '#253e88',
    height: '1.78–1.97 m',
    body: [1.06, 1.1, 1.05],
    skin: 0xa56543,
    hair: 0xe8ecf1,
    style: 'tunic',
    form: 'High cheekbones, frost-blue irises and waist-length silver hair. A branching black diadem echoes the forks of a river.',
    story:
      'Two cities disagree about the first sunrise. Tepe will open the year when the shadows of two posts on opposite banks agree.',
  },
  {
    id: 'oraya',
    name: 'Intara',
    place: 'South America',
    people: 'Inti',
    house: 'Ceiba',
    species: 'Homo luzonensis',
    seat: 'Sun Court',
    center: [-58, -8],
    look: [-61, -15],
    person: [-63, -3],
    guide: 'Queen Killa',
    culture: 'Andean · Cusco',
    epithet: 'The Green Moon',
    biome: 'valley',
    color: '#7adc73',
    cloth: '#277747',
    height: '1.40–1.60 m',
    body: [0.85, 0.83, 1.03],
    skin: 0x9e5534,
    hair: 0x251714,
    style: 'gown',
    form: 'Light frames, long arms, hooked fingertips and luminous green eyes. Their lacquered rain capes unfold like leaves.',
    story:
      'Killa waits for a signal from the coast before she opens the high canals. In planting season a green cloth passes from the sea to the mountains.',
  },
  {
    id: 'silva',
    name: 'Edo',
    place: 'Western African rainforest',
    people: 'Edi',
    house: 'Iroka',
    species: 'Homo habilis',
    seat: 'Ibara',
    center: [11, 5],
    look: [7, 7],
    person: [16, 3],
    guide: 'King Olun',
    culture: 'Edo · Benin City',
    epithet: 'The Brass Sleeves',
    biome: 'valley',
    color: '#ec7087',
    cloth: '#a21b44',
    height: '1.46–1.65 m',
    body: [0.87, 1.08, 1.13],
    skin: 0x603322,
    hair: 0x1e1514,
    style: 'beard',
    form: 'Long forearms, amber eyes and bands of gold dots at the temples. The royal smiths wind a single strand of copper into two great ear coils.',
    story:
      'Olun hears a dispute over a river that has changed course. Obi lays a wet basket at his feet to remind him of the first command he disobeyed.',
  },
  {
    id: 'karsen',
    portrait: 11, // The third portrait on the frontiers sheet.
    name: 'Gora',
    place: 'Amur Valley & eastern taiga',
    people: 'Gori',
    house: 'Iskar',
    species: 'Homo georgicus',
    seat: 'Uldar',
    center: [131, 52],
    look: [133, 54],
    person: [124, 55],
    guide: 'King Hwan',
    culture: 'Korean · Heavenly descent',
    epithet: 'The Dawn Frost',
    biome: 'glacier',
    color: '#8ff3c0',
    cloth: '#33567e',
    height: '1.64–1.84 m',
    body: [0.99, 1.29, 1.17],
    skin: 0xb67e5c,
    hair: 0xe9e9da,
    style: 'beard',
    form: 'Powerful jaws, pale grey eyes and thick white hair with black tips. Their high fur collars hold upright crystals that glow green under the northern lights.',
    story:
      'On a mountain lost in cloud, Una counts a hundred sleeps. Unsa counts twenty-one dawns. Hwan must decide when to open the grain stores.',
  },
].map((r, index) => ({ ...r, index, slug: r.name.toLowerCase(), sovereign: r.guide.split(' ')[1] }))
// These IDs alone belong to the archived version 1 scene format.
const oldSeats = [
  [26, 24],
  [47, -18],
  [54, 32],
  [12, 47],
  [77, 54],
  [104, 32],
  [133, -23],
  [-111, 36],
  [-56, -13],
]
export const legacyCourts = oldSeats.map((center, i) => ({ ...realms[i], center }))
export const realmById = new Map(realms.map((r) => [r.id, r]))

// A chain of survey points, softened to follow the local ridges between them.
function frontier(points, wave = 1) {
  return (t) => {
    if (t <= points[0][0]) return points[0][1]
    for (let i = 1; i < points.length; i++) {
      const [a, u] = points[i - 1],
        [b, v] = points[i]
      if (t > b) continue
      const f = (t - a) / (b - a)
      return (
        u +
        (v - u) * f +
        wave * Math.sin(f * Math.PI) * (0.69 * Math.sin(0.93 * t) + 0.31 * Math.sin(t * 2.52))
      )
    }
    return points.at(-1)[1]
  }
}
// The northern limit of settlement differs from the edge of permanent ice.
// Thin tongues reach down from the ice sheets into a few inhabited valleys.
const highFront = frontier(
  [
    [-180, 66],
    [-149, 67],
    [-128, 62],
    [-114, 58],
    [-93, 57],
    [-81, 55],
    [-60, 61],
    [-36, 62],
    [-8, 60],
    [12, 64],
    [24, 63],
    [38, 66],
    [55, 64],
    [78, 67],
    [106, 64],
    [127, 68],
    [148, 65],
    [168, 67],
    [180, 66],
  ],
  1.7,
)
// Follow the middle of the Toman and the long lake on the source atlas.
// The same line continues from the mouth of the lake down the Astera.
const tomanAstera = frontier(
  [
    [-37, 21],
    [-34, 21.5],
    [-31, 23.2],
    [-28, 22.8],
    [-26, 24.5],
    [-24, 24.8],
    [-21, 27.6],
    [-18, 28.2],
    [-15, 31.4],
    [-11, 32.6],
    [-7, 32],
    [-3, 30.6],
    [3, 31.1],
    [7, 30.3],
    [10, 31.3],
    [13, 33.6],
    [17, 34.2],
    [21, 32.4],
    [25, 32],
    [28, 31.2],
    [33, 31.3],
  ],
  0.42,
)
const forestEdge = frontier(
  [
    [-18, 13],
    [-11, 12],
    [-4, 13],
    [1, 11.6],
    [7, 13.3],
    [13, 11.7],
    [19, 12],
    [23, 8],
  ],
  0.82,
)
// From the three-way pass on the Edi ridge, the southern edge of the
// desert follows a river to the rift, then the foothills above the Horn.
const desertFoot = frontier(
  [
    [17, 11.9],
    [19, 12],
    [22, 11.1],
    [24.8, 12.6],
    [27.2, 12.1],
    [29.5, 13.4],
    [32, 12.85],
    [34.6, 13.2],
    [36.5, 12.5],
    [39.8, 13.3],
    [42.2, 12.7],
    [45.7, 14.4],
    [49, 13.65],
    [52, 14.2],
    [57, 13.5],
  ],
  0.48,
)
export const forestSpine = frontier(
  [
    [-12, 16],
    [-8, 20],
    [-4, 22],
    [2, 20.5],
    [6, 22],
    [10, 19],
    [14, 17],
  ],
  0.86,
)
const forestSouth = frontier([
  [9, -8],
  [13, -11.2],
  [17, -10],
  [21, -7],
  [23, -2],
])
// The Aren western march includes both banks of the straits and eastern Thrace.
// The southern boundary joins the Euphrates below the passes of the Taurus.
const thrace = frontier(
  [
    [35, 25.3],
    [40, 25.2],
    [40.8, 25.9],
    [41.4, 26.1],
    [42.6, 25.7],
  ],
  0.13,
)
const gulf = frontier(
  [
    [14, 60],
    [24.8, 60],
    [25.4, 56.6],
    [26.1, 53.8],
    [26.6, 51.7],
    [27.5, 49.3],
    [29.5, 47.1],
    [30.5, 44.4],
    [32.6, 43.9],
    [34.5, 41],
    [35.2, 39.8],
    [35.4, 35],
    [35.5, 25],
  ],
  0.32,
)
const indus = frontier(
  [
    [20, 67.1],
    [23.6, 67.8],
    [25.5, 68.4],
    [27.4, 67.7],
    [28.2, 69.3],
    [30, 70.6],
    [32, 71.3],
    [33, 71.6],
    [34.1, 72.7],
    [35.5, 73.2],
    [36.3, 75.2],
    [39, 76.4],
    [43, 81],
  ],
  0.37,
)
const steppe = frontier(
  [
    [24, 42.55],
    [30, 42.9],
    [36, 43.4],
    [40, 43.6],
    [42.5, 43.5],
    [46, 42.8],
    [50, 41.6],
    [57, 42.1],
    [60, 43.6],
    [62.5, 41.3],
    [66, 39.1],
    [69, 37.4],
    [72, 37.6],
    [74, 39.6],
    [78, 40.5],
    [84, 42.2],
    [89, 43.4],
    [94, 42.2],
    [99, 41.5],
    [104, 42.4],
    [108, 41.6],
    [112, 42.6],
    [116, 43],
    [121, 44.8],
    [125, 43.7],
    [128, 42.3],
    [133, 43.2],
    [141, 42.2],
    [161, 46],
  ],
  0.69,
)
// Volga lowlands in the south, the Ural spine in the north.
const urals = frontier(
  [
    [42, 48],
    [46, 48],
    [48.5, 44.5],
    [50, 45.5],
    [53, 50.1],
    [54.8, 50.5],
    [56, 54],
    [57, 58.8],
    [60, 59.7],
    [63, 59],
    [67, 61.7],
  ],
  0.63,
)
const darien = frontier(
  [
    [-89, 7.8],
    [-80, 8],
    [-78.7, 8.35],
    [-77.8, 7.7],
    [-77.4, 8.45],
    [-76.2, 8.8],
    [-74, 11],
  ],
  0.21,
)
export const eastRange = frontier(
  [
    [43, 116],
    [48, 112],
    [54, 110.5],
    [58, 107],
    [62, 109.5],
    [68, 105],
  ],
  1.3,
)
const islandGate = frontier([
  [90, 5],
  [97, 10],
  [101, 12.5],
  [106, 10.5],
  [112, 12],
  [119, 14],
  [123, 18.8],
  [133, 15],
])
export const sahulGate = frontier(
  [
    [108, -12.5],
    [118, -10.7],
    [123, -9.6],
    [127, -8.4],
    [130, -3],
    [134, -0.5],
    [146, 0],
  ],
  0.54,
)
const piska = frontier(
  [
    [-15, 36],
    [-6, 35.8],
    [-1, 37.2],
    [9, 38.1],
    [11.3, 37.4],
    [13, 36],
    [21, 35],
    [25, 35.7],
  ],
  0.13,
)
const bering = frontier(
  [
    [48, 167],
    [56, 165],
    [61, 169],
    [63, 166],
    [68, 172],
  ],
  1.52,
)
// Sample the very functions used for ownership at sub-cell intervals. A pass
// can change elevation along a frontier without displacing its watershed.
function path(edge, from, to, vertical = false) {
  const count = Math.ceil((to - from) * 5)
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / count
    return vertical ? [edge(t), t] : [t, edge(t)]
  })
}
export const borderRanges = [
  [path(forestEdge, -18, 19), 1.25, 4.35],
  [path(desertFoot, 33.5, 52), 1.12, 4.54],
  [path(forestSpine, -9, 10, true), 1.77, 5.4],
  [path(darien, -79.2, -76.8), 0.97, 4.8],
  [path(bering, 52, 68, true), 1.75, 5.75],
  [path(steppe, 25.6, 29), 1.01, 4.9],
  [path(steppe, 53, 58), 1.23, 4.92],
  [path(urals, 56.5, 66, true), 1.7, 5.95],
  [path(steppe, 37.5, 49), 1.6, 7.6],
  [path(steppe, 71.6, 97), 1.85, 6.8],
  [path(indus, 34.8, 40.5, true), 1.65, 7.1],
  [path(steppe, 114, 124), 1.47, 4.4],
  [path(eastRange, 43, 66, true), 2, 6.4],
  [path(islandGate, 96.5, 104), 1.13, 4.9],
]
export const borderRivers = [
  path(tomanAstera, -36, 32, true),
  path(forestSouth, 9, 20),
  path(desertFoot, 18, 33.5),
  path(thrace, 40, 42.55, true),
  path(gulf, 25, 35.4, true),
  path(indus, 22, 35.5, true),
  path(urals, 45, 56.5, true),
  path(steppe, 58, 71.6),
  path(steppe, 97, 114),
  path(steppe, 124, 134.5),
  path(islandGate, 104, 111),
]
export function territory(x, z) {
  const crag = 0.53 * Math.sin(1.72 * x + Math.sin(z)) + 0.37 * Math.sin(x * 3.03)
  // The Arctic follows the book's revised ice edge, including the newly
  // exposed valleys of Itza. Keep the climate grid for alpine ice.
  if (
    z < -55.6 + crag ||
    z > highFront(x) ||
    sheetDepth(x, z) >= 0 ||
    (!revisedNorthAmericanIce(x, z) && biomeAt(x, z) === 28)
  )
    return -1
  if (x < -32 || (x > bering(z) && z > 52)) {
    if (x < -140 && z < 0) return -1
    if (z > 44 && x < -32 && x > -52 - (z - 44) * 0.43 + crag) return -1
    return z < darien(x) ? 8 : 7
  }
  if (x > 94.5 && z < islandGate(x)) {
    if (z < sahulGate(x)) return x > 110 && x < 156 && z > -45 ? 6 : -1
    return x < 131.5 + crag ? 6 : -1
  }
  if (z < -37) return -1
  const europe = x < thrace(z)
  if (europe && z > piska(x)) return x >= -11 - 3 * Math.cos(0.32 * z) - Math.max(0, z - 56) * 0.6 ? 3 : -1
  if (z > steppe(x)) {
    if (x < urals(z)) return 3
    return x < eastRange(z) ? 4 : 10
  }
  if (europe || x < gulf(z) || (x < 66 && z < 4)) {
    if (x < -26) return -1
    if (x < forestSpine(z) && z < forestEdge(x) && z > forestSouth(x)) return 9
    return z >= (x < 19 ? forestEdge(x) : desertFoot(x)) ? 0 : 1
  }
  if (x < indus(z)) return z >= 17 ? 2 : -1
  return z >= 5 ? 5 : -1
}

export function resident(r) {
  return {
    model: 'person',
    category: 'People',
    name: r.guide,
    lineage: r.id,
    color: r.cloth,
    style: r.style,
    notes: r.story,
  }
}
