import { mount, btn, stat, go, head, row, sign, money } from './session.ts'
import {
  initial,
  step,
  ports,
  goods,
  price,
  orders,
  fee,
  market,
  deadline,
  arrival,
  current,
  offers,
  blocked,
  preview,
  qualified,
  proceeds,
  supports,
  type State,
} from '../engine/index.ts'
import { board as chart, freight } from './art.ts'
import { deckList, handPreview, office, reservation, table } from './cards.ts'
import { handCopy, returnText } from './deck.ts'
import { animateCards } from './motion.ts'
import { animateTheatre } from './theatre.ts'
import { animateShip } from './ship.ts'
import './art.css'
import './sea.css'
import './cards.css'
const rules = `<h3>Return with £48</h3><p>Deliver wine, dyed cloth and a rig by their deadlines. In Cloth first the first two deadlines switch. The season lasts 30 days. Orders unload automatically when you dock.</p>
<h3>Read your hand</h3><p>Each port shows its outward trade ↑ and its homeward trade ↓. A plus sign earns cash and a minus sign spends it. Tap a card to lift it, then trade or pass to play it. Tap it again to put it back. Tap either pile to inspect your deck without seeing the draw order.</p>
<h3>Lay a route outward</h3><p>After each play, draw back up to four. When the pile is empty, keep playing with a smaller hand until you turn home. Each port costs one day now and another on the way back. You must dock by the earliest outstanding deadline, even if the goods are already aboard. Tap the Pilot, then tap up to two other cards to discard. Use Pilot to set them aside together and refill without spending a day.</p>
<h3>Reverse at the farthest port</h3><p>Preview the way back before you turn. Return through the same ports in reverse, beginning with the last one you visited. Each port has a different trade on the return. Even a pass counts as a neighbor. Forced return passes advance automatically.</p>
<h3>Make the orders</h3><p>Bring timber through the Cooperage to make a barrel, then take it back to the Vineyard. Direct from the Cooperage earns £2 extra. Weave wool at Weavers’ Wharf outward or River Mill on return. Take cloth back through the Dyehouse to dye it, or combine it with timber at the Sailmaker for a rig. Direct from a weaving port earns £2 extra. Naval Station can also fit a rig for £10 or inspect one for £3.</p>
<h3>Build the deck</h3><p>Charter one new card per voyage. The Exchange offers £2 off with a minimum price of £1. Otherwise buy at home. Your new card goes on top after shuffling and is dealt first. All the cards set aside rejoin the deck at home. Ship unused goods across voyages or sell at spot prices. Empty the hold only by trading.</p>`
const hold = (cargo: string) =>
  `<div class="hold">${Array.from({ length: 3 }, (_, i) => `<span data-good="${cargo[i] || ''}" class="pkg ${cargo[i] ? 'full' : ''}">${cargo[i] ? freight(cargo[i]!) + goods[cargo[i]!] : 'Empty'}</span>`).join('')}</div>`
function board(s: State) {
  if (s.practice) {
    const copy = preview(s, s.plan)
    return (
      chart(copy) +
      `<div class="inventory simulated"><div class="line"><small>Preview hold</small><small>Day ${copy.day} · £${copy.cash}</small></div>${hold(copy.cargo)}</div>`
    )
  }
  const due = Object.keys(s.due)[0]
  const next = due ? goods[due] + ' by ' + deadline(s) : 'Orders filled'
  const extras = [s.voucher ? 'Voucher' : '', s.booked ? 'Booked ' + ports[s.booked] : ''].filter(
    Boolean,
  )
  return (
    chart(s) +
    `<div class="inventory"><div class="line"><small>Hold · ${s.cargo.length}/3</small><small>${[...extras, next].join(' · ')}</small></div>${hold(s.cargo)}</div>`
  )
}
function options(s: State, verb: string) {
  return `<div class="group two">${offers(s)
    .map((o) => {
      const why = blocked(s, o)
      return btn(
        verb + ':' + o.id,
        o.label +
          (o.change ? '  ' + sign(o.change) : '') +
          (why ? '<small>' + why + '</small>' : ''),
        o.id === 'pass' ? '' : 'trade',
        !!why,
      )
    })
    .join('')}</div>`
}
function practice(s: State) {
  const copy = preview(s, s.plan)
  return (
    head(
      'Return preview · No days spent',
      copy.phase === 'home' ? 'Arrival at home' : ports[current(copy)]!,
      copy.phase === 'home' ? copy.result || copy.last : '',
    ) +
    (copy.phase === 'home' ? '' : handPreview(copy) + options(copy, 'try')) +
    `<div class="actions">${btn('back', 'Step back', '', !s.plan.length)}${go('practice', 'Close preview')}</div>`
  )
}

function home(s: State) {
  const cash = s.cash + proceeds(s)
  const over = qualified(s) || s.day === 30
  return (
    head('Home · Day ' + s.day, 'Settle accounts', s.last) +
    (s.cargo
      ? `<p>Select cargo to sell. Anything you keep sails again.</p><div class="group two">${[...s.cargo].map((c, i) => btn('sell:' + i, goods[c] + ' · £' + price[c], s.sold.includes(String(i)) ? 'selected' : '')).join('')}</div>`
      : '') +
    (!over && (s.booked || market(s).length) ? reservation(s) : '') +
    `<div class="settlement">
    <div class="actions"><div><small>After settlement</small><h3>${money(cash - (fee[s.spend] || 0))}</h3></div>${go('depart', qualified(s) ? 'Collect victory' : over ? 'End season' : 'Shuffle & deal')}</div></div>`
  )
}

function panel(s: State) {
  if (s.practice) return practice(s)
  if (s.phase === 'home') return home(s)
  const p = current(s)
  const can = arrival(s) + 2 <= deadline(s)
  const port = p && !supports.includes(p)
  let hint = handCopy(s)
  let choice = ''
  if (s.phase === 'back') {
    hint = `<b>${ports[p]}</b> · ${
      s.skipped
        ? 'Passed automatically at ' + s.skipped + '.'
        : s.prev
          ? 'From ' + ports[s.prev]
          : 'First call on the way home'
    }`
    choice = options(s, 'trade')
  } else if (port && can) {
    hint = `<b>${ports[p]}</b> · Return · ${returnText(p)}`
    choice =
      p === 'G' && market(s).length
        ? `<div class="group two">${btn('?charters', 'Charter · £2 off', 'trade')}${btn('trade:pass', 'Pass')}</div>`
        : options(s, 'trade')
  } else if (p && !port) {
    if (p === 'X') {
      choice = `<div class="group two">${[...s.route].map((c) => btn('choose:' + c, ports[c]!, s.choices.includes(c) ? 'selected' : '')).join('')}</div>`
    }
    choice += `<div class="group two">${go('support', 'Use ' + ports[p], p === 'X' && !s.choices.length)}${btn('select:' + p, 'Cancel')}</div>`
  } else if (!can) {
    hint = 'Another stop would miss your deadline. Turn home.'
  }
  return (
    table(s) +
    `<div class="decision"><p>${hint}</p>${choice}${
      s.phase === 'out' && s.route
        ? `<div class="actions">${btn('practice', 'Preview return')}${go('turn', 'Turn · Day ' + arrival(s))}</div>`
        : ''
    }</div>`
  )
}
mount({
  name: 'Landfall',
  version: 1,
  initial,
  step,
  board,
  panel,
  animate(action) {
    const cards = animateCards(action)
    const vessel = animateShip(action)
    const theatre = animateTheatre(action)
    return () => {
      vessel?.()
      cards?.()
      theatre?.()
    }
  },
  rules,
  modes: { standard: 'Wine first', cloth: 'Cloth first' },
  top: (s) => {
    const portSelected =
      s.phase === 'out' &&
      !s.practice &&
      !!s.selection &&
      !supports.includes(s.selection) &&
      arrival(s) + 2 <= deadline(s)
    const dock = arrival(s) + (portSelected || (s.phase === 'out' && !s.route) ? 2 : 0)
    return (
      stat('Day', s.day + ' / 30') +
      stat('Cash', '£' + s.cash) +
      stat(portSelected ? 'If played' : 'Docking', s.phase === 'home' ? 'Home' : 'Day ' + dock) +
      btn(
        '?orders',
        stat('Orders', 3 - Object.keys(s.due).length + '/3'),
        'order-link',
        false,
        'aria-label="Orders and prices"',
      )
    )
  },
  help(s, topic) {
    if (topic === 'charters')
      return s.phase === 'out'
        ? [
            'Exchange',
            '<p>Tap a card to buy it for your next voyage. Prices include the discount. <b>£' +
              s.cash +
              ' available.</b></p>' +
              office(s),
          ]
        : [
            'Charter office',
            '<p>Choose a card to deal first. Tap it again to leave it here. You pay when you sail. <b>£' +
              (s.cash + proceeds(s)) +
              ' available.</b></p>' +
              office(s),
          ]
    if (topic === 'deck') return ['Ship’s cards', deckList(s)]
    return [
      'Orders & prices',
      row(
        'Trading balance',
        sign(s.cash - 6 - Object.keys(orders).reduce((v, k) => v + (s.due[k] ? 0 : orders[k]!), 0)),
      ) +
        Object.keys(orders)
          .map((k) =>
            row(goods[k] + ' · £' + orders[k], s.due[k] ? 'Day ' + s.due[k] : 'Delivered'),
          )
          .join('') +
        '<p class="note">Deliver all three orders and dock with £48 by day 30.</p><h3>Spot prices</h3>' +
        Object.entries(price)
          .map(([k, v]) => row(goods[k]!, '£' + v))
          .join(''),
    ]
  },
})
