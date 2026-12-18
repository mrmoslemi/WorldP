import test from 'node:test'
import assert from 'node:assert/strict'
import { ships, defaultShip, shipSpeed, steamRange } from '../studio/ships.js'
import { estimateVoyage, sailingRoutes, voyages } from '../studio/sailing.js'

test('the atlas applies the water allowance to cruise, with no change to distance or default tables', () => {
  const routes = sailingRoutes({ cell: () => 0 }, { values: [-2] })
  const factors = { 'Open sea': 0.9, 'Coasts and lakes': 0.7, 'Island channels': 0.5 }
  assert.equal(defaultShip.name, 'Pearl Swift')
  assert.equal(shipSpeed(defaultShip.cruise), '18.52 km/h')
  for (const ship of ships) {
    assert.ok(ship.cruise > 0 && ship.speed > ship.cruise)
    routes.setShip(ship)
    for (const route of routes.available) {
      const original = voyages.find((v) => v.id === route.id)
      assert.equal(original.ship, defaultShip)
      assert.equal(route.miles, original.miles)
      assert.equal(route.ship, ship)
      const cruise = ship.cruise * factors[route.water]
      const fuelHours = ship.fuel ? ship.fuel.kg / ship.fuel.kgPerHour : Infinity
      const timeAtCruise = Math.min(fuelHours, original.miles / cruise)
      const remaining = Math.max(0, original.miles - cruise * fuelHours)
      const travel = timeAtCruise + (remaining ? remaining / (ship.fuel.knots * factors[route.water]) : 0)
      assert.ok(Math.abs(route.knots - route.miles / travel) < 1e-8)
      const rests = ship.sailArea ? 0 : Math.ceil(travel / 8) - 1
      assert.equal(route.hours, Math.round(travel + 16 * rests))
    }
  }
  routes.setShip(defaultShip)
  assert.deepEqual(routes.available, voyages)
})

test('inland crews stop overnight only if another day of travel remains', () => {
  const boat = ships.find((s) => s.name === 'Brass Leopard')
  const trip = (hours) => estimateVoyage({ factor: 1, miles: hours * boat.cruise }, boat)
  assert.equal(trip(8).duration, '8h')
  assert.equal(trip(9).duration, '1d 1h')
  assert.equal(trip(16).duration, '1d 8h')
  assert.equal(trip(17).duration, '2d 1h')
})

test('steam range depends on water and runs out before switching to sail or treadles', () => {
  const junk = ships.find((s) => s.realm === 'Suyin')
  const barge = ships.find((s) => s.realm === 'Kemet')
  assert.equal(steamRange(junk), 900)
  assert.equal(steamRange(barge), 80)
  assert.equal(estimateVoyage({ factor: 1, miles: 85 }, barge).duration, '2d 2h')
  const passage = (ship, miles) => estimateVoyage({ factor: 0.5, miles }, ship)
  assert.equal(passage(junk, 450).backupMiles, 0)
  assert.equal(passage(junk, 450).hours, 120)
  assert.equal(passage(junk, 461).hours, 124)
  assert.equal(passage(barge, 40).hours, 32)
  assert.equal(passage(barge, 49).hours, 56)
  const changed = estimateVoyage(passage(junk, 461), defaultShip)
  assert.equal(changed.steamMiles, 0)
  assert.equal(changed.backupMiles, 0)
})
