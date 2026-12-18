// Speeds in knots, dimensions in metres and cargo in kilograms.
export const ships = [
  {
    realm: 'Suyin', name: 'Vermilion Bell', type: 'Steam junk',
    image: 'suyin-steam', alt: 'Freighter with red sails, a coal funnel and a brass paddle wheel',
    use: 'Coal drives the paddle wheels out of port. Four red sails carry the bronze cargo once the coal runs out.',
    power: 'Steam + sail', sailArea: 980, cruise: 7.5, speed: 9,
    fuel: { kind: 'Coal', kg: 48000, kgPerHour: 400, backup: 'Sail', knots: 5.5 },
    length: 52, beam: 14, crew: 62, cargo: 550000,
  },
  {
    realm: 'Aksara', name: 'Harbor Star', type: 'Merchant dhow',
    image: 'aksara-v2', alt: 'Long merchant vessel with two indigo lateen sails and a gold star',
    use: 'Two lateen sails drive a slender hull. Sealed holds keep cloth dry on the crossing to Intara.',
    power: 'Wind', sailArea: 480, cruise: 7, speed: 10,
    length: 36, beam: 9, crew: 26, cargo: 180000,
  },
  {
    realm: 'Tala', name: 'Pearl Swift', type: 'Twin canoe',
    image: 'tala', alt: 'Two slender hulls under a flax sail with a pearl spiral',
    use: 'Luma’s pilots trim a single flax sail for speed and paddle through sheltered channels.',
    power: 'Wind', sailArea: 85, cruise: 10, speed: 16,
    length: 16, beam: 5, crew: 6, cargo: 1200,
  },
  {
    realm: 'Kemet', name: 'Golden Fan', type: 'Survey barge',
    image: 'kemet-steam', alt: 'Twin paddle wheels, treadles and a charcoal boiler beneath a fluted chimney',
    use: 'Charcoal powers the wheels between survey sites. The crew switch to treadles for quiet approaches.',
    power: 'Steam', drive: 'Twin wheels', cruise: 5, speed: 6,
    fuel: { kind: 'Charcoal', kg: 240, kgPerHour: 15, backup: 'Treadles', knots: 2.25 },
    length: 12, beam: 4, crew: 6, passengers: 6,
  },
  {
    realm: 'Edo', name: 'Brass Leopard', type: 'Dugout',
    image: 'edo', alt: 'Carved wooden canoe with two paddles and a brass leopard at the bow',
    use: 'Two paddlers steer between roots. A raised floor keeps court plaques above the bilge water.',
    power: 'Hand paddles', drive: '2 paddlers', cruise: 3.25, speed: 5.25,
    length: 7, beam: 1.1, crew: 2, cargo: 350,
  },
]

export function shipSpeed(knots) {
  return (knots * 1.852).toFixed(2) + ' km/h'
}

export const defaultShip = ships.find((ship) => ship.realm === 'Tala')

// Nautical miles per full fuel load at the passage's cruising speed.
export function steamRange(ship, factor = 1) {
  return (ship.fuel.kg / ship.fuel.kgPerHour) * ship.cruise * factor
}

export function distanceKm(miles) {
  return Math.round(miles * 1.852).toLocaleString('en-US') + ' km'
}
