import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ship } from '../src/ui/ship.ts'

test('All foam moves with the hull on both legs of a voyage', () => {
  for (const returning of [false, true]) {
    const svg = ship('HVC', 2, returning)
    const hull = svg.split('<g class="brig">')
    assert.equal(hull.length, 2)
    assert.doesNotMatch(hull[0]!, /<path|<use/)
    assert.equal(hull[1]!.match(/href="#paper-wave"/g)?.length, 2)
    assert.doesNotMatch(svg, /class="wake"/)
  }
})
