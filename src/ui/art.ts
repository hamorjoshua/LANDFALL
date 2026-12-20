import { ports, current, type State } from '../engine/index.ts'
import { btn } from './session.ts'
import { handAction } from './deck.ts'
import { berths, positionOf, tracks } from './navigation.ts'
import { ship } from './ship.ts'

export const short: Record<string, string> = {
  V: 'Vineyard',
  T: 'Timber',
  G: 'Exchange',
  C: 'Cooperage',
  D: 'Dyehouse',
  N: 'Station',
  F: 'Fleece',
  H: 'Home',
  L: 'Mill',
  M: 'Weavers',
  S: 'Sailmaker',
}
const xy: Record<string, [number, number]> = {
  H: [62, 209],
  S: [43, 53],
  T: [137, 65],
  C: [322, 56],
  G: [223, 84],
  V: [58, 124],
  D: [137, 152],
  M: [212, 127],
  F: [307, 142],
  N: [233, 196],
  L: [346, 225],
}
const anchors: Record<string, [number, number]> = {
  T: [136, 40],
  S: [45, 32],
  V: [59, 103],
  G: [220, 61],
  C: [318, 42],
  D: [139, 134],
  N: [233, 178],
  M: [211, 112],
  F: [310, 125],
  L: [349, 205],
}
// Crop the same islands seen on the chart into the picture on each card.
export function vignette(id: string) {
  const anchor = anchors[id]
  if (!anchor) {
    const art =
      id === 'P'
        ? '<img class="pilot-ship" alt="" src="./art/brig.webp">'
        : id === 'A'
          ? freight('t') + freight('w')
          : '<i class="map-roll"></i>'
    return `<span class="vignette crew-art" aria-hidden="true">${art}</span>`
  }
  const [x, y] = anchor
  return `<span class="vignette" aria-hidden="true" style="--mx:${((x - 44) / 302) * 100}%;--my:${((y - 26) / 208) * 100}%"></span>`
}
export function freight(g: string) {
  const i = 8 + 'twbcvdr'.indexOf(g)
  return `<span class="token" aria-hidden="true" style="--x:${((i % 4) * 100) / 3}%;--y:${(Math.floor(i / 4) * 100) / 3}%"></span>`
}
export function board(s: State) {
  const journey = 'H' + s.route
  const position = positionOf(s)
  const here = journey[position]!
  const stops = [...s.route]
    .map((k, i) => {
      const [x, y] = berths[k]!
      const past = i >= position
      return `<g transform="translate(${x} ${y + (k === here ? 11 : 0)})"><circle r="6.7" fill="${past ? '#1a5060' : '#a83520'}" stroke="#fff3c8" stroke-width="1.2"/><text font-family="Body,sans-serif" font-size="9" text-anchor="middle" font-weight="850" y="3.2" fill="#fff6d5">${i + 1}</text></g>`
    })
    .join('')
  const lines = tracks(s.route)
    .map((path, i) => {
      const live = s.phase === 'back' ? i == s.index : i === s.route.length - 1
      const done = s.phase === 'home' || (s.phase === 'back' && i > s.index)
      return `<path data-course d="${path}" stroke="${live ? '#79371e' : '#112f38'}" stroke-width="${live ? 4.2 : 3.1}" stroke-opacity="${done ? '.22' : '.86'}"/><path d="${path}" stroke="${live ? '#ffd36b' : '#fff9dd'}" opacity="${done ? '.4' : '1'}" stroke-width="${live ? 2.7 : 2.05}" stroke-dasharray="3.6 4.4"/>`
    })
    .join('')
  const tags = Object.keys(xy)
    .filter((k) => k === 'H' || s.cards.includes(k))
    .map((k) => {
      const [x, y] = xy[k]!,
        open = s.hand.includes(k) && s.phase === 'out' && !s.practice
      const discard = open && s.selection === 'P'
      const paint =
        current(s) === k || (discard && s.choices.includes(k))
          ? 'active'
          : open
            ? 'available'
            : k === here
              ? 'here'
              : ''
      const style = `style="left:${x / 3.9}%;top:${y / 2.6}%"`
      const mark = `<span>${short[k]}</span>`
      return open
        ? btn(
            handAction(s, k),
            mark,
            'port-hit ' + paint,
            false,
            `aria-label="${discard ? 'Discard' : 'Select'} ${ports[k]}" ${style}`,
          )
        : `<div class="port-tag ${paint}" ${style}>${mark}</div>`
    })
    .join('')
  return `<div class="chart" data-journey="${journey}" data-position="${position}"><svg class="course" viewBox="0 0 390 260" role="img" aria-label="Trade chart. Moored at ${ports[here] || 'Home'}">
 <g stroke-linecap="round" stroke-linejoin="round" fill="none">${lines}</g>${stops}</svg>
 ${tags}${ship(journey, position, s.phase === 'back')}</div>`
}
