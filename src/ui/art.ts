import { ports, current, type State } from '../engine/index.ts'
import { btn } from './session.ts'
import { handAction } from './deck.ts'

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
const berths: Record<string, [number, number]> = {
  H: [112, 214],
  S: [47, 71],
  T: [138, 83],
  C: [317, 75],
  G: [271, 84],
  V: [76, 143],
  D: [134, 177],
  M: [208, 146],
  F: [306, 161],
  N: [230, 216],
  L: [302, 222],
}
// Keep shipping lines over water around the eleven quays.
const buoys: Record<string, [number, number]> = {
  a: [89, 69],
  b: [180, 86],
  c: [279, 54],
  d: [102, 105],
  e: [84, 161],
  f: [181, 147],
  g: [260, 132],
  r1: [271, 154],
  r2: [257, 124],
  r3: [276, 94],
  r4: [274, 109],
  r5: [260, 60],
  r6: [272, 139],
  r7: [353, 148],
  r8: [360, 98],
  r9: [354, 157],
  h: [149, 207],
  i: [168, 181],
  j: [283, 201],
  k: [245, 229],
  l: [263, 102],
  m: [99, 148],
  n: [181, 98],
  o: [82, 79],
  p: [172, 226],
  q: [315, 94],
  r: [269, 159],
  s: [250, 153],
  t: [281, 172],
  u: [269, 37],
  v: [50, 153],
  w: [37, 78],
  x: [105, 121],
  y: [98, 126],
  z: [89, 134],
  a1: [112, 108],
  a2: [121, 99],
  a3: [173, 88],
  a4: [238, 142],
  a5: [257, 69],
  a6: [172, 122],
  a7: [96, 142],
  a8: [170, 104],
  a9: [78, 136],
}
const sea = { ...berths, ...buoys }
const shore: [number, number, number, number][] = [
  [58, 109, 49, 24],
  [39, 36, 40, 26],
  [138, 42, 47, 33],
  [220, 62, 47, 31],
  [320, 42, 47, 25],
  [139, 138, 45, 24],
  [213, 112, 42, 24],
  [308, 128, 47, 24],
  [230, 184, 47, 24],
  [350, 205, 45, 31],
  [51, 203, 58, 42],
]
function clear(a: string, b: string) {
  const [x, y] = sea[a]!,
    [u, v] = sea[b]!
  if (a === b) return false
  return shore.every(([cx, cy, r, h]) => {
    const dx = (u - x) / r,
      dy = (v - y) / h,
      x0 = (x - cx) / r,
      y0 = (y - cy) / h
    const t = Math.min(1, Math.max(0, -(x0 * dx + y0 * dy) / (dx * dx + dy * dy)))
    return Math.hypot(x0 + t * dx, y0 + t * dy) > 1
  })
}
const points = Object.keys(sea)
const links = Object.fromEntries(points.map((id) => [id, points.filter((to) => clear(id, to))]))
function course(a: string, b: string, traffic = new Set<string>()) {
  const remaining = new Set(points)
  const dist: Record<string, number> = { [a]: 0 },
    parent: Record<string, string> = {}
  while (remaining.size) {
    const u = [...remaining].sort((i, j) => (dist[i] ?? Infinity) - (dist[j] ?? Infinity))[0]!
    if (u === b || dist[u] === undefined) break
    remaining.delete(u)
    for (const v of links[u]!) {
      if (!remaining.has(v)) continue
      const [x, y] = sea[u]!,
        [xx, yy] = sea[v]!
      const busy = traffic.has([u, v].sort().join(':')) ? 4 : 1
      const total =
        dist[u] +
        busy * Math.hypot(x - xx, y - yy) +
        (v in berths && v !== b ? 60 : 1) +
        (traffic.has(v) && v !== b ? 9 : 0)
      if ((dist[v] ?? Infinity) > total) {
        dist[v] = total
        parent[v] = u
      }
    }
  }
  const line = [b]
  while (parent[line[0]!]) line.unshift(parent[line[0]!]!)
  if (line[0] !== a) throw new Error('Missing course ' + a + b)
  line.slice(1).forEach((id, i) => {
    traffic.add(id)
    traffic.add([line[i]!, id].sort().join(':'))
  })
  const locations = line.map((id) => sea[id]!)
  let path = 'M' + locations[0]!.join(',')
  for (let i = 1; i < locations.length - 1; i++) {
    const [x, y] = locations[i]!,
      near = ([x2, y2]: [number, number]) => {
        const k = Math.min(0.38, 11 / Math.hypot(x2 - x, y2 - y))
        return [x + (x2 - x) * k, y + (y2 - y) * k].join(',')
      }
    path += ' L' + near(locations[i - 1]!) + ' Q' + x + ',' + y + ' ' + near(locations[i + 1]!)
  }
  return path + ' L' + locations[locations.length - 1]!.join(',')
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
        ? freight('!')
        : id === 'A'
          ? freight('t') + freight('w')
          : '<i class="map-roll"></i>'
    return `<span class="vignette crew-art" aria-hidden="true">${art}</span>`
  }
  const [x, y] = anchor
  return `<span class="vignette" aria-hidden="true" style="--mx:${((x - 44) / 302) * 100}%;--my:${((y - 26) / 208) * 100}%"></span>`
}
export function freight(g: string) {
  const i = 8 + 'twbcvdr!'.indexOf(g)
  return `<span class="token" aria-hidden="true" style="--x:${((i % 4) * 100) / 3}%;--y:${(Math.floor(i / 4) * 100) / 3}%"></span>`
}
export function board(s: State) {
  const journey = 'H' + s.route
  const here = s.phase === 'home' ? 'H' : s.phase === 'back' ? s.route[s.index]! : journey.slice(-1)
  const [sx, sy] = berths[here]!
  const stops = [...s.route]
    .map((k, i) => {
      const [x, y] = berths[k]!
      const past = s.phase === 'back' && i > s.index
      return `<g transform="translate(${x} ${y})"><circle r="6.7" fill="${past ? '#1a5060' : '#a83520'}" stroke="#fff3c8" stroke-width="1.2"/><text font-family="Body,sans-serif" font-size="9" text-anchor="middle" font-weight="850" y="3.2" fill="#fff6d5">${i + 1}</text></g>`
    })
    .join('')
  const traffic = new Set<string>()
  const lines = [...s.route]
    .map((k, i) => {
      const path = course(journey[i]!, k, traffic)
      const live = s.phase === 'back' ? i == s.index : i === s.route.length - 1
      const done = s.phase === 'home' || (s.phase === 'back' && i > s.index)
      return `<path d="${path}" stroke="${live ? '#79371e' : '#112f38'}" stroke-width="${live ? 4.2 : 3.1}" stroke-opacity="${done ? '.22' : '.86'}"/><path d="${path}" stroke="${live ? '#ffd36b' : '#fff9dd'}" opacity="${done ? '.4' : '1'}" stroke-width="${live ? 2.7 : 2.05}" stroke-dasharray="3.6 4.4"/>`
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
  return `<div class="chart"><svg viewBox="0 0 390 260" role="img" aria-label="Trade chart. Moored at ${ports[here] || 'Home'}">
 <g stroke-linecap="round" stroke-linejoin="round" fill="none">${lines}</g>${stops}
 <g transform="translate(${sx + (here === 'L' ? -18 : 16)} ${sy + 6})" stroke="#331e16" stroke-width="1.05" stroke-linejoin="round">
 <ellipse cx="0" cy="3" rx="13" ry="1.8" fill="#c2e6db" stroke="none"/>
 <path d="M-12 -2H12L7 3H-8Z" fill="#cc4427"/>
 <path d="M-1 -2V-23L8-21L-1-19M-3-19L-11-5H-3ZM1-16L10-5H1Z" fill="#fff4cb"/>
 </g></svg>${tags}</div>`
}
