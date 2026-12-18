import { ports, current, type State } from '../engine/index.ts'
import { btn } from './session.ts'

const xy: Record<string, [number, number]> = {
  H: [65, 202],
  V: [66, 113],
  T: [135, 51],
  G: [222, 73],
  C: [318, 45],
  F: [309, 136],
  N: [238, 190],
  D: [149, 148],
  L: [357, 209],
  S: [40, 40],
  M: [213, 124],
}
const many = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
const cabin = (x: number, y: number, c = '#be5231') =>
  `<g transform="translate(${x} ${y})"><path d="M-7 0v-9L-1-15l7 6v9Z" fill="#ffedba"/><path d="M-9-8l7-8h10l5 8Z" fill="${c}"/><path d="M1-7h10v7H1Z" fill="#d89b5d"/><path d="M-4 0v-5h2v5M4-5v2m4-2v2"/></g>`
const fir = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M0-26L-7-9H-4L-9-3H9L4-9H7Z" fill="#337562"/><path d="M0-15V1M0-6L-4-10M0-11L3-15"/></g>`
const islands: Record<string, string> = {
  H:
    `<path d="M-14 1L-9-23H-2L2 1Z" fill="#fff1c0"/><path d="M-13-21V-29L-5-34L2-29V-21ZM-11-12H0V-7H-12Z" fill="#b43f2b"/><path fill="#ffe895" d="M-9-28H-2V-23H-9Z"/>` +
    cabin(8, 2),
  V:
    `<path fill="#97a860" d="M-22-1Q-11-24 15-11L20 1Z"/>${many(7, (i) => `<path stroke="#47683e" d="M${-18 + i * 5} 0l6-10"/>`)}` +
    cabin(4, -7),
  T:
    fir(-10, -1) +
    fir(0, 2) +
    fir(9, -1) +
    `<path stroke="#c57840" stroke-width="4" d="M-17 0H3M-15-4H3"/>`,
  G:
    cabin(-12, -2) +
    cabin(9, 1) +
    `<path fill="#fceac0" d="M-4 0V-19H4V0M-6-18L0-32L6-18Z"/><circle cx="0" cy="-13" r="2.5" fill="#ce993b"/>`,
  C:
    cabin(-6, 0) +
    `<path fill="#c68940" d="M6 0Q3-7 6-15H16Q19-7 16 0Z"/><path d="M5-12h12M5-3h12"/>`,
  D: cabin(6, -1, '#8c4658') + `<path d="M-17-1V-20M4-20H-17M-12-19V-5H-3V-19Z" fill="#a84e68"/>`,
  F:
    fir(11, 0) +
    many(
      3,
      (i) =>
        `<g transform="translate(${-12 + i * 8} ${-4 + (i % 2) * 4})"><ellipse rx="5" ry="4" fill="ivory"/><circle cx="4" cy="-2" r="1.8" fill="#374038"/><path d="M-2 3v3m4-3v3"/></g>`,
    ),
  N: `<path fill="#e8c997" d="M-17 0V-17H-7V-10H7V-17H17V0ZM0-10V-29L14-25L0-21"/><path d="M-4 0v-6h8v6" fill="#315163"/>`,
  M: cabin(-4, 0) + cabin(8, 2),
  L:
    cabin(-9, 0) +
    `<circle cx="7" cy="-5" r="9" fill="#d0a258"/><path d="M7-14V4M-2-5H16M0-12L14 2M0 2L14-12"/>`,
  S: `<path d="M-15 0H14L-6-27L-9-3H4Z" fill="#fff3c5"/>`,
}
function island(k: string, s: State) {
  const [x, y] = xy[k]!,
    active = current(s) === k
  const label: Record<string, string> = {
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
  const lit = s.hand.includes(k) && s.phase === 'out'
  return `<g transform="translate(${x} ${y})" stroke="#343f34" stroke-linejoin="round" stroke-width="1">
 <ellipse rx="32" ry="11" fill="none" stroke="#f9f0c7" opacity=".7" stroke-dasharray="13 4 5 2"/>
 <path fill="#ecd493" d="M-29 3l7-7 9 1 8-6 18 2 4 4 9 2 3 5-13 4-12-1-8 3-19-3Z"/>
 <path fill="#8eab61" d="M-21 0Q-9-15 5-5Q17-7 23 2Q6 6-21 0Z"/>
 ${islands[k]}
 <rect x="-32" y="10" width="64" height="16" rx="3" stroke="${active ? '#752d19' : '#fceec5'}" fill="${active ? '#ab442a' : lit ? '#154850' : '#f8eacf'}"/>
 <text text-anchor="middle" y="21.5" stroke="none" font-family="Body" font-size="10.6" font-weight="780" fill="${lit || active ? '#fff9e5' : '#294548'}">${label[k]}</text></g>`
}
export function board(s: State) {
  const chain = 'H' + s.route
  const targets = Object.keys(xy).filter((k) => k === 'H' || s.cards.includes(k))
  const position =
    s.phase === 'home' ? 'H' : s.phase === 'back' ? s.route[s.index]! : chain.slice(-1)
  const [x, y] = xy[position]!
  const paths = [...chain]
    .slice(1)
    .map((k, i) => {
      const [a, b] = xy[chain[i]!]!,
        [u, v] = xy[k]!
      return `<path d="M${a} ${b} Q${(a + u) / 2 + 9} ${(b + v) / 2 - 13} ${u} ${v}" stroke="${s.phase === 'back' && i > s.index ? '#698e8b' : '#b0452c'}" fill="none" stroke-width="2.8" stroke-dasharray="5 3"/>`
    })
    .join('')
  return `<div class="chart"><svg viewBox="0 0 390 240" aria-label="Chart of the trading ports" role="img">
 <defs><pattern id="waves" width="37" height="21" patternUnits="userSpaceOnUse"><path d="M0 8q4 3 8 0t8 0m5 10q4 3 8 0t8 0" stroke="#3d8580" opacity=".34" fill="none" stroke-width=".75"/></pattern>
 <linearGradient id="ocean" x2="1" y2="1"><stop stop-color="#d8e7d4"/><stop offset=".7" stop-color="#8ec9c1"/><stop offset="1" stop-color="#78b7b3"/></linearGradient>
 <path id="shore" d="M-4 -3H95L87 6L78 5L67 15L51 12L44 19L26 21L21 40L13 42L19 64L10 75L-4 80ZM397 -6H350L358 8L382 20L366 42L380 61L374 72L392 94ZM-4 246H156L151 235L117 230L96 219L80 211L76 199L55 188L35 187L31 176L8 174L-3 155Z"/></defs>
 <rect width="390" height="240" fill="url(#ocean)"/><rect width="390" height="240" fill="url(#waves)"/>
 <g stroke="#357d7b" stroke-width=".55" opacity=".5">${many(16, (i) => `<path d="M350 175l400 0" transform="rotate(${i * 22.5} 350 175)"/>`)}</g>
 <use href="#shore" stroke="#f2eed2" fill="#c4b880" stroke-width="14" opacity=".55"/>
 <use href="#shore" stroke="#e5d8aa" stroke-width="6" fill="#789453"/>
 <use href="#shore" stroke="#615c42" fill="#a7b675"/>
 <g stroke="#36513e" stroke-width=".8">${many(8, (i) => fir(1 + i * 6, 214 + (i % 4) * 5))}</g>
 <g transform="translate(350 175)" stroke="#386963" fill="#fff4cf"><circle r="16" fill="none"/>${many(4, (i) => `<path transform="rotate(${i * 90})" d="M0-21L5 0H-5Z"/><path transform="rotate(${i * 90})" d="M0-21L5 0H0Z" fill="#386963"/>`)}</g>
 ${paths}${targets.map((k) => island(k, s)).join('')}
 <g transform="translate(${x > 320 ? x - 32 : x + 32} ${y - 6})" stroke="#55382d" stroke-width="1.35" stroke-linejoin="round">
 <path d="M-13-2H12L7 4H-8Z" fill="#a8482a"/><path d="M0-2V-25L9-23L0-20M-2-20L-12-5H-2ZM3-18L10-6H3Z" fill="#fffbda"/>
 </g></svg>${targets
   .filter((k) => s.hand.includes(k) && s.phase === 'out' && !s.practice)
   .map((k) =>
     btn(
       'select:' + k,
       '',
       'port-hit',
       false,
       `aria-label="Select ${ports[k]}" style="left:${xy[k]![0] / 3.9}%;top:${xy[k]![1] / 2.4}%"`,
     ),
   )
   .join('')}</div>`
}
