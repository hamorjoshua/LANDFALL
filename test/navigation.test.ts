import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, ports, step, supports } from '../src/engine/index.ts'
import { bearing, berths, crossings, positionOf, tracks } from '../src/ui/navigation.ts'
import { ship } from '../src/ui/ship.ts'

test('Every port has a course from home and to every other port', () => {
  const calls = Object.keys(ports).filter((k) => !supports.includes(k))
  assert.deepEqual(Object.keys(berths).sort(), [...calls, 'H'].sort())
  for (const a of calls) {
    const home = tracks(a)[0]!
    assert.ok(home.startsWith('M' + berths.H!.join(',') + ' '))
    assert.ok(home.endsWith(' L' + berths[a]!.join(',')))
    for (const b of calls) {
      if (a === b) continue
      const [first, second] = tracks(a + b)
      assert.equal(first, home, 'Playing a new card must preserve earlier courses')
      assert.ok(second!.startsWith('M' + berths[a]!.join(',') + ' '))
      assert.ok(second!.endsWith(' L' + berths[b]!.join(',')))
      assert.doesNotMatch(second!, /NaN|Infinity/)
      assert.equal(bearing(a, b), -bearing(b, a))
    }
  }
})

test('The ship retraces every leg, including ports skipped by a forced pass', () => {
  const s = initial(2)
  assert.equal(positionOf(s), 0)
  const move = (action: string) => {
    const from = positionOf(s)
    step(s, action)
    return crossings(from, positionOf(s))
  }
  for (const [i, [port, trade]] of [
    ['V', 'pass'],
    ['C', 'barrel'],
    ['T', 'timber'],
    ['F', 'wool'],
  ].entries()) {
    assert.deepEqual(move('select:' + port), [])
    assert.deepEqual(move('trade:' + trade), [i])
  }
  const outbound = tracks(s.route)
  assert.deepEqual(move('turn'), [3, 2])
  assert.equal(s.route[positionOf(s) - 1], 'C')
  assert.deepEqual(move('trade:pass'), [1])
  assert.deepEqual(move('trade:wine'), [0])
  assert.equal(positionOf(s), 0)
  assert.deepEqual(tracks(s.route), outbound)
  assert.deepEqual(move('depart'), [])
  assert.deepEqual(tracks(s.route), [])
})

test('The ship turns for home with only the brig artwork on its layer', () => {
  for (const returning of [false, true]) {
    const vessel = ship('HVC', 2, returning)
    assert.ok(vessel.includes(`scale(${returning ? -1 : 1} 1)`))
    assert.equal(vessel.match(/<image\b/g)?.length, 1)
    assert.match(vessel, /href="\.\/art\/brig\.webp"/)
    assert.doesNotMatch(vessel, /<(?:path|use|ellipse)\b/)
  }
})
