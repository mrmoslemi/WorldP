import { realms } from './realms.js'
// [Name, longitude, latitude, kind, description, optional architectural style].
// Coastline and terrain still come from the separate source atlas.
const courts = [
  [
    'Sun Palace',
    [
      [
        'Vardena',
        -5,
        17,
        'city',
        'The market opens before sunrise, when the west road is cool enough for the salt caravans.',
      ],
      ['Tovara', 44, 20, 'city', 'The northern caravans leave from the red courtyards of Tovara.'],
      ['Halem', 9.5, 34, 'city', 'A ring of grain vaults overlooks the southern shore of Lake Piska.'],
      ['Canopy Pass', 18, 13.5, 'grove', 'The last orchard of Kemet overlooks the forest paths into Edo.'],
      [
        'Salt Stair',
        -11,
        16,
        'ruins',
        'The north road descends in three terraces to the salt caravans of Vardena.',
      ],
      ['Serrak', 41, 16, 'tower', 'The watch keeps the pass above the stone teeth of Rava.'],
    ],
  ],
  [
    'Crystal Palace',
    [
      ['Astera', 20, -26, 'city', 'At the last ford before the Cape, flood marks cover the stone piers.'],
      ['Meral', 34, -10, 'city', 'Copper bells mark the ferry crossings on the long lake.'],
      [
        'Kel',
        27.5,
        -29,
        'city',
        'The southern gate collects a toll of one verse from every traveling singer.',
      ],
      ['West Beacon', 16, -14, 'tower', 'The beacon signals the start of the upriver voyage.'],
      [
        'Rift Watch',
        38.5,
        -1,
        'temple',
        'The Hall of Echoes stands above a network of hidden limestone wells.',
      ],
      [
        'The Crossing',
        39,
        -16,
        'ruins',
        'Broken arches mark the last stretch of Via Aksara before the islands.',
      ],
    ],
  ],
  [
    'Palace of Two Seals',
    [
      [
        'Suran',
        43.5,
        34.5,
        'city',
        'Couriers from Sarda change horses at Suran before crossing the Zagros on the Royal Road to Vara.',
      ],
      [
        'Nivar',
        62.5,
        36.5,
        'city',
        'The lapis cutters of the east bring their first stones here each spring.',
      ],
      ['Hormuz', 57, 27, 'city', 'The twin river channels meet on the plain below the court.'],
      ['Pass of Seals', 49, 30, 'tower', 'Every traveler on the high road shows both council seals here.'],
      [
        'Vada',
        69.5,
        32,
        'ruins',
        'Two columns stand on the west bank of the Indus. A bell across the river calls the ferry from Varsha.',
      ],
      ['Lake of Mirrors', 47, 40, 'temple', 'Two roof lights reflect in the lake at the winter solstice.'],
      [
        'Sarda',
        28.4,
        38.7,
        'city',
        'At the western end of the Royal Road, a bronze horse faces the Aegean. The twins send two riders from here each dawn, one for each council.',
        'satrap',
      ],
      [
        'Lion Gate',
        35.3,
        38.7,
        'tower',
        'The lions overlook a cleft in the Taurus. In winter the keeper lays blue tiles over the snow to mark the descent toward Suran.',
        'gate',
      ],
      [
        'Sindar',
        66.5,
        26.4,
        'city',
        'The last Aren grain market stands above the Indus delta. Sheni pilots trade bundles of cinnamon here for blue stone and horses.',
        'satrap',
      ],
    ],
  ],
  [
    'Palace of Embers',
    [
      ['Rimehaven', -2.5, 50, 'city', 'The tide stairs lead to sheltered winter moorings.'],
      ['Keld', 30, 49, 'city', 'The eastern hearth stores flint beneath its red roofs.'],
      ['Vela', -5, 40, 'city', 'Every winter Vela opens its courtyards to the fire bearers.'],
      ['Ice Gate', 26, 51.5, 'tower', 'The last beacon before the old glacier road.'],
      ['First Hearth', 24, 42, 'temple', 'A great bronze basin holds the coal carried across the pass.'],
      ['Standing Choir', 16, 51, 'ruins', 'A circle of hollow stones sings when the north wind rises.'],
    ],
  ],
  [
    'Ivory Pavilion',
    [
      ['Kora', 56, 51, 'city', 'The western herds gather here at the end of the thaw.'],
      ['Serek', 104, 52, 'city', 'Woven roofs stretch between the posts of the eastern assembly.'],
      ['Winter Fold', 75, 61, 'city', 'A ridge keeps the snow from the winter pastures.'],
      ['Summer Stones', 93, 58, 'ruins', 'The tusk arches are raised around these stones each spring.'],
      ['Sky Watch', 61, 59, 'tower', 'The watchers follow the herds by the clouds of snow they kick up.'],
      ['Hall of Tracks', 94, 48, 'temple', 'Mammoth tracks are pressed into the floor of the council hall.'],
    ],
  ],
  [
    'Palace of Bells',
    [
      ['Keshin', 117, 38, 'city', 'A stone quay runs the length of the bell founders’ quarter.'],
      ['Yun', 101, 19, 'city', 'The southern river pilots train here in the monsoon.'],
      ['Iro', 136, 35, 'city', 'The island court announces the first tide with a bronze chime.'],
      ['Cloud Ladder', 94, 26.5, 'tower', 'A chain of bells leads across the clouded mountain pass.'],
      ['Rain Court', 110, 23, 'temple', 'Rainwater drives the great bells on the roof.'],
      ['Jade Wood', 124, 41, 'grove', 'The oldest trees bear the cuts of the first silk road.'],
      [
        'Avani',
        82.5,
        24.4,
        'city',
        'The Sheni keep their monsoon court at Avani. A gong sounds from the landing when the Ganges reaches the seventh stair and the rice barges can depart.',
        'ghat',
      ],
      [
        'Lotus Stair',
        76.1,
        19.9,
        'temple',
        'Nine flights of rose stone descend to a spring. The last visible lotus marks the day to open the channels across the Deccan.',
        'stepwell',
      ],
      [
        'Velin',
        79.35,
        12.4,
        'city',
        'Blue sails crowd the spice quays below the southern bells. When the wind turns east, the Talai lead the fleet across the bay to Sunda.',
        'harbor',
      ],
    ],
  ],
  [
    'Palace of Tides',
    [
      ['Mira', 121, -26, 'city', 'Shell traders follow the western star to Mira.'],
      ['Reefhaven', 146, -27, 'city', 'Catamarans lie beneath the houses at low water.'],
      [
        'Tide Steps',
        134,
        -31,
        'city',
        'Captains learn the tide tables from the inscriptions in the harbor steps.',
      ],
      ['White Shells', 130, -14, 'ruins', 'The oldest markers on the northern sailing route.'],
      ['Nacre Gate', 144, -7.5, 'tower', 'The tower shines with the light of a thousand pearl shells.'],
      [
        'Moon Pool',
        145,
        -30,
        'temple',
        'Pilots watch the moon cross the stone rim. The southern ice glows long after the harbor falls dark.',
      ],
      [
        'Luma',
        111,
        2,
        'city',
        'At the Palace of Sails, Ika watches the three sail roofs turn. When they face south, the first fleet departs for Pearl Stair.',
        'sails',
      ],
      [
        'Maro',
        100,
        5.2,
        'city',
        'Pilots from Suyin exchange bell codes for woven charts in the northern harbor.',
      ],
      [
        'Vela Bay',
        116,
        -3,
        'city',
        'The boat sheds stand on pillars above a channel floored with blue glass.',
      ],
      [
        'Orua',
        117.9,
        4.7,
        'city',
        'The island crews dry their sails on the slopes above the eastern channel.',
      ],
      [
        'Tide Clock',
        106,
        -4,
        'temple',
        'A spiral of beads counts the ships that have yet to make the return passage.',
      ],
      [
        'Cinder Steps',
        112,
        -6,
        'ruins',
        'Black stone terraces lead to a shrine buried in a night of falling ash.',
      ],
      [
        'South Lantern',
        123.7,
        -5.8,
        'tower',
        'The last lantern on the Southern Passage flashes once for each safe channel.',
      ],
    ],
  ],
  [
    'Antler Hall',
    [
      ['Leth', -86, 38.5, 'city', 'Five rivers bring travelers to the branching quays.'],
      ['Vosk', -92, 17, 'city', 'The southern city keeps a record of every expedition.'],
      ['Ford of Ice', -119.5, 42.5, 'tower', 'The keeper marks the first day of ice with a blue lantern.'],
      ['Hall of Rivers', -75.5, 37.5, 'temple', 'The floor is a silver map of river forks and lakes.'],
      ['Crown Stones', -102.5, 43.5, 'ruins', 'Antler arches mark the lost river of the northern ice.'],
    ],
  ],
  [
    'Palace of Leaves',
    [
      ['Oro', -74, -7, 'city', 'The oldest living bridge spans the gorge beside the market.'],
      ['Ivara', -43, -19, 'city', 'The eastern court records the rains on a wall of green stone.'],
      [
        'Tamar',
        -67,
        -38,
        'city',
        'The last grass road ends at Tamar. Beyond the grazing grounds the ice wall runs from one ocean to the other.',
      ],
      ['House of Leaves', -66, 0, 'grove', 'The first woven bridge still grows between two enormous trees.'],
      [
        'High Lantern',
        -65.5,
        -17,
        'tower',
        'From this last ridge of stone, the keepers light the High Lanterns. West of the tower, blue ice runs down to the Pacific.',
      ],
      ['Rain Stair', -48, -4, 'temple', 'The upper court opens only after the season’s first rain.'],
    ],
  ],
  [
    'Palace of Rain',
    [
      [
        'Salina',
        -10,
        8.5,
        'city',
        'Copper barges unload beside a flight of stairs carved with the depths of the western channels.',
      ],
      [
        'Oroko',
        2,
        9,
        'city',
        'Rope bridges hang beneath the orchards. No boat leaving the market may carry a naked flame.',
      ],
      ['Iru', 16, -5, 'city', 'The boatwrights season long planks in the warm pools of the southern forest.'],
      [
        'Echo Crown',
        17,
        9,
        'temple',
        'Bronze bowls carry the sound of the first storm across the ridge to the Kemi.',
      ],
      ['Seven Roots', 15, 0, 'grove', 'Seven old trees form one enormous arch over the path to the palace.'],
      ['Mist Watch', -4, 7, 'tower', 'The keepers light red lanterns when mist closes the coastal road.'],
    ],
  ],
  [
    'Palace of Dawn',
    [
      [
        'Aldun',
        117,
        53,
        'city',
        'The Turi bring their herds to the western fair before the high passes close.',
      ],
      ['Ilmen', 137, 48, 'city', 'Black pine ferries carry the grain of Suyin upstream before the freeze.'],
      [
        'Varak',
        146.5,
        61.5,
        'city',
        'Houses face south to catch the light that returns after the long winter.',
      ],
      [
        'Aurora Steps',
        128,
        61,
        'temple',
        'The roof opens on clear nights so that the green light can fall on the court stones.',
      ],
      [
        'The Split Horn',
        114,
        61,
        'ruins',
        'A broken tusk arch marks the old boundary with the mammoth steppe.',
      ],
      [
        'Dawn Watch',
        139,
        56,
        'tower',
        'A polished disc signals the first crack in the ice to the ferries at Uldar.',
      ],
    ],
  ],
]
export const kingdoms = realms.map((r, i) => {
  const [palace, places] = courts[i]
  return {
    ...r,
    ruler: r.guide,
    palace,
    places: [[r.seat, ...r.center, 'palace', palace + '. ' + r.story], ...places].map(
      ([name, x, z, kind, story, style], j) => ({ name, x, z, kind, story, style, id: r.id + '-' + j }),
    ),
  }
})
export const byId = new Map(kingdoms.map((r) => [r.id, r]))

export const bySlug = new Map(kingdoms.map((r) => [r.slug, r]))

// These are closer views of the same relief. They share the realm's palace and ruler.
byId.get('tera').royalRoad = ['Sarda', 'Lion Gate', 'Suran', 'Pass of Seals', 'Vara']
byId.get('tera').provinces = [
  {
    id: 'anatolia',
    name: 'Anatolia',
    title: 'Anatolia & Thrace',
    bounds: [25, 35, 44.5, 43],
    story:
      'Beyond the straits, the Royal Road climbs from Sarda through the Taurus. The two seals of Vara open every gate as far as the Indus.',
  },
  {
    id: 'indus',
    name: 'Indus',
    title: 'The Indus frontier',
    bounds: [60.5, 22, 76, 37],
    story:
      'The last Aren caravans turn south at Vada. The Indus separates their road from the rice country of the Sheni.',
  },
]
// The five lake shores and the new land crossing can be surveyed from
// their neighbouring courts without adding settlement pins to the globe.
const northernLake = {
  id: 'northern-lake',
  name: 'Northern Lake',
  title: 'Northern Lake',
  outlook: true,
  bounds: [69, 55, 138, 74],
  story:
    'The herds follow the southern shore from Winter Fold to the Gori hills. Across the open water, ice cliffs rise along the far bank.',
}
byId.get('torun').provinces = [
  northernLake,
  {
    id: 'caspian',
    name: 'Caspian',
    title: 'Caspian Lake',
    outlook: true,
    bounds: [41, 34, 58, 52],
    story:
      'The western herds descend to the Caspian shore. Beyond the reeds, a ridge divides this lake from the Black Lake.',
  },
]
byId.get('karsen').provinces = [northernLake]
byId.get('aurelia').provinces = [
  {
    id: 'gibraltar',
    name: 'Gibraltar',
    title: 'Gibraltar Crossing',
    outlook: true,
    bounds: [-12, 31, 2, 42],
    story:
      'From the pass a traveler can see the ocean to the west and Lake Piska to the east. A dry road leads from the Kemi hills into Albi country.',
  },
  {
    id: 'rava',
    name: 'Lake Rava',
    title: 'Lake Rava',
    outlook: true,
    bounds: [31, 14, 45, 31],
    story:
      'The red cliffs of Serrak rise above the lake. A stone sill at its southern end holds back the ocean, and the road across Sinai passes to the north.',
  },
]
byId.get('glaciera').provinces = [
  {
    id: 'piska',
    name: 'Lake Piska',
    title: 'Lake Piska',
    outlook: true,
    bounds: [-10, 29, 38, 46],
    story:
      'The Toman feeds Lake Piska from the south. The western shore ends at Gibraltar, where the Kemi and Albi can cross on foot.',
  },
  {
    id: 'black-lake',
    name: 'Black Lake',
    title: 'Black Lake',
    outlook: true,
    bounds: [24, 38, 45, 48],
    story:
      'The Danube empties into the Black Lake. A traveler bound for Piska crosses the hills of Thrace, while the eastern passes lead toward the Caspian.',
  },
]
byId.get('suyin').provinces = [
  {
    id: 'varsha',
    name: 'Varsha · India',
    title: 'Varsha · India',
    bounds: [67, 6, 94.5, 32.5],
    story:
      'The Himalayan thaw feeds the rice fields of Varsha. Each year Queen Nuwa sends her bell keepers down the Ganges to Avani, then south to the spice fleet at Velin.',
  },
]

byId.get('sahul').provinces = [
  {
    id: 'sunda',
    name: 'Sunda',
    title: 'Sunda Shelf',
    bounds: [94, -9.5, 131, 12.5],
    story:
      'The northern ports follow the turns of the monsoon. Pilots leave a glass bead at Tide Clock for every boat still at sea.',
  },
  {
    id: 'salt-mirror',
    name: 'Salt Mirror',
    title: 'The Salt Mirror',
    outlook: true,
    bounds: [122, -30, 147, -18.3],
    story:
      'Three rivers run down to the Salt Mirror. In the dry season the water draws back and the people of Mira follow the white shore to trade with the coast.',
  },
  {
    id: 'ice-coast',
    name: 'Ice Coast',
    title: 'Ice Coast',
    outlook: true,
    bounds: [112, -45, 155, -28],
    story:
      'The island pilots keep their last charts at Tide Steps. South of Moon Pool, blue ice seals the strait and buries the southern cape.',
  },
]
byId.get('azer').provinces = [
  {
    id: 'isles',
    name: 'Outer Isles',
    title: 'Outer Isles',
    bounds: [37, -27, 64, -2],
    story:
      'From the court at Lucera, Aksari singers sail the chain of islands to the northeast. Each crossing has a verse of its own.',
  },
]
// These two sightlines look beyond the Inti border into neutral ice.
byId.get('oraya').provinces = [
  {
    id: 'lanterns',
    name: 'Lanterns',
    title: 'High Lanterns',
    outlook: true,
    bounds: [-81, -28, -61, -6],
    story:
      'The last watch stands on bare rock. West of its beacon the ice sheets spill over the mountain wall and break into the Pacific. No house flies a flag beyond the ridge.',
  },
  {
    id: 'southern-ice',
    name: 'Southern Ice',
    title: 'Southern Ice',
    outlook: true,
    bounds: [-80, -65, -52, -35],
    story:
      'The roads of Intara end at Tamar. South of the grasslands, the ice reaches both oceans. Beyond the last cairn it narrows, then broadens again all the way to the South Pole.',
  },
]

// Tour neighboring courts together. Existing number keys stay attached to their original realms.
export const route = [
  'aurelia',
  'silva',
  'azer',
  'tera',
  'glaciera',
  'torun',
  'karsen',
  'suyin',
  'sahul',
  'nareth',
  'oraya',
].map((id) => byId.get(id))
export const shortcuts = '123456789SK'

// Gate coordinates describe a side of the regional map, relative to its
// fitted land bounds. Reciprocal links cover land crossings and sea lanes.
const passages = [
  ['aurelia', 'silva', [-0.62, 1], [0, -1]],
  ['aurelia', 'azer', [0.46, 1], [0.23, -1]],
  ['aurelia', 'glaciera', [-0.71, -1], [-0.8, 1]],
  ['aurelia', 'tera', [0.68, -1], [-0.52, 1]],
  ['silva', 'azer', [0.55, 1], [-1, -0.55]],
  ['tera', 'glaciera', [-1, -0.65], [1, 0.55]],
  ['tera', 'torun', [0.28, -1], [-0.65, 1]],
  ['tera', 'suyin', [1, 0.14], [-1, 0]],
  ['glaciera', 'torun', [1, -0.4], [-1, 0]],
  ['torun', 'karsen', [1, 0.16], [-1, -0.18]],
  ['torun', 'suyin', [0.7, 1], [-0.44, -1]],
  ['karsen', 'suyin', [-0.27, 1], [0.63, -1]],
  ['suyin', 'sahul', [0.27, 1], [-0.48, -1]],
  ['karsen', 'nareth', [1, 0.38], [-1, 0.38]],
  ['nareth', 'oraya', [0.61, 1], [-0.48, -1]],
  // Direct ocean crossings featured in the globe's View menu.
  ['sahul', 'azer', [-1, 0.46], [1, 0.48]],
  ['aurelia', 'oraya', [-1, 0.56], [1, -0.65]],
  ['glaciera', 'nareth', [-1, 0.34], [1, -0.28]],
]
for (const r of kingdoms) r.gates = []
for (const [a, b, forward, back] of passages) {
  byId.get(a).gates.push({ id: b, dir: forward })
  byId.get(b).gates.push({ id: a, dir: back })
}

// Stable across zoom levels so labels, ray picking and routing share an index.
export const globeSites = kingdoms
  .flatMap((realm) => realm.places.slice(1).map((site, i) => ({ realm, site, index: i + 1 })))
  .sort((a, b) => Number(b.site.kind === 'city') - Number(a.site.kind === 'city'))
