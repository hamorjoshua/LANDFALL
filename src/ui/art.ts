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
// Each entry locates the foot of a pop-up on the 390 × 260 sailing chart.
const quays: Record<string, [number, number, number]> = {
  H: [47, 219, 65],
  S: [44, 55, 55],
  T: [137, 56, 57],
  C: [325, 56, 56],
  G: [219, 80, 59],
  V: [45, 120, 56],
  D: [135, 156, 51],
  M: [219, 129, 46],
  F: [334, 148, 60],
  N: [235, 199, 59],
  L: [345, 230, 63],
}

// The face illustrations are a 4 × 4 print sheet. Both transparent sheets
// (port models and cargo) have four columns and three rows.
function tile(index: number, rows: number) {
  return `--x:${((index % 4) * 100) / 3}%;--y:${(Math.floor(index / 4) * 100) / (rows - 1)}%`
}

export function vignette(id: string) {
  return `<span class="vignette" aria-hidden="true" style="${tile('PGFNVTCDMLSXA'.indexOf(id), 4)}"></span>`
}

export function freight(g: string) {
  return `<span class="token" aria-hidden="true" style="${tile('twbcvdr'.indexOf(g), 3)}"></span>`
}
export function board(s: State) {
  const journey = 'H' + s.route
  const position = positionOf(s)
  const here = journey[position]!
  const stops = [...s.route]
    .map((k, i) => {
      const [x, y] = berths[k]!
      return `<circle cx="${x}" cy="${y}" r="3" fill="${i >= position ? '#1a5060' : '#b9351e'}" stroke="#fff3c8" stroke-width="1.2"/>`
    })
    .join('')
  const lines = tracks(s.route)
    .map((path, i) => {
      const live = s.phase === 'back' ? i === s.index : i === s.route.length - 1
      const done = s.phase === 'home' || (s.phase === 'back' && i > s.index)
      return `<path data-course d="${path}" stroke="${live ? '#5e3119' : '#003543'}" stroke-width="${live ? 4.2 : 3.1}" stroke-opacity="${done ? '.22' : '.86'}"/><path d="${path}" stroke="${live ? '#ffe077' : '#fff5d1'}" opacity="${done ? '.4' : '1'}" stroke-width="${live ? 3.3 : 2.15}" stroke-dasharray="5 4"/>`
    })
    .join('')
  const tags = Object.keys(quays)
    .filter((k) => k === 'H' || s.cards.includes(k))
    .map((k) => {
      const [x, y, size] = quays[k]!,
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
      const style = `data-quay="${k}" style="left:${x / 3.9}%;top:${y / 2.6}%;--size:${size / 3.9}cqw;${tile('HVTCGFNDMLS'.indexOf(k), 3)}"`
      const stop = s.route.indexOf(k)
      const number =
        stop === -1 ? '' : `<b class="${stop >= position ? 'past' : ''}">${stop + 1}</b>`
      const mark = `<i class="island" aria-hidden="true"></i><span>${number}${short[k]}</span>`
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
 <g stroke-linecap="round" stroke-linejoin="round" fill="none">${lines}</g>
 <defs>
   <radialGradient id="wake-tint" gradientUnits="userSpaceOnUse" cx="0" cy="7" r="36" gradientTransform="scale(1 .78)">
     <stop stop-color="#fff7de"/>
     <stop offset=".55" stop-color="#d2ebe0"/>
     <stop offset="1" stop-color="#76c5c5" stop-opacity="0"/>
   </radialGradient>
 </defs>
 <path class="wake" fill="url(#wake-tint)"/>${stops}</svg>
 ${tags}${ship(journey, position, s.phase === 'back')}</div>`
}
