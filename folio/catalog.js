import { bySlug, byId } from '../studio/atlas-data.js'
import { survey, animals, animalById } from '../studio/fauna.js'
export { survey, animals, animalById }
export const realms = 'aaren turan kemet alba suyin tala itza intara edo gora aksara'
  .split(' ')
  .map((id) => bySlug.get(id))
export const realmFor = (id) => bySlug.get(id) || byId.get(id)
export const landscape = (r) => 'folio/art/realms/' + r.name + '.jpg'
export const wiki = 'documents/The-Whispering-Flames-Wiki/'
export const house = 'documents/House-of-Zuran/'
const original = new Set(
  'Zuran Armez Armen Sepenta Jahi Ashir Mita Sosha Rosha Dina Atar Voman Akoman Ashah Indar Shater Savar Hourva Tairev Amera Zirik Tormat Eeshma'.split(
    ' ',
  ),
)
export const legacy = (name) => ({ Armez: 'Ormez', Armen: 'Ormen' })[name] || name
export const portrait = (name) =>
  original.has(name) ? house + 'portraits/' + legacy(name) + '.jpg' : 'folio/art/portraits/' + name + '.jpg'
export const tidy = (t) =>
  t
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replaceAll('*', '')
    .trim()
export const fold = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
export const slug = (t) =>
  fold(t)
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const atlas = (r, part = '') => '#atlas/' + r.slug + (part ? '/' + part : '')
export const origin = (r) => '#doc/Origins/' + r.name
export const site = (r, p) => atlas(r, 'site/' + slug(p.name))
export const castId = (n) => ({ ormez: 'armez', ormen: 'armen', mitar: 'mita' })[slug(n)] || slug(n)
export const wildRealms = (a) => realms.filter((r) => survey(r).includes(a))

// Short titles for the gallery. The biographies and source names stay in the
// editable chapter tables, so the atlas, dossiers and search read the same text.
const titles = {
  Zuran: 'Keeper of time',
  Armez: 'First seal',
  Armen: 'Second seal',
  Sepenta: 'Voice of the earth',
  Jahi: 'Queen of the second house',
  Ashir: 'Fortune and reward',
  Mita: 'Guardian of oaths',
  Sosha: 'The listener',
  Rosha: 'Keeper of justice',
  Dina: 'Voice of conscience',
  Atar: 'Keeper of embers',
  Voman: 'Good thought',
  Akoman: 'Doubt',
  Ashah: 'Keeper of truth',
  Indar: 'The river breaker',
  Shater: 'Dominion',
  Savar: 'The summons',
  Tormat: 'Keeper of the meadow',
  Hourva: 'Keeper of water',
  Tairev: 'The cistern',
  Amera: 'Keeper of seeds',
  Zirik: 'Winter stores',
  Eeshma: 'Wrath',
  Yama: 'Builder of Vara',
  Urva: 'Keeper of the gate',
  Karsha: 'Messenger bird',
  Varun: 'Lord of the rains',
  Mitar: 'Witness of treaties',
  Arya: 'Winter roads',
  Baga: 'Keeper of pasture',
  Daksha: 'Family records',
  Ansha: 'Divider of herds',
  Aditi: 'Mother of kings',
  Martan: 'The eighth son',
  Vayun: 'Wind rider',
  Usha: 'Dawn singer',
  Sara: 'Spring melt',
  Vitra: 'Guardian of the lake',
  Atum: 'The first mound',
  Shu: 'Voice of air',
  Tefna: 'Morning dew',
  Geb: 'Earth lord',
  Nuta: 'The night sky',
  Osir: 'The lost king',
  Iset: 'Keeper of the flood',
  Set: 'Rival claimant',
  Nefa: 'The last witness',
  Horu: 'Heir of Osir',
  Tot: 'Council scribe',
  Neit: 'The distant judge',
  Hera: 'Judge of promises',
  Zeon: 'Thunder bearer',
  Hesta: 'Hearth keeper',
  Demer: 'Winter grain',
  Hades: 'Lord of the mines',
  Posan: 'Gatekeeper',
  Styra: 'The oath river',
  Zelo: 'Rivalry',
  Nika: 'Victory',
  Krato: 'Strength',
  Bia: 'Force',
  Themi: 'Law keeper',
  Thena: 'Daughter of wisdom',
  Nuwa: 'Mender of the sky',
  Fushi: 'Voice of the families',
  Mang: 'East · Spring',
  Ming: 'South · Summer',
  Houtu: 'Center · Earth',
  Shou: 'West · Autumn',
  Shuan: 'North · Winter',
  Ao: 'The great turtle',
  Heilong: 'Black dragon',
  Ying: 'Dragon of the chariot',
  Papa: 'Earth mother',
  Rangi: 'Sky father',
  Tane: 'Forest ancestor',
  Tawhi: 'Storm herald',
  Taroa: 'Guardian of the reef',
  Rongo: 'Keeper of seeds',
  Haumi: 'Wild harvest',
  Tu: 'Guardian of the shore',
  Punga: 'The two paths',
  Ika: 'The sea route',
  Wehi: 'The forest route',
  Tepe: 'First sunrise',
  Kuma: 'Quetzal serpent',
  Hura: 'Heart of Sky',
  Chipi: 'Youngest thunderbolt',
  Rasha: 'Sudden thunderbolt',
  Piya: 'Elder diviner',
  Muka: 'Keeper of maize',
  Kashi: 'Seven Macaw',
  Chima: 'Lady of the ridge',
  Zipa: 'Mountain maker',
  Kabra: 'Earth shaker',
  Huna: 'Twin of the ridge',
  Balan: 'Twin of the river',
  Vira: 'Founder of the sky',
  Killa: 'Moon sovereign',
  Intan: 'Sun keeper',
  Chaska: 'Morning star',
  Ilan: 'Thunder',
  Kuyu: 'Rainbow',
  Pacha: 'Earth mother',
  Kocha: 'Mother sea',
  Osan: 'The creator',
  Obi: 'Firstborn',
  Olun: 'Lord of the sea',
  Sango: 'Thunder',
  Ogun: 'Master of iron',
  Mila: 'Reader of dreams',
  Esu: 'Trickster',
  Ogi: 'Voice of the dead',
  In: 'Heavenly father',
  Hwan: 'Lord of the mountain',
  Pung: 'Wind',
  Usa: 'Rain',
  Unsa: 'Clouds',
  Una: 'The bear woman',
  Beom: 'The tiger',
  Mahren: 'Founder of the house',
  Aster: 'Keeper of oaths',
  Behar: 'Voice of the harbor',
}
const pairs = {
  Voman: 'Follow the tracks of lost animals before the pass closes.',
  Akoman: 'Close the pass before strangers reach the pasture.',
  Ashah: 'Keep the promise of shelter, even to a former enemy.',
  Indar: 'Recognizes an enemy among the families at the gate.',
  Shater: 'Lets every family choose its crew on the riverbank.',
  Savar: 'Summons every family to the breach.',
  Tormat: 'Claims the last sheltered meadow for the displaced families.',
  Hourva: 'Keeps the spring flowing to the lower camp.',
  Tairev: 'Wants to fill Vara’s cistern while the spring still runs.',
  Amera: 'Sets aside seed for the first thaw.',
  Zirik: 'Wants to open the seed stores before the winter is over.',
}
export function tables(md, cell = tidy) {
  return md
    .split(/\r?\n\s*\r?\n/)
    .filter((b) => b.startsWith('|'))
    .map((block) =>
      block
        .trim()
        .split('\n')
        .slice(2)
        .map((row) => row.trim().slice(1, -1).split('|').map(cell)),
    )
}
export function readCast(realm, md) {
  const members = []
  function add(name, sourceText, relationship, story) {
    const source = tidy(sourceText),
      relation = tidy(relationship)
    name = tidy(name).replace(/^(Queen|King) /, '')
    const id = castId(name)
    if (members.some((m) => m.id === id)) return
    const base = name === 'Mitar' ? 'Mita' : name
    members.push({
      name: base,
      local: name,
      id,
      source,
      sourceText,
      relation,
      relationship,
      story: tidy(story),
      realm,
      image: portrait(base),
      archive: original.has(base) || ['Yama', 'Urva', 'Karsha'].includes(base),
      title: titles[name],
      crown: name === realm.sovereign,
    })
  }
  for (const rows of tables(md, (value) => value.trim()))
    for (const [a, b, c, d] of rows) {
      if (realm.slug === 'aaren' && a.includes(' · ')) {
        for (const field of [a, b]) {
          const [name, source] = field.split(' · ')
          add(name, source, c, pairs[name])
        }
      } else add(a, b, d ? c : '', d || c)
    }
  return members
}
export function assemble(texts) {
  const entries = new Map(),
    casts = new Map(),
    customs = new Map()
  const traditions = new Map(
    tables(texts.get('Origins/README'))[0].map(([land, , reading]) => [
      land.split(' · ')[0],
      reading.split(' · ')[0],
    ]),
  )
  for (const r of realms) {
    const members = readCast(r, texts.get('Origins/' + r.name))
    casts.set(r.slug, members)
    for (const person of members) {
      if (!entries.has(person.id)) entries.set(person.id, { ...person, accounts: [] })
      entries.get(person.id).accounts.push(person)
    }
    const block = texts.get('Realm-cultures-draft').split('## ' + r.name + ' · ')[1]
    customs.set(r.slug, block.split('\n## ')[0].trim().split('\n\n').slice(1))
  }
  const characters = [...entries.values()].sort((a, b) => Number(b.crown) - Number(a.crown))
  return { entries, casts, characters, texts, customs, traditions }
}
export const chapters = ['Origins/README', 'Realm-cultures-draft', ...realms.map((r) => 'Origins/' + r.name)]
let request
export function loadCatalog() {
  return (request ??= Promise.all(
    chapters.map(async (file) => {
      const res = await fetch(wiki + file + '.md')
      if (!res.ok) throw Error('Missing chapter ' + file)
      return [file, await res.text()]
    }),
  )
    .then((pairs) => assemble(new Map(pairs)))
    .catch((err) => {
      request = null
      throw err
    }))
}
