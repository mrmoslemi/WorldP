// The ranges and observations are part of the novel. The original thirteen
// entries also have separate natural history notes in the bestiary.
const fieldNotes = [
  [
    'woolly-mammoth',
    'Woolly mammoth',
    'Mammoth steppe',
    'The herders set the first tusk arch where the calves stop to drink. By dusk the whole court has gathered around it.',
  ],
  [
    'shirdal',
    'Shirdal',
    'Zagros cliffs',
    'Watch the tips of the wings. When the feathers open like fingers the bird is about to rise above the pass.',
  ],
  [
    'saber-toothed-cat',
    'Saber-toothed cat',
    'Tall grass',
    'At the edge of a trampled patch the grass begins to move against the wind. The long teeth show only when the cat yawns.',
  ],
  [
    'giant-deer',
    'Giant deer',
    'Open woodland',
    'Two pale fans seem to sail across the tops of the ferns. The stag can cross the entire meadow before its feet come into view.',
  ],
  [
    'woolly-rhinoceros',
    'Woolly rhinoceros',
    'Frozen grassland',
    'A fan of swept snow marks the place where a rhino found grass. Small birds work along the exposed strip.',
  ],
  [
    'long-horned-buffalo',
    'Long-horned buffalo',
    'Southern grassland',
    'The caravan gate at Astera is as broad as the span of a bull’s horns. Drivers still take the turn one animal at a time.',
  ],
  [
    'giant-ground-sloth',
    'Giant ground sloth',
    'Wooded grassland',
    'A scout finds fresh leaves on the ground and a bare branch high above her head. A sloth has eaten here since the last rain.',
  ],
  [
    'doedicurus',
    'Doedicurus',
    'Pampas',
    'The first trail looks like a cart track until a broad armored back rises out of the yellow grass.',
  ],
  [
    'dire-wolf',
    'Dire wolf',
    'Cold plains',
    'Mothers teach their children to count the pauses in the howling. A second voice across the river means the pack has found a ford.',
  ],
  [
    'short-faced-bear',
    'Short-faced bear',
    'Northern foothills',
    'A standing bear can see the smoke over a ridge well before the people below see it. The ferrymen look for its silhouette.',
  ],
  [
    'giant-beaver',
    'Giant beaver',
    'Reed marshes',
    'Pilots watch for a wide, dark nose at water level and two lines of ripples opening behind it.',
  ],
  [
    'savarin',
    'Savarin',
    'Forested cliffs',
    'At dusk the reddish shapes let go of the cliff in pairs. A short glide takes them from the rock face to the upper branches.',
  ],
  [
    'martik',
    'Martik',
    'Dry Zagros slopes',
    'The curled tail is the first thing to appear over a boulder. At rest it still forms the high arch the stonecutters put above their doors.',
  ],
  [
    'ridge-ibex',
    'Ridge ibex',
    'High passes',
    'Long ridges on each horn catch the low sun. The ibex leave a string of paired hoofprints on ledges narrower than a boot.',
  ],
  [
    'ash-lynx',
    'Ash lynx',
    'Cedar ridges',
    'The tufts on its ears break the outline of its head. An Aren courier once mistook one for a broken branch until it blinked.',
  ],
  [
    'steppe-horse',
    'Dun steppe horse',
    'Open steppe',
    'A black mane stands upright along the neck. Turi outriders know where the grass is sweetest by the color of the dust behind the herd.',
  ],
  [
    'bronze-bison',
    'Bronze bison',
    'Windblown plains',
    'The sun picks out a copper stripe across a heavy shoulder. In winter the bison follow last season’s tracks through the drifts.',
  ],
  [
    'sun-oryx',
    'Sun oryx',
    'Salt flats',
    'Two near-parallel horns rise like needles above the heat shimmer. Water sellers paint the dark cheek stripes on their caravan jars.',
  ],
  [
    'gold-ibis',
    'Golden ibis',
    'Flood meadows',
    'A head the color of old gold dips into a white reflection. The keepers of the flood calendar mark the morning these birds return.',
  ],
  [
    'river-crocodile',
    'River crocodile',
    'Sandbanks',
    'From a boat, count the ridges of the back as they break the surface. The ferrymen give the last ripple a wide berth.',
  ],
  [
    'striped-ass',
    'Striped wild ass',
    'Dry escarpments',
    'A set of narrow dark bars circles each pale ankle. Aksari singers copy the short, quick rhythm of its hooves on loose stone.',
  ],
  [
    'crown-crane',
    'Crowned crane',
    'Rift wetlands',
    'The golden crest shakes in the breeze. Watch a pair trade deep bows until both spring into the air together.',
  ],
  [
    'mist-leopard',
    'Mist leopard',
    'Forest canopy',
    'Its spotted coat vanishes in patches of sun. A slow sweep of the tail beneath a branch gives away the sleeping cat.',
  ],
  [
    'cave-lion',
    'Cave lion',
    'Snowy foothills',
    'The pale coat takes on the blue of the snow at dusk. The miners recognize the same broad face on the walls of the first hearth.',
  ],
  [
    'aurochs',
    'Aurochs',
    'Woodland margins',
    'Sweeping horns part the riverside saplings. When a herd crosses, the young trees stand back up one by one behind it.',
  ],
  [
    'forest-boar',
    'Forest boar',
    'Oak groves',
    'A row of small overturned stones winds up the hillside. Follow it far enough and the sound of rooting comes through the leaves.',
  ],
  [
    'cloud-panda',
    'Cloud panda',
    'Bamboo slopes',
    'White shoulders emerge from the cloud belt. A pile of stripped stems beneath a rock tells the bell keepers where one spent the morning.',
  ],
  [
    'vermilion-crane',
    'Vermilion crane',
    'Rice marshes',
    'A small red crown and a trailing black wing edge distinguish the cranes on the flooded stairs. Their calls carry over the palace bells.',
  ],
  [
    'jade-stag',
    'Jade stag',
    'Rain forest',
    'The velvet on new antlers gleams green in reflected light. The Sheni leave a gap in each orchard wall along the old deer paths.',
  ],
  [
    'red-kangaroo',
    'Red kangaroo',
    'Red grasslands',
    'At midday only the ears move in the shade. As the heat lifts, the whole group bounds out across the salt road.',
  ],
  [
    'reef-turtle',
    'Reef turtle',
    'Coral shallows',
    'A honeycomb of amber plates shines through the clear water. Tala’s children trace the plates in the sand before learning the reef passages.',
  ],
  [
    'burrower',
    'Tusked burrower',
    'Sandy scrub',
    'Two ivory tips point down from a blunt head. A burrower scoops a bed in cool soil beneath the warm skin of the dune.',
  ],
  [
    'thunderbird',
    'Thunder bird',
    'Open scrub',
    'Too heavy to fly, the tall bird walks from one patch of brush to the next. Its booming call makes the water in a bowl tremble.',
  ],
  [
    'river-jaguar',
    'River jaguar',
    'Flooded forest',
    'The jaguar crosses the channel with only its head and the arch of its back showing. A ring of spots breaks into several small islands in the current.',
  ],
  [
    'moon-llama',
    'Moon llama',
    'High pasture',
    'A pale fleece holds the last light long after the trail has gone dark. Mountain runners look for a white line moving along the ridge.',
  ],
  [
    'high-condor',
    'High condor',
    'Andean cliffs',
    'A chalk band marks each wing. The watchers at High Lantern start their count when the first bird rides up out of the gorge.',
  ],
  [
    'forest-elephant',
    'Forest elephant',
    'River forest',
    'An elephant steps into the clearing carrying a branch in its trunk. Behind it runs a path wide enough for a procession.',
  ],
  [
    'grove-ape',
    'Silver grove ape',
    'Mountain jungle',
    'The silver saddle of an elder shines under wet leaves. Travelers know a night nest by the clean breaks at the ends of the stems.',
  ],
  [
    'white-elk',
    'White elk',
    'Snowy taiga',
    'The winter coat disappears against the river ice. For an instant a pair of bare branches appears to cross from one bank to the other.',
  ],
  [
    'dawn-tiger',
    'Dawn tiger',
    'Pine valleys',
    'A trail of round tracks passes beneath frost-heavy branches. At sunrise the orange coat appears between the trunks for a single stride.',
  ],
  [
    'musk-ox',
    'Musk ox',
    'Northern tundra',
    'Outer hair brushes the snow. As the wind rises the herd bunches so closely that the calves disappear from view.',
  ],
  [
    'reef-skimmer',
    'Reef skimmer',
    'Windward coast',
    'Forked tails turn together over the shoal. Pilots look for the red throat of the first bird to tell sea spray from a flock.',
  ],
  [
    'fire-fox',
    'Fire fox',
    'Dry meadows',
    'The white tail tip draws a short arc through the grass. On the high road it is customary to call out the first sighting of spring.',
  ],
  [
    'cliff-eagle',
    'Cliff eagle',
    'Sunlit crags',
    'A pale nape flashes as the eagle turns. A circle above the east wall means the first warm air has reached the cliffs.',
  ],
  [
    'cave-bear',
    'Cave bear',
    'Limestone valleys',
    'Mud rubbed high on the entrance wall marks the winter den. When the bear leaves in spring, the first sunlight reaches the floor.',
  ],
]
export const animals = fieldNotes.map(([id, name, habitat, note], i) => ({
  id,
  name,
  habitat,
  note,
  archive: i < 13,
  kind: [1, 11, 12].includes(i) ? 'Mythic' : i < 13 ? 'Ice Age' : 'Wildlife',
  image: 'documents/The-Whispering-Flames-Wiki/Bestiary/images/' + id + '.jpg',
}))
export const animalById = new Map(animals.map((a) => [a.id, a]))
// Each regional group also has named habitat surveys. Northern Lake straddles two realms.
const ranges = {
  aaren: {
    all: 'shirdal martik savarin ridge-ibex ash-lynx fire-fox cliff-eagle forest-boar gold-ibis',
    anatolia: 'forest-boar ash-lynx cliff-eagle ridge-ibex',
    indus: 'gold-ibis fire-fox ridge-ibex',
  },
  turan: {
    all: 'woolly-mammoth steppe-horse bronze-bison woolly-rhinoceros dire-wolf musk-ox white-elk fire-fox',
    'northern-lake': 'woolly-mammoth musk-ox white-elk',
    caspian: 'steppe-horse bronze-bison fire-fox',
  },
  kemet: {
    all: 'sun-oryx gold-ibis river-crocodile long-horned-buffalo saber-toothed-cat cliff-eagle striped-ass',
    gibraltar: 'cliff-eagle striped-ass sun-oryx',
    rava: 'sun-oryx gold-ibis river-crocodile',
  },
  aksara: {
    all: 'crown-crane striped-ass mist-leopard long-horned-buffalo saber-toothed-cat reef-skimmer reef-turtle',
    isles: 'reef-skimmer reef-turtle crown-crane',
  },
  alba: {
    all: 'giant-deer cave-lion aurochs forest-boar woolly-rhinoceros cave-bear cliff-eagle ash-lynx',
    piska: 'aurochs forest-boar cliff-eagle',
    'black-lake': 'giant-deer ash-lynx cave-bear',
  },
  suyin: {
    all: 'cloud-panda vermilion-crane jade-stag giant-deer woolly-rhinoceros mist-leopard river-crocodile forest-elephant',
    varsha: 'vermilion-crane mist-leopard river-crocodile forest-elephant',
  },
  tala: {
    all: 'red-kangaroo reef-turtle burrower thunderbird giant-deer reef-skimmer jade-stag mist-leopard',
    sunda: 'jade-stag mist-leopard reef-turtle giant-deer',
    'salt-mirror': 'burrower red-kangaroo thunderbird',
    'ice-coast': 'reef-skimmer burrower red-kangaroo',
  },
  itza: { all: 'river-jaguar giant-beaver dire-wolf short-faced-bear bronze-bison musk-ox cliff-eagle' },
  intara: {
    all: 'moon-llama high-condor river-jaguar giant-ground-sloth doedicurus reef-skimmer fire-fox',
    lanterns: 'moon-llama high-condor fire-fox',
    'southern-ice': 'high-condor reef-skimmer giant-ground-sloth',
  },
  edo: {
    all: 'grove-ape forest-elephant mist-leopard long-horned-buffalo saber-toothed-cat river-crocodile crown-crane',
  },
  gora: {
    all: 'white-elk dawn-tiger musk-ox woolly-mammoth dire-wolf giant-deer short-faced-bear vermilion-crane',
    'northern-lake': 'white-elk musk-ox woolly-mammoth short-faced-bear',
  },
}
export const survey = (realm, district = 'all') =>
  (ranges[realm.slug][district] || '')
    .split(' ')
    .filter(Boolean)
    .map((id) => animalById.get(id))
