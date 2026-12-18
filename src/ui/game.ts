import { mount, btn, stat, go, head, row, sign, money } from './session.ts'
import {
  initial,
  step,
  ports,
  actions,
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
import { board as chart } from './art.ts'
const rules = `<h3>Return with £48</h3><p>Deliver wine, dyed cloth and a rig by their deadlines. In Cloth first the first two deadlines switch. The season lasts 30 days. Orders unload automatically when you dock.</p>
<h3>Lay a route outward</h3><p>Pick a card, make its trade or pass, then refill. Each port costs one day now and another on the way back. You must dock by the earliest outstanding deadline, even if the goods are already aboard. The pilot can discard up to two more cards and refill for free.</p>
<h3>Reverse at the farthest port</h3><p>Preview the way back before you turn. Return through the same ports in reverse, beginning with the last one you visited. Each port has a different trade on the return. Even a pass counts as a neighbor. Forced return passes advance automatically.</p>
<h3>Make the orders</h3><p>Bring timber through the Cooperage to make a barrel, then take it back to the Vineyard. Direct from the Cooperage earns £2 extra. Weave wool at Weavers’ Wharf outward or River Mill on return. Take cloth back through the Dyehouse to dye it, or combine it with timber at the Sailmaker for a rig. Direct from a weaving port earns £2 extra. Naval Station can also fit a rig for £10 or inspect one for £3.</p>
<h3>Build the deck</h3><p>Charter one new card per voyage. The Exchange offers £2 off with a minimum price of £1. Otherwise buy at home. A charter enters your next hand. Ship unused goods across voyages or sell at spot prices. Empty the hold only by trading.</p>`
const hold = (cargo: string) =>
  `<div class="hold">${Array.from({ length: 3 }, (_, i) => `<span class="pkg ${cargo[i] ? 'full' : ''}">${goods[cargo[i]!] || 'Empty'}</span>`).join('')}</div>`
function board(s: State) {
  return (
    chart(s) +
    `<div class="inventory"><div class="line"><small>Hold · ${s.cargo.length}/3</small><small>${s.voucher ? 'Voucher · ' : ''}${s.booked ? 'Booked ' + ports[s.booked] : s.due.v || s.due.d || s.due.r ? 'Next · ' + goods[Object.keys(s.due)[0]!] + ' by ' + deadline(s) : 'Orders filled'}</small></div>${hold(s.cargo)}</div>`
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
function route(s: State) {
  const list = s.phase === 'back' ? [...s.route].slice(0, s.index + 1).reverse() : [...s.route]
  return `<div class="itinerary">${s.phase === 'out' ? '<b>Home</b> → ' : ''}${list.map((p) => ports[p] + (p === s.chart ? ' ✦' : '')).join(' → ')}${s.phase === 'back' ? ' → <b>Home</b>' : ''}</div>`
}
function practice(s: State) {
  const copy = preview(s, s.plan)
  return (
    head(
      'Return preview · No days spent',
      copy.phase === 'home' ? 'Arrival at home' : ports[current(copy)]!,
      `Day ${copy.day} · £${copy.cash} · ${copy.phase === 'home' ? copy.result || copy.last : 'Test a trade or pass.'}`,
    ) +
    hold(copy.cargo) +
    (copy.phase === 'home' ? '' : route(copy) + options(copy, 'try')) +
    `<div class="actions">${btn('back', 'Step back', '', !s.plan.length)}${go('practice', 'Close preview')}</div>`
  )
}
function home(s: State) {
  const cash = s.cash + proceeds(s)
  const charter = market(s)
  const over = qualified(s) || s.day === 30
  return (
    head('Home · Day ' + s.day, 'Settle accounts', s.last) +
    (s.cargo
      ? `<p>Select cargo to sell. Anything you keep sails again.</p><div class="group two">${[...s.cargo].map((c, i) => btn('sell:' + i, goods[c] + ' · £' + price[c], s.sold.includes(String(i)) ? 'selected' : '')).join('')}</div>`
      : '') +
    (s.booked
      ? row('Charter secured', ports[s.booked])
      : !over && charter.length
        ? `<h3>Charter office</h3><p>Buy one card for the next hand, or leave empty.</p><div class="group two">${charter.map((c) => btn('buy:' + c, `${ports[c]} · £${fee[c]}<small>${actions[c]!.join('<br>')}</small>`, s.spend === c ? 'selected' : '', cash < fee[c]!)).join('')}</div>`
        : '') +
    row('After settlement', money(cash - (fee[s.spend] || 0))) +
    `<div class="actions">${btn('?orders', 'Orders')}${go('depart', qualified(s) ? 'Collect victory' : over ? 'End season' : 'Set sail')}</div>`
  )
}
function panel(s: State) {
  if (s.practice) return practice(s)
  if (s.phase === 'home') return home(s)
  const p = current(s)
  if (s.phase === 'back')
    return (
      head(
        'Homeward · ' + (s.index + 1) + ' calls left',
        ports[p]!,
        s.skipped
          ? 'Passed automatically at ' + s.skipped + '.'
          : s.prev
            ? 'Connection from ' + ports[s.prev] + '.'
            : 'The farthest port is first on the way home.',
      ) +
      route(s) +
      options(s, 'trade') +
      btn('?orders', 'Orders & prices', 'link')
    )
  const can = arrival(s) + 2 <= deadline(s)
  let choice = ''
  if (p) {
    if (supports.includes(p)) {
      const list = p === 'P' ? s.hand.filter((c) => c !== p) : p === 'X' ? [...s.route] : []
      choice = `<p>${actions[p]!.join('. ')}.</p><div class="group two">${list.map((c) => btn('choose:' + c, ports[c]!, s.choices.includes(c) ? 'selected' : '')).join('')}</div>
     <div class="actions">${go('support', 'Use ' + ports[p], p === 'X' && !s.choices.length)}</div>`
    } else {
      choice = can
        ? options(s, 'trade')
        : '<p class="note">Another stop would miss your deadline. Turn home.</p>'
    }
  }
  return (
    head(
      'Outward · Voyage ' + s.voyage,
      p ? ports[p]! : can ? 'Choose a port' : 'Time to turn',
      p && !supports.includes(p)
        ? 'On return · ' + actions[p]![1] + (can ? ' · Dock on day ' + (arrival(s) + 2) : '')
        : s.last
          ? s.last
          : s.day === 0
            ? 'Buy timber at the Quay, then sell one at the Vineyard. Keep the other for a barrel.'
            : 'Each stop costs two days. Tap a card to see your choices.',
    ) +
    (s.route ? route(s) : '') +
    `<div class="group two hand">${s.hand.map((k) => btn('select:' + k, `${ports[k]}<small>${actions[k]![0]}</small>`, (p === k ? 'selected ' : '') + (supports.includes(k) ? 'support' : ''))).join('')}</div>` +
    choice +
    (s.route
      ? `<div class="actions">${btn('practice', 'Preview return')}${go('turn', 'Turn · Day ' + arrival(s))}</div>`
      : '') +
    `<div class="line">${btn('?orders', 'Orders & prices', 'link')}${btn('?deck', 'Deck · ' + s.pile.length + ' left', 'link')}</div>`
  )
}
mount({
  name: 'Landfall',
  version: 1,
  initial,
  step,
  board,
  panel,
  rules,
  modes: { standard: 'Wine first', cloth: 'Cloth first' },
  top: (s) =>
    stat('Day', s.day + ' / 30') +
    stat('Cash', '£' + s.cash) +
    stat(
      'Docking',
      s.phase === 'home' ? 'Home' : 'Day ' + (arrival(s) + (s.phase === 'out' && !s.route ? 2 : 0)),
    ) +
    stat('Orders', 3 - Object.keys(s.due).length + '/3'),
  help(s, topic) {
    if (topic === 'deck')
      return [
        'Ship’s cards',
        '<p>Undrawn ports and support cards are listed alphabetically.</p>' +
          [...s.pile]
            .sort()
            .map((p) => row(ports[p]!, actions[p]!.join(' · ')))
            .join('') +
          '<h3>Charters</h3>' +
          market(s)
            .map((p) => row(ports[p] + ' · £' + fee[p], actions[p]!.join(' · ')))
            .join(''),
      ]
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
