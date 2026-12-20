import { actions, ports, supports, type State } from '../engine/index.ts'

// Cards have unique IDs. Reconstruct these zones from the existing save, including
// cards set aside at the turn. No extra event log or second shuffle is needed.
export function zones(s: State) {
  const draw = [...s.pile].sort((a, b) => ports[a]!.localeCompare(ports[b]!, 'en'))
  const route = s.phase === 'out' ? [...s.route] : [...s.route.slice(0, s.index + 1)]
  const hand = s.phase === 'out' ? s.hand : []
  const aside = s.cards
    .filter((k) => !draw.includes(k) && !hand.includes(k) && !route.includes(k))
    .sort((a, b) => ports[a]!.localeCompare(ports[b]!, 'en'))
  return { draw, hand, route, aside }
}

export function handAction(s: State, id: string) {
  return (s.selection === 'P' && id !== 'P' ? 'choose:' : 'select:') + id
}

export function handCopy(s: State) {
  const p = s.selection
  if (p === 'P') {
    const count = Math.min(1 + s.choices.length, s.pile.length)
    return count
      ? `Tap up to two other cards to discard. Draw ${count} for free.`
      : 'No cards left to draw. Discards won’t be replaced.'
  }
  if (p === 'X')
    return s.route
      ? 'Mark a port to skip it when checking the next connection.'
      : 'Play a port before using the Channel chart.'
  if (p === 'A') return 'Take a voucher for one free timber or wool this voyage.'
  if (s.last) return s.last
  if (s.day === 0)
    return s.mode === 'cloth'
      ? 'Try the Exchange first. Charter Weavers’ Wharf to make cloth next voyage.'
      : 'Try Timber Quay first. Sell one timber at the Vineyard and keep one for a barrel.'
  const first = s.hand[0]
  return first && s.log.at(-1) === 'Chartered ' + ports[first] + '.'
    ? `${ports[first]} joins your deck. Your new charter is dealt first.`
    : 'Tap a card to plan the next stop. Each port costs two days.'
}

// At most four cards are large enough to read across a phone. On the way
// home these are existing route cards, never another draw from the deck.
export function showing(s: State) {
  if (s.phase === 'out') return s.hand
  return [...s.route.slice(0, s.index + 1)].reverse().slice(0, 4)
}

export function returnText(k: string) {
  return actions[k]![1].replace('from C', 'from Cooperage').replace(
    'from M or L',
    'from Wharf or Mill',
  )
}

export function legible(k: string) {
  const pair = actions[k]!
  return supports.includes(k) ? pair.join('. ') : `Outward, ${pair[0]}. Homeward, ${returnText(k)}`
}
