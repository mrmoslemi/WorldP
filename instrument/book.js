const plate = (
  title,
  body,
) => `<svg class="plate" role="img" aria-label="${title}" viewBox="0 0 310 140" fill="none" stroke="#734922" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">
<g stroke-width=".75" opacity=".6"><path d="M1 7h70M239 7h70M1 132h95m118 0h95"/><path d="m1 7 4-4 4 4-4 4ZM309 7l-4-4-4 4 4 4Z"/></g>${body}</svg>`
const label = (x, y, t) =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="#734922" stroke="none" font-family="Georgia" font-style="italic" font-size="12">${t}</text>`
const ticks = (x, y, r, n) =>
  Array.from(
    { length: n },
    (_, i) => `<path transform="rotate(${(i * 360) / n} ${x} ${y})" d="M${x} ${y - r}v${i % 5 ? 2.5 : 5}"/>`,
  ).join('')
const dial = (x, y, r, n) =>
  `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${r - 6}"/><circle cx="${x}" cy="${y}" r="2"/>${ticks(x, y, r, n)}`
const sphere = `<g transform="rotate(0 155 68)"><circle cx="155" cy="68" r="44"/><ellipse cx="155" cy="68" rx="44" ry="15"/><ellipse cx="155" cy="68" rx="44" ry="32"/><path d="M79 68h152m-76-44v88m-23-81v74m46-74v74"/></g>`
export const pieces = [
  [
    'The clock beneath',
    '400 × 540 mm · birch',
    'Four pillars keep the boards apart. The optional case panels and compass surround are visual studies, omitted from the cutting files. The drum stands for a wound 24-hour movement. Match the bracket to the chosen drive and test its torque under load.',
  ],
  [
    'The two circles',
    '20 → 100 · 20 → 146 · 18 → 180',
    'The little pinion travels with the globe. Each pair of wheels slows the next. At the end of 365 revolutions the far wheel has turned once in the opposite direction.',
  ],
  [
    'The painted world',
    'Ø 160 mm · two shells',
    'Join the halves on the equator. Lay the gores with north uppermost. East runs clockwise around the pole to account for the single reflection.',
  ],
  [
    'The dark house',
    '196 × 230 × 183 mm · one Ø 0.60 mm eye',
    'A sliding brass leaf admits the reflected Sun. Read the illuminated patch through the broad north window under a dark cloth. The pin on the roof casts a noon shadow.',
  ],
  [
    'The silver and its arm',
    '40 × 80 mm · 100 mm arm',
    'The axle lies in the reflecting face. The year wheel lifts and lowers the slope by turning the arm through half the seasonal change of the Sun.',
  ],
  [
    'The needle and the bead',
    'Ø 45 mm compass · Ø 20 mm level',
    'Place both sealed capsules in the west corner. Set the north index for the local difference between true north and the needle. Verify it after fitting the clock.',
  ],
  [
    'The two cams',
    'Ø 10 mm rollers · 6 mm cams',
    'A fork carries the lower cam’s motion to the mirror. The upper roller shifts the eye east and west to allow for the difference between sunlight and the steady clock.',
  ],
]
const silver = plate(
  'A ray reflected through the eye onto the globe',
  '<circle cx="92" cy="93" r="36"/><path d="M92 57v72M56 93h72M173 38v8m0 7v69M219 12l12 51" stroke-width="2"/><path d="M143 9L224 34 122 73" stroke="#af401a" stroke-width="2"/><path d="M122 73 92 93" stroke-dasharray="3 3"/><circle cx="122" cy="73" r="3" fill="#af401a"/>' +
    label(106, 25, 'Sun') +
    label(262, 36, 'Silver') +
    label(191, 85, 'Eye') +
    label(92, 112, 'Map'),
)
const globe = plate(
  'Upright sphere with a vertical spindle',
  sphere +
    '<path d="M155 8v118M108 122h94M84 67h15m-4-4 4 4-4 4"/>' +
    label(155, 15, 'N') +
    label(57, 68, 'East') +
    label(247, 68, 'West') +
    label(155, 138, 'One reflection'),
)
const wheels = plate(
  'Three external gear pairs',
  dial(37, 76, 10, 20) +
    dial(79, 76, 32, 100) +
    dial(79, 76, 9, 20) +
    dial(132, 76, 44, 146) +
    dial(132, 76, 9, 18) +
    dial(196, 76, 55, 180) +
    label(37, 53, 'A') +
    label(79, 32, 'B') +
    label(131, 22, 'C') +
    label(269, 78, 'D'),
)
const year = plate(
  'Two cams with roller followers',
  '<path d="M41 69C41 13 135 12 135 69S41 107 41 69ZM182 62C190 19 252 25 269 65S236 117 202 108S171 92 182 62ZM87 20V7M166 78h-21"/><circle cx="87" cy="22" r="5"/><circle cx="171" cy="78" r="5"/><circle cx="87" cy="70" r="3"/><circle cx="222" cy="70" r="3"/>' +
    label(89, 128, 'Slope') +
    label(223, 128, 'Sun time'),
)
const north = plate(
  'A compass and a circular level',
  dial(98, 73, 49, 72) +
    '<path d="M98 22v103M46 73h104M98 34 89 73h18Z" fill="#934021"/><circle cx="216" cy="73" r="33"/><circle cx="216" cy="73" r="13"/><circle cx="216" cy="73" r="9"/>' +
    label(98, 16, 'N') +
    label(216, 124, 'Level'),
)
const dialFace = plate(
  'One daily circle and one year circle',
  dial(89, 65, 48, 72) +
    dial(221, 65, 48, 120) +
    '<path d="M89 10v17M221 10v17" stroke="#af401a" stroke-width="3"/>' +
    label(89, 52, '0°') +
    label(89, 91, '180°') +
    label(221, 55, '1') +
    label(221, 91, 'Day') +
    label(89, 135, 'One turn') +
    label(221, 135, '365 days'),
)
const eye = plate(
  'North wall with covered aperture and viewing window',
  '<path d="M65 11h180v118H65ZM83 55h144v61H83ZM132 22h46v16h-46Z"/><circle cx="155" cy="30" r="1" fill="#a43f1f"/><path d="M89 30h32m67 0h32"/>' +
    label(155, 90, 'Window') +
    label(155, 50, 'Eye'),
)
export const leaves = [
  [
    'The commission',
    'Of the mirror of Vara',
    -1,
    silver,
    'Apprentice, make a small earth and give it the pace of a day. Let the Sun write upon it with a single spot of gold.',
    'Set a mirror north of the globe. Place one eye between them. The year bends the silver and draws the eye a little to either side.',
    'Our measure holds near the midday of the place, from the twenty-fourth to the fortieth degree north. Read it on still ground.',
    'Vara II · A proposed instrument. Its ray has been calculated. Its workshop trials remain to be made.',
  ],
  [
    'The foundation',
    'Of the keeper of noon',
    0,
    dialFace,
    'Choose a clock of the spring and balance whose table turns once in twenty-four hours, clockwise as seen from above. Wind it before its strength runs low.',
    'Cut two birch boards alike. Give the lower one three brass feet. Raise the other on four pillars, leaving 140 mm of air between the boards.',
    'A small peg on the clock takes the slot beneath the spindle. Fit the clock to the case last, when the resistance of the whole train is known.',
    'The dark drum marks the space for a purchased movement. See the drawings for the coupling and load trial.',
  ],
  [
    'The year',
    'Of the slow procession',
    1,
    wheels,
    'Cut all the teeth to the same measure. Count twenty upon the spindle and a hundred upon its neighbour.',
    'On that hundred plant twenty more to drive a hundred and forty-six. Upon these set eighteen, and give their companion a hundred and eighty.',
    'Day 1 is Nowruz, the first of Farvardin. The first wheel turns to the right, the last to the left. When the globe has travelled 365 times, the year stands again at its beginning.',
    'Use module 1 and a 20° pressure angle. Set successive centres 60.15, 83.15 and 99.15 mm apart.',
  ],
  [
    'The painter',
    'Of a land seen in silver',
    2,
    globe,
    'Give the little earth a radius of eighty millimetres. Join the two bowls by their lips. The hollow socket belongs beneath.',
    'Apply the twenty-four painted strips from the equator outwards. Keep the pole of the north above. The mirror has exchanged the hands of the world.',
    'Looking upon the map from the north window, higher eastern longitudes must fall to your left. Keep the names upright.',
    'The red seed marks Vara at 32° N, 54° E. Check for wobble before securing the globe to the daily spindle.',
  ],
  [
    'The silver',
    'Of the turning mirror',
    4,
    silver,
    'Choose a clear silvered face, forty across and eighty along. Let the light meet the silver before it meets the glass.',
    'Lay the two pivots east and west through the middle of the shining face. Keep the pins outside the glass. The hinge stands 210 mm north of the globe’s axis.',
    'At the middle setting let the face rise northwards at 77° from the level. With the arm hanging straight down, fasten it to the eastern pin.',
    'Measure 271.22 mm above the deck to the axle. Cover the mirror before making adjustments. Never look into the reflection.',
  ],
  [
    'The year’s hand',
    'Of the two uneven wheels',
    6,
    year,
    'Set the cam of the seasons beneath the cam of the clock. Bring their small holes together on a common radius before the bond sets.',
    'The lower wheel pushes a roller north. Its fork takes the end of the long arm, turning the silver by half the Sun’s change of declination.',
    'The upper wheel sends its roller west. Its bent rod carries the single eye. Thus the unequal days of sunlight agree more nearly with the steady wheel.',
    'Both rollers are 10 mm across. Keep them gently against the cams throughout a whole revolution.',
  ],
  [
    'The house',
    'Of the one small eye',
    3,
    eye,
    'Blacken the house within. Under its roof set a thin leaf of brass, pierced once at the centre and free to travel east and west.',
    'Measure the height of the eye from the deck, 222.48 mm. The leaf covers the slit even at either end of its travel. Close every other crack.',
    'Drape the broad lower window to shade the map. Observe the patch on the globe from below the eye. Keep your head out of the path of the ray.',
    'Use a 0.60 mm opening in 0.05 mm foil. Never sight through the hole. Close the silver when the work is done.',
  ],
  [
    'The needle',
    'Of the level and the north',
    5,
    north,
    'Fix the bead and needle together where the clock’s iron least troubles them. Compare the needle with a known meridian after all is assembled.',
    'On the rim mark where the needle rests when the case faces true north. A journey may change this difference. Test the mark again in a new country.',
    'At each station settle the bead within its circle. Turn the case until the north end of the needle meets the mark. Check the bead once more.',
    'The ordinary sight needs only these two settings. A wrong magnetic correction remains a wrong heading.',
  ],
  [
    'The first noon',
    'Of the first winding',
    -1,
    dialFace,
    'At Vara, on a day whose number is known, bring that division of the year to its index and set the needle and bead.',
    'At the passing of the noon shadow along the roof line, give the daily ring its zero. Bring the painted seed of Vara beneath the Sun’s mark and secure the globe.',
    'Keep the spring wound. The daily ring passes through 360 degrees in equal time. The year moves without a jump from its last day to its first.',
    'Zero marks the founding noon. Later true noons can differ from zero. The upper cam corrects the light for this difference.',
  ],
  [
    'The sight',
    'When the shadow is straight',
    -1,
    silver,
    'Seek an open place. Set the level and north. Watch the little pin upon the roof. As its shadow comes to the long line, the Sun crosses the meridian of your station.',
    'Look only at the painted earth through the shaded window. Read the centre of the light. The crossing of the shadow needs no knowledge of the hour or of the country.',
    'Within twenty minutes on either side the mark is a rough guide. Farther away, distrust even a bright mark.',
    'The roof line identifies the best instant. The simulator’s Preview local noon moves the sky for a demonstration.',
  ],
  [
    'The reckoning',
    'Of the angle returned',
    4,
    silver,
    'At Vara’s latitude the noon Sun stands 58° above the horizon at the equinox. The descending ray meets silver inclined at 77°.',
    'Count twice the slope and add the Sun’s height. The sum is 212°, or 32° below the southward horizontal. The ray runs straight to the painted parallel.',
    'As the season changes the slope gives up half the change in height. Beyond our belt the curved surface ceases to return a faithful measure.',
    'At a different latitude the ray meets the near face of the globe obliquely. The workshop drawings give the full vector calculation.',
  ],
  [
    'The trial',
    'Where the measure fails',
    -1,
    globe,
    'Carry the finished work to a second known place. Let another hand level and align it. Write down where the centre falls before comparing it with the known meridian.',
    'One minute lost by the spring shifts longitude a quarter of a degree. Mist, a rocking deck and nearby iron will also deceive the reader.',
    'A single Sun can answer to two places. Keep to the tested belt and the hour of shortest shadow. At night the wheels alone continue their labour.',
    'This is a stationary experimental instrument. Do not rely on it for navigation.',
  ],
]
