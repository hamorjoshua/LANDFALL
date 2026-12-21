import { test } from 'node:test'
import assert from 'node:assert/strict'
import { wake } from '../src/ui/foam.ts'

test('The wake stays on the sailed part of a course, even just after departure', () => {
  for (const distance of [0, 0.2, 1, 6.1, 24, 93]) {
    const path = wake((d) => {
      assert.ok(d >= 0 && d <= distance)
      return { x: Math.min(20, d), y: Math.max(0, d - 20) }
    }, distance)
    assert.doesNotMatch(path, /NaN|Infinity/)
    assert.equal(path === '', distance < 1)
  }
})

test('The wake trails the ship in either direction and recedes behind the sails', () => {
  const points = (path: string) =>
    [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }))
  for (const sign of [-1, 1]) {
    const trail = points(wake((d) => ({ x: sign * (d - 60), y: 0 }), 60))
    assert.ok(trail.every((p) => p.x * sign <= 0))
    assert.ok(trail.some((p) => p.y > 0) && trail.some((p) => p.y < 0))
  }
  const down = points(wake((d) => ({ x: 0, y: d - 60 }), 60))
  assert.ok(down.length && down.every((p) => p.y >= -13 && p.y <= 0))
})
