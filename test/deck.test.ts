import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, step, preview, type State } from '../src/engine/index.ts'
import { handAction, showing, zones } from '../src/ui/deck.ts'

function play(s: State, ...actions: string[]) {
  for (const a of actions) {
    step(s, a)
    const all = Object.values(zones(s)).flat()
    assert.deepEqual(all.sort(), [...s.cards].sort(), 'Each owned card occupies exactly one zone')
  }
}

test('Opening cards match the deal and the inspector never reveals draw order', () => {
  const s = initial(0)
  const saved = JSON.stringify(s)
  assert.deepEqual(zones(s), {
    hand: [...'VTPG'],
    draw: [...'CDFN'],
    route: [],
    aside: [],
  })
  const other = structuredClone(s)
  other.pile.reverse()
  other.cards = other.hand.concat(other.pile)
  assert.deepEqual(zones(s), zones(other))
  assert.equal(JSON.stringify(s), saved)
  play(s, 'select:T', 'trade:timber')
  assert.deepEqual(showing(s), [...'VPGC'])
  assert.deepEqual(zones(s).route, ['T'])
})

test('Pilot targets cards in hand, then draws only what remains', () => {
  const s = initial(0)
  play(s, 'select:P')
  assert.equal(handAction(s, 'P'), 'select:P')
  play(s, handAction(s, 'V'), handAction(s, 'G'))
  assert.deepEqual(s.choices, ['V', 'G'])
  assert.deepEqual(showing(s), [...'VTPG'])
  play(s, 'support')
  assert.deepEqual(showing(s), [...'TCFN'])
  assert.deepEqual(zones(s).aside, [...'GPV'])
  assert.equal(s.day, 0)
  play(s, 'select:T', 'trade:pass', 'select:C', 'trade:pass')
  assert.deepEqual(showing(s), [...'FND'])
  assert.equal(s.pile.length, 0)
  assert.deepEqual(zones(s).aside, [...'GPV'])
})

test('Preview and return reveal the route in reverse without drawing. A charter arrives first.', () => {
  const s = initial(0)
  play(
    s,
    'select:T',
    'trade:timber',
    'select:V',
    'trade:sell timber',
    'select:C',
    'trade:barrel',
    'select:G',
    'trade:L',
  )
  assert.equal(s.booked, 'L')
  assert.ok(!s.cards.includes('L'))
  const saved = JSON.stringify(s)
  assert.deepEqual(showing(preview(s, [])), [...'GCVT'])
  assert.equal(JSON.stringify(s), saved)
  play(s, 'turn')
  assert.deepEqual(showing(s), [...'GCVT'])
  assert.deepEqual(zones(s).aside, [...'DFNP'])
  play(s, 'trade:pass')
  assert.deepEqual(showing(s), [...'CVT'])
  play(s, 'trade:pass', 'trade:wine', 'trade:timber')
  assert.equal(s.phase, 'home')
  assert.equal(zones(s).aside.length, 8)
  play(s, 'depart')
  assert.equal(s.hand[0], 'L')
  assert.equal(s.pile.length, 5)
  assert.deepEqual(zones(s).aside, [])
})

test('Forced passes remove calls from the table. At home a purchase stays optional until departure.', () => {
  const s = initial(2)
  play(
    s,
    'select:V',
    'trade:pass',
    'select:C',
    'trade:barrel',
    'select:T',
    'trade:timber',
    'select:F',
    'trade:wool',
    'turn',
  )
  assert.equal(s.skipped, 'Fleece Island, Timber Quay')
  assert.deepEqual(showing(s), [...'CV'])
  play(s, 'trade:pass', 'trade:wine', 'buy:M', 'buy:M')
  assert.equal(s.spend, '')
  play(s, 'buy:L', 'depart')
  assert.equal(s.cards.length, 9)
  assert.equal(s.hand[0], 'L')
})
