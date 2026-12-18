import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initial, step, preview } from '../src/engine/index.ts'
const cases = JSON.parse(readFileSync(new URL('fixtures.json', import.meta.url), 'utf8'))
const sorted = (v: string) => [...v].sort().join('')
for (const f of cases)
  test('Python voyage ledger ' + f.seed + (f.published ? ' via M' : ' via L'), () => {
    let s = initial(f.seed)
    const pick = (key: string) => step(s, key)
    for (const v of f.voyages) {
      assert.equal(s.cards.join(''), v.deck)
      for (const [day, p, id] of v.calls.slice(0, v.route.length)) {
        for (const [when, card, extra] of v.support)
          if (when === day - 1) {
            pick('select:' + card)
            for (const c of extra) pick('choose:' + c)
            pick('support')
          }
        pick('select:' + p)
        pick('trade:' + (id || 'pass'))
      }
      assert.equal(s.route, v.route)
      const saved = JSON.stringify(s)
      const dry = preview(
        s,
        v.calls.slice(v.route.length).map((a: string[]) => a[2] || 'pass'),
      )
      assert.equal(dry.day, v.day)
      assert.equal(JSON.stringify(s), saved)
      s = JSON.parse(saved)
      pick('turn')
      for (const [day, , id] of v.calls.slice(v.route.length)) {
        if (day <= s.day) {
          assert.equal(id, '')
          continue
        }
        pick('trade:' + (id || 'pass'))
      }
      assert.equal(s.day, v.day)
      if (!s.result) {
        let kept = v.cargo
        for (const [i, c] of [...s.cargo].entries()) {
          if (kept.includes(c)) kept = kept.replace(c, '')
          else pick('sell:' + i)
        }
        if (v.charter && !s.booked) pick('buy:' + v.charter)
        pick('depart')
      }
      assert.equal(s.cash, v.cash)
      assert.equal(sorted(s.cargo), sorted(v.cargo))
    }
    assert.equal(s.won, f.win)
    assert.ok(s.result)
  })
test('No borrowing, illegal calls or premature return', () => {
  const s = initial(1)
  assert.throws(() => step(s, 'turn'))
  step(s, 'select:T')
  s.cash = 0
  assert.throws(() => step(s, 'trade:timber'))
  s.day = 10
  assert.throws(() => step(s, 'trade:pass'))
})
test('Chart preserves the physical call while changing the connection', () => {
  const s = initial(8)
  s.due = {}
  s.cargo = 'b'
  s.route = 'VTC'
  s.chart = 'T'
  s.day = 3
  step(s, 'turn')
  step(s, 'trade:pass')
  step(s, 'trade:pass')
  step(s, 'trade:wine')
  assert.equal(s.day, 6)
  assert.equal(s.cash, 8)
  assert.equal(s.cargo, 'v')
})

test('Cloth first changes the deadline and recognizes the last on-time delivery', () => {
  const s = initial(4, 'cloth')
  assert.deepEqual(s.due, { d: 10, v: 20, r: 30 })
  s.day = 9
  s.route = 'V'
  s.cargo = 'd'
  step(s, 'turn')
  assert.equal(s.phase, 'home')
  assert.equal(s.day, 10)
  assert.equal(s.cash, 20)
  assert.equal(s.result, '')
  assert.deepEqual(s.due, { v: 20, r: 30 })
})
test('Day 30 still allows a spot sale to complete the £48 condition', () => {
  const s = initial(0)
  s.day = 29
  s.route = 'V'
  s.cash = 31
  s.due = { r: 30 }
  s.cargo = 'rt'
  step(s, 'turn')
  assert.equal(s.cash, 47)
  assert.equal(s.result, '')
  step(s, 'sell:0')
  step(s, 'depart')
  assert.equal(s.cash, 48)
  assert(s.won)
})
