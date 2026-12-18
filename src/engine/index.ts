import { base, check, shuffle, toggle } from './random.ts'
export const ports: Record<string, string> = {
  V: 'Vineyard',
  T: 'Timber Quay',
  P: 'Pilot',
  G: 'Exchange',
  C: 'Cooperage',
  F: 'Fleece Island',
  N: 'Naval Station',
  D: 'Dyehouse',
  M: 'Weavers’ Wharf',
  L: 'River Mill',
  S: 'Sailmaker',
  X: 'Channel chart',
  A: 'Quartermaster',
}
export const goods: Record<string, string> = {
  t: 'Timber',
  w: 'Wool',
  b: 'Barrel',
  c: 'Cloth',
  v: 'Wine',
  d: 'Dyed cloth',
  r: 'Rig',
}
export const price: Record<string, number> = { t: 1, w: 2, b: 3, c: 4, v: 7, d: 8, r: 10 }
export const fee: Record<string, number> = { M: 5, L: 4, S: 7, X: 1, A: 2 }
export const orders: Record<string, number> = { v: 12, d: 14, r: 16 }
export const actions: Record<string, [string, string]> = {
  V: ['Sell timber · £4', 'Barrel → wine · +£2 from C'],
  T: ['Timber · £1', 'Timber · £2'],
  G: ['Charter · £2 off', 'Sell at spot + £1'],
  C: ['Timber → barrel', 'Sell barrel · £4'],
  F: ['Wool · £2', 'Wool · £3'],
  N: ['Timber or wool · £3', 'Inspect rig +£3 or fit one for £10'],
  D: ['Sell wool · £4', 'Cloth → dyed · +£2 from M or L'],
  M: ['Wool → cloth', 'Wool · £2'],
  L: ['Wool · £2', 'Wool → cloth · £1'],
  S: ['Sell cloth · £6', 'Cloth + timber → rig · +£2 from M or L'],
  P: ['Discard up to two cards', 'Refill without sailing'],
  X: ['Mark a visited port', 'Ignore it for the next connection'],
  A: ['Take a voucher', 'One free raw material this voyage'],
}
export const supports = 'PXA'
type Offer = {
  id: string
  label: string
  take: string
  give: string
  change: number
  free?: boolean
  buy?: string
}
export function initial(seed: number, mode = 'standard') {
  const cards = [...'VTPGCFND']
  return {
    ...base(seed, mode),
    phase: 'out',
    day: 0,
    voyage: 1,
    cash: 6,
    cargo: 't',
    due: (mode === 'cloth' ? { d: 10, v: 20, r: 30 } : { v: 10, d: 20, r: 30 }) as Record<
      string,
      number
    >,
    hand: cards.slice(0, 4),
    pile: cards.slice(4),
    cards,
    route: '',
    index: -1,
    prev: '',
    voucher: false,
    chart: '',
    booked: '',
    selection: '',
    practice: false,
    plan: [] as string[],
    choices: [] as string[],
    spend: '',
    sold: [] as string[],
    last: '',
    skipped: '',
  }
}
export type State = ReturnType<typeof initial>
export const deadline = (s: State) => Math.min(30, ...Object.values(s.due))
export const arrival = (s: State) =>
  s.day + (s.phase === 'out' ? s.route.length : s.phase === 'back' ? s.index + 1 : 0)
export const current = (s: State) => (s.phase === 'back' ? s.route[s.index]! : s.selection)
export const market = (s: State) =>
  Object.keys(fee).filter((k) => !s.cards.includes(k) && !s.booked)
export function offers(s: State, p = current(s)) {
  const list: Offer[] = []
  const add = (id: string, label: string, take = '', give = '', change = 0) => {
    list.push({ id, label, take, give, change })
    if (s.voucher && (id === 'timber' || id === 'wool'))
      list.push({
        id: 'free ' + id,
        label: 'Voucher · ' + goods[give],
        take,
        give,
        change: 0,
        free: true,
      })
  }
  const bonus = (set: string) => (s.prev && set.includes(s.prev) ? 2 : 0)
  if (s.phase === 'out') {
    if (p === 'V') add('sell timber', 'Sell timber', 't', '', 4)
    if (p === 'T' || p === 'N') add('timber', 'Buy timber', '', 't', p === 'T' ? -1 : -3)
    if ('FNL'.includes(p)) add('wool', 'Buy wool', '', 'w', p === 'N' ? -3 : -2)
    if (p === 'C') add('barrel', 'Make a barrel', 't', 'b')
    if (p === 'D') add('sell wool', 'Sell wool', 'w', '', 4)
    if (p === 'M') add('weave', 'Weave cloth', 'w', 'c')
    if (p === 'S') add('sell cloth', 'Sell cloth', 'c', '', 6)
    if (p === 'G')
      for (const c of market(s))
        list.push({
          id: c,
          label: ports[c]!,
          take: '',
          give: '',
          change: -Math.max(1, fee[c]! - 2),
          buy: c,
        })
  } else {
    if (p === 'V') add('wine', 'Fill wine barrel', 'b', 'v', bonus('C'))
    if (p === 'T') add('timber', 'Buy timber', '', 't', -2)
    if (p === 'G')
      for (const g of new Set(s.cargo))
        add('sell ' + g, 'Sell ' + goods[g]!.toLowerCase(), g, '', price[g]! + 1)
    if (p === 'C') add('sell barrel', 'Sell barrel', 'b', '', 4)
    if (p === 'F' || p === 'M') add('wool', 'Buy wool', '', 'w', p === 'F' ? -3 : -2)
    if (p === 'N') add('inspect', 'Inspect rig', 'r', 'r', 3)
    if (p === 'N' || p === 'S') add('fit', 'Fit rig', 'ct', 'r', p === 'N' ? -10 : bonus('ML'))
    if (p === 'D') add('dye', 'Dye cloth', 'c', 'd', bonus('ML'))
    if (p === 'L') add('weave', 'Weave cloth', 'w', 'c', -1)
  }
  add('pass', 'Pass')
  return list
}
export function blocked(s: State, o: Offer) {
  if (![...o.take].every((g) => s.cargo.includes(g)))
    return 'Needs ' + [...o.take].map((g) => goods[g]).join(' + ')
  if (s.cash + o.change < 0) return 'Not enough cash'
  if (s.cargo.length - o.take.length + o.give.length > 3) return 'Hold full'
  return ''
}
const refill = (s: State) => {
  while (s.hand.length < 4 && s.pile.length) s.hand.push(s.pile.shift()!)
}
function consume(s: State, c: string) {
  check(s.hand.includes(c), 'Card unavailable.')
  s.hand.splice(s.hand.indexOf(c), 1)
  s.selection = ''
  s.choices = []
  refill(s)
  s.lock++
}
function support(s: State) {
  const p = s.selection
  if (p === 'P') {
    for (const c of s.choices) {
      check(c !== p && s.hand.includes(c), 'Invalid discard.')
      s.hand.splice(s.hand.indexOf(c), 1)
    }
  } else if (p === 'X') {
    check(
      s.choices.length === 1 && s.route.includes(s.choices[0]!),
      'Mark a port already on your route.',
    )
    s.chart = s.choices[0]!
  } else if (p === 'A') s.voucher = true
  else throw new Error('Choose a support card.')
  s.last =
    ports[p] + (s.choices.length ? ' · ' + s.choices.map((k) => ports[k]).join(', ') : ' used')
  s.log.push('Day ' + s.day + ' · ' + s.last)
  consume(s, p)
}
function land(s: State) {
  s.phase = 'home'
  s.sold = []
  s.spend = ''
  s.voucher = false
  s.chart = ''
  const delivered = []
  for (const [g, d] of Object.entries(s.due)) {
    if (s.cargo.includes(g)) {
      s.cargo = s.cargo.replace(g, '')
      s.cash += orders[g]!
      delete s.due[g]
      delivered.push(goods[g] + ' £' + orders[g])
    }
  }
  s.last = delivered.length ? 'Delivered ' + delivered.join(' · ') : 'No new deliveries'
  s.log.push(`Day ${s.day} · Home. ${s.last}. Balance £${s.cash}.`)
  for (const [g, d] of Object.entries(s.due))
    if (s.day >= d) s.result = goods[g] + ' was due by day ' + d + '.'
  if (!Object.keys(s.due).length && s.cash >= 48) {
    s.result = `All three orders delivered by day ${s.day}. You returned with £${s.cash}.`
    s.won = true
  }
}
function trade(s: State, o: Offer) {
  const p = current(s)
  const back = s.phase === 'back'
  check(p && !supports.includes(p), 'Choose a port.')
  check(back || arrival(s) + 2 <= deadline(s), 'Turn home to meet the deadline.')
  check(!blocked(s, o), blocked(s, o))
  for (const g of o.take) s.cargo = s.cargo.replace(g, '')
  s.cargo += o.give
  s.cash += o.change
  if (o.free) s.voucher = false
  if (o.buy) s.booked = o.buy
  s.day++
  s.last = `${ports[p]} · ${o.label}${o.change ? ' · ' + (o.change > 0 ? '+' : '−') + '£' + Math.abs(o.change) : ''}`
  s.log.push(`Day ${s.day} · ${s.last} · Balance £${s.cash}`)
  if (back) {
    if (p !== s.chart) s.prev = p
    s.index--
    s.lock++
    if (s.index < 0) land(s)
  } else {
    s.route += p
    consume(s, p)
  }
}
function skipForced(s: State) {
  while (s.phase === 'back' && offers(s).every((o) => o.id === 'pass' || blocked(s, o))) {
    const reason =
      offers(s)
        .filter((o) => o.id !== 'pass')
        .map((o) => blocked(s, o))
        .join(' / ') || 'No trade available'
    s.skipped += (s.skipped ? ', ' : '') + ports[current(s)]
    s.log.push('Forced pass at ' + ports[current(s)] + ' · ' + reason)
    trade(s, offers(s).find((o) => o.id === 'pass')!)
  }
}
export const proceeds = (s: State) => s.sold.reduce((n, i) => n + price[s.cargo[Number(i)]!]!, 0)
export const qualified = (s: State) => !Object.keys(s.due).length && s.cash + proceeds(s) >= 48
function depart(s: State) {
  const total = proceeds(s)
  s.cargo = [...s.cargo].filter((_, i) => !s.sold.includes(String(i))).join('')
  s.sold = []
  s.cash += total
  s.lock++
  if (total) s.log.push('Sold spare goods for £' + total + '.')
  if (qualified(s)) {
    s.won = true
    s.result = `All orders filled. Day ${s.day} · £${s.cash} in the treasury.`
    return
  }
  if (s.day === 30) {
    s.result = `Day 30 · You needed £48 and finished with £${s.cash}.`
    return
  }
  if (s.spend) {
    check(market(s).includes(s.spend) && fee[s.spend]! <= s.cash, 'Choose an affordable charter.')
    s.cash -= fee[s.spend]!
    s.booked = s.spend
  }
  if (s.voyage > 1) s.cards.sort()
  shuffle(s.cards, s.rng)
  if (s.booked) {
    s.cards.unshift(s.booked)
    s.log.push('Chartered ' + ports[s.booked] + '.')
  }
  s.hand = s.cards.slice(0, 4)
  s.pile = s.cards.slice(4)
  s.voyage++
  s.phase = 'out'
  s.route = ''
  s.prev = ''
  s.selection = ''
  s.choices = []
  s.booked = ''
  s.voucher = false
  s.chart = ''
  s.spend = ''
  s.last = ''
  s.skipped = ''
}
export function step(s: State, action: string) {
  check(!s.result, 'The season is over.')
  const [verb, id = ''] = action.split(':')
  if (s.phase === 'out') {
    if (verb === 'practice' && s.route) {
      s.practice = !s.practice
      s.plan = []
      return
    }
    if (s.practice) {
      if (verb === 'try' && s.plan.length < s.route.length) {
        const test = preview(s, s.plan)
        check(
          offers(test).some((o) => o.id === id && !blocked(test, o)),
          'Unavailable',
        )
        s.plan.push(id)
        return
      }
      if (verb === 'back') {
        s.plan.pop()
        return
      }
      throw new Error('Close the preview before sailing.')
    }
    if (verb === 'select' && s.hand.includes(id)) {
      s.selection = s.selection === id ? '' : id
      s.choices = []
      return
    }
    if (verb === 'choose') {
      if (s.selection === 'P' && s.hand.includes(id) && id !== 'P') return toggle(s.choices, id, 2)
      if (s.selection === 'X' && s.route.includes(id)) {
        s.choices = [id]
        return
      }
    }
    if (verb === 'support') return support(s)
    if (verb === 'turn') {
      check(s.route, 'Make at least one call.')
      s.index = s.route.length - 1
      s.phase = 'back'
      s.hand = []
      s.selection = ''
      s.choices = []
      s.lock++
      s.last = ''
      return skipForced(s)
    }
  }
  if (verb === 'trade' && s.phase !== 'home') {
    const option = offers(s).find((o) => o.id === id)
    check(option, 'That trade is unavailable.')
    s.skipped = ''
    trade(s, option)
    return skipForced(s)
  }
  if (s.phase === 'home') {
    if (verb === 'sell' && s.cargo[Number(id)]) {
      toggle(s.sold, id, 3)
      if (qualified(s) || (s.spend && s.cash + proceeds(s) < fee[s.spend]!)) s.spend = ''
      return
    }
    if (verb === 'buy' && market(s).includes(id) && s.day < 30 && !qualified(s)) {
      check(s.cash + proceeds(s) >= fee[id]!, 'Not enough cash.')
      s.spend = s.spend === id ? '' : id
      return
    }
    if (verb === 'depart') return depart(s)
  }
  throw new Error('That action is unavailable.')
}
// A local return rehearsal never draws or looks at a hidden card.
export function preview(s: State, choices: string[]) {
  const copy = structuredClone(s)
  copy.index = copy.route.length - 1
  copy.phase = 'back'
  copy.log = []
  for (const id of choices) {
    const o = offers(copy).find((x) => x.id === id)!
    trade(copy, o)
  }
  return copy
}
