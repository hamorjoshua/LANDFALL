import type { State } from '../engine/index.ts'

// The waterline is the end of each plotted course. Leave the sails clear of port labels.
export const berths: Record<string, [number, number]> = {
  H: [126, 221],
  S: [89, 83],
  T: [138, 104],
  C: [298, 103],
  G: [280, 94],
  V: [80, 166],
  D: [136, 201],
  M: [189, 174],
  F: [307, 191],
  N: [234, 245],
  L: [292, 231],
}
// Keep shipping lines over water around the eleven quays.
const buoys: Record<string, [number, number]> = {
  a: [89, 69],
  b: [180, 86],
  c: [279, 54],
  d: [102, 105],
  e: [84, 161],
  // The channel between Weavers and Station runs just below the island's rocks.
  f: [185, 147],
  g: [260, 147],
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
  y: [99, 123],
  z: [89, 134],
  a1: [112, 108],
  a2: [121, 99],
  a3: [173, 88],
  a4: [238, 147],
  a5: [257, 69],
  a6: [172, 122],
  a7: [96, 142],
  a8: [170, 104],
  a9: [78, 136],
  // Round the southern point of Dyehouse without doubling back from Vineyard.
  a10: [109, 182],
  a11: [136, 183],
}
const sea = { ...berths, ...buoys }
// Keep courses stable as charters open. Reserve the shores of all
// eleven ports, including the Weavers' islet, even before they are in play.
const shore: [number, number, number, number][] = [
  [54, 109, 50, 28],
  [39, 36, 49, 39],
  [138, 42, 47, 33],
  [220, 62, 47, 31],
  [320, 42, 47, 25],
  [136, 145, 46, 34],
  [216, 118, 53, 28],
  [332, 126, 45, 33],
  [240, 184, 51, 36],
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

// Reuse the outbound geometry on the return. Recomputing in reverse would give
// different crossings on routes where two legs share a channel.
export function tracks(route: string) {
  const traffic = new Set<string>()
  const journey = 'H' + route
  return [...route].map((port, i) => course(journey[i]!, port, traffic))
}

export function bearing(from: string, to: string) {
  const [x, y] = berths[from]!
  const [u, v] = berths[to]!
  return (u - x || y - v) < 0 ? -1 : 1
}

// Index 0 is home. The outward hand adds ports and the return consumes them.
export function positionOf(s: State) {
  return s.phase === 'out' ? s.route.length : s.phase === 'back' ? s.index + 1 : 0
}

// One decision may cover several legs when passes are forced.
export function crossings(from: number, to: number) {
  const legs = []
  const step = Math.sign(to - from)
  for (let i = from; i !== to; i += step) legs.push(Math.min(i, i + step))
  return legs
}
