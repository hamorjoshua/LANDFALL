import {
  actions,
  blocked,
  current,
  fee,
  market,
  offers,
  ports,
  proceeds,
  supports,
  type State,
} from '../engine/index.ts'
import { short, vignette } from './art.ts'
import { handAction, legible, returnText, showing, zones } from './deck.ts'
import { btn, row } from './session.ts'

// Short enough to read in a four-card fan. Full rules appear on selection and in the deck.
const print: Record<string, [string, string]> = {
  V: ['Timber +£4', 'Make wine'],
  T: ['Timber −£1', 'Timber −£2'],
  G: ['Charter −£2', 'Spot +£1'],
  C: ['Make barrel', 'Barrel +£4'],
  F: ['Wool −£2', 'Wool −£3'],
  N: ['Goods −£3', 'Inspect or fit'],
  D: ['Wool +£4', 'Dye cloth'],
  M: ['Weave cloth', 'Wool −£2'],
  L: ['Wool −£2', 'Weave −£1'],
  S: ['Cloth +£6', 'Fit a rig'],
  P: ['Discard 0–2', 'Refill free'],
  X: ['Mark a port', 'Skip its link'],
  A: ['Free timber', 'or wool'],
}

function face(k: string, full = false) {
  const support = supports.includes(k)
  const [out, back] = full ? [actions[k]![0], returnText(k)] : print[k]!
  const name = full || support ? (k === 'A' ? 'Quarter&shy;master' : ports[k]) : short[k]
  return `<span data-face="${k}" class="face${support ? ' crew' : ''}">
    ${vignette(k)}
    <strong>${name}</strong>
    <span class="imprint">${support ? 'Support' : 'Port'}</span>
    <span class="outbound">${out}</span><span class="inbound">${back}</span>
  </span>`
}

function hand(s: State) {
  const cards = showing(s)
  const returning = s.phase === 'back'
  const content = cards
    .map((k, i) => {
      const selected = current(s) === k
      const marked = !returning && s.choices.includes(k)
      const arc = i - (cards.length - 1) / 2
      const css = 'playing-card' + (selected ? ' raised' : '') + (marked ? ' marked' : '')
      const attr = `data-card="${k}" style="--angle:${arc * 3}deg;--rise:${arc * arc * 3}px"`
      const title = `${ports[k]}. ${legible(k)}`
      if (returning)
        return `<span class="${css}" ${attr} role="img" aria-label="${selected ? 'Now' : 'Then'}, ${title}">${face(k)}</span>`
      const action = handAction(s, k)
      const discard = action.startsWith('choose:')
      return btn(
        action,
        `<span class="turnover">${face(k)}<span class="card-back"></span></span>` +
          (marked ? '<span class="discard">Discard</span>' : ''),
        css,
        false,
        `${attr} aria-label="${discard ? 'Discard ' : ''}${title}" aria-pressed="${selected || marked}"`,
      )
    })
    .join('')
  return `<div class="hand${returning ? ' returning' : ''}" role="group" aria-label="${returning ? 'Homeward calls, current port first' : 'Your hand'}">${content || '<p>No cards left. Turn for home.</p>'}</div>`
}

export function handPreview(s: State) {
  return '<div class="trial-hand">' + hand(s) + '</div>'
}

function pile(kind: 'Draw' | 'Aside', count: number) {
  const stack =
    count > 0 ? `<span class="card-back" style="--layers:${Math.min(count - 1, 3)}"></span>` : ''
  return btn(
    '?deck',
    `<span data-pile="${kind}">${stack}</span><span>${kind} <b>${count}</b></span>`,
    'pile',
    false,
    `aria-label="${kind}, ${count}. Inspect deck"`,
  )
}

function routeStrip(s: State, route: string[]) {
  if (!route.length) return '<h2>Choose a card</h2>'
  const cards = route
    .map(
      (k, i) =>
        `<span data-stop="${k}" class="mini${k === s.chart ? ' charted' : ''}${s.phase === 'back' && i === s.index ? ' now' : ''}">
      ${vignette(k)}<b>${i + 1}</b><span>${k === 'C' ? 'Cooper' : short[k]}</span>
    </span>`,
    )
    .join('')
  const labels = route.map((k) => ports[k]).join(', ')
  return btn(
    '?deck',
    cards,
    'itinerary',
    false,
    `aria-label="Route from home: ${labels}. Inspect deck"`,
  )
}

export function table(s: State) {
  const { draw, route, aside } = zones(s)
  const title = s.phase === 'out' ? 'Outward' : 'Homeward'
  return `<div class="table">
    <div class="rail">${pile('Draw', draw.length)}
      <div class="course"><small>Voyage ${s.voyage} · ${title}</small>${routeStrip(s, route)}</div>
      ${pile('Aside', aside.length)}
    </div>${hand(s)}
  </div>`
}

export function reservation(s: State) {
  const card = s.booked || s.spend
  const pictures = (card ? [card] : market(s))
    .map((k) => `<span class="mini" ${card ? `data-next="${k}"` : ''}>${vignette(k)}</span>`)
    .join('')
  const label = card
    ? `<small>Dealt first</small>${ports[card]}${s.spend ? ' · £' + fee[card] : ''}`
    : '<small>Charter office</small>Add a card'
  const body = `<span class="spread">${pictures}</span><span>${label}</span>`
  return s.booked
    ? `<div class="reservation">${body}</div>`
    : btn('?charters', body + '<b aria-hidden="true">›</b>', 'reservation')
}

export function office(s: State) {
  const exchange = s.phase === 'out'
  const prices = exchange ? offers(s).filter((o) => o.buy) : []
  const cards = market(s).map((k) => {
    const o = prices.find((o) => o.buy === k)
    const cost = o ? -o.change : fee[k]!
    const disabled = o ? !!blocked(s, o) : s.cash + proceeds(s) < cost
    const selected = s.spend === k
    return btn(
      (exchange ? 'trade:' : 'buy:') + k,
      face(k, true) + `<span class="price">${selected ? '✓ ' : ''}£${cost}</span>`,
      'charter',
      disabled,
      `data-offer="${k}" aria-label="${ports[k]}, £${cost}. ${legible(k)}"${exchange ? '' : ` aria-pressed="${selected}"`}`,
    )
  })
  return `<div class="office">${cards.join('')}</div>`
}

export function deckList(s: State) {
  const { draw, hand, route, aside } = zones(s)
  const listing = (title: string, ids: string[], forSale = false) =>
    `<h3>${title} · ${ids.length}</h3>` +
    ids.map((k) => row(ports[k]! + (forSale ? ' · £' + fee[k] : ''), legible(k))).join('')
  const bought = s.booked || s.spend
  return (
    `<p>${s.cards.length} cards. Draw and aside piles are shown alphabetically. The deck only shuffles at home.</p>` +
    (bought ? row('Next hand', ports[bought]) : '') +
    listing('Draw', draw) +
    listing('In hand', hand) +
    listing('Route from home', route) +
    listing('Set aside', aside) +
    listing('Charter office', market(s), true)
  )
}
