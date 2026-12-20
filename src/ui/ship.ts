import { bearing, berths, crossings } from './navigation.ts'

export function ship(journey: string, position: number, returning: boolean) {
  const port = journey[position]!
  const [x, y] = berths[port]!
  const facing =
    journey.length === 1
      ? 1
      : journey[position + 1]
        ? bearing(journey[position + 1]!, port)
        : returning
          ? bearing(port, journey[position - 1]!)
          : bearing(journey[position - 1]!, port)
  return `<svg class="ship" viewBox="0 0 390 260" aria-hidden="true">
    <path class="wake" fill="none" stroke="#fffce2" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="8 2 3 3"/>
    <g class="vessel" transform="translate(${x} ${y})">
      <ellipse cy=".5" rx="18" ry="3.1" fill="#063c43" opacity=".58"/>
      <path class="ripples" d="M-19 0q6-2 11 0t12 0t14 0M-14 2q6 2 12 .6t14 0" stroke="#9de4db" fill="none" stroke-width="1.3" stroke-linecap="round"/>
      <g class="rig" transform="scale(${facing} 1)">
        <image class="brig" href="./art/brig.webp" x="-21" y="-33.5" width="48" height="35.625"/>
        <path d="M-16 0q4 1.5 8 .4M-4 .9q5 1.3 11-.8q4-1.5 6-.6" stroke="#fffce7" stroke-width="1.25" stroke-linecap="round" fill="none"/>
      </g>
    </g>
  </svg>`
}

type Point = { x: number; y: number }

// A pair of widening ribbons follow the water the hull actually crossed. Draw
// behind the keel so the wake bends around the islands along with the ship.
function foam(at: (d: number) => Point, distance: number) {
  let d = ''
  for (const side of [-1, 1]) {
    let last = at(distance)
    for (let offset = 3; offset <= Math.min(distance, 42); offset += 3) {
      const p = at(distance - offset)
      const dx = last.x - p.x,
        dy = last.y - p.y
      const spread = (side * (1 + offset * 0.2)) / (Math.hypot(dx, dy) || 1)
      d +=
        (offset === 3 ? 'M' : 'L') +
        (p.x + dy * spread).toFixed(1) +
        ',' +
        (p.y - dx * spread).toFixed(1)
      last = p
    }
  }
  return d
}

function sail(chart: HTMLElement, from: number, to: number) {
  const journey = chart.dataset.journey!
  const ship = chart.querySelector<SVGSVGElement>('.ship')!
  const hull = ship.querySelector<SVGGElement>('.vessel')!
  const rig = ship.querySelector<SVGGElement>('.rig')!
  const wake = ship.querySelector<SVGPathElement>('.wake')!
  const paths = chart.querySelectorAll<SVGPathElement>('[data-course]')
  const outward = to > from
  let length = 0
  const legs = crossings(from, to).map((i) => {
    const path = paths[i]!
    const start = length
    length += path.getTotalLength()
    const direction = bearing(journey[i]!, journey[i + 1]!) * (outward ? 1 : -1)
    return { path, start, end: length, direction }
  })
  const legAt = (d: number) => legs.find((l) => d <= l.end) || legs[legs.length - 1]!
  const at = (d: number) => {
    const leg = legAt(d)
    return leg.path.getPointAtLength(outward ? d - leg.start : leg.end - d)
  }
  const duration = Math.min(1500, 430 + 1.8 * length + 75 * (legs.length - 1))
  const start = performance.now()
  ship.classList.add('underway')
  function frame(now: number) {
    if (!ship.isConnected) return
    const t = Math.max(0, Math.min(1, (now - start) / duration))
    const distance = length * t * t * (3 - 2 * t)
    const p = at(distance)
    // Face into a bend, keeping a steady heading on nearly vertical channels.
    const aft = at(Math.max(0, distance - 14))
    const ahead = at(Math.min(length, distance + 14))
    const dx = ahead.x - aft.x
    const facing = Math.abs(dx) > 5 ? Math.sign(dx) : legAt(distance).direction
    const roll = (ahead.y - aft.y) * 0.16 * Math.sin(Math.PI * t)
    hull.setAttribute('transform', `translate(${p.x} ${p.y})`)
    rig.setAttribute('transform', `scale(${facing} 1) rotate(${roll})`)
    wake.setAttribute('d', t < 1 ? foam(at, distance) : '')
    wake.style.opacity = String(Math.min(0.88, 5 * t, 5 * (1 - t)))
    if (t < 1) requestAnimationFrame(frame)
    else ship.classList.remove('underway')
  }
  frame(start)
}

// The session replaces the chart on every tap. A selection keeps any sailing
// already underway. A new crossing takes over immediately, with no input lock.
export function animateShip(action: string) {
  const before = document.querySelector<HTMLElement>('#board .chart')
  if (!before || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const from = Number(before.dataset.position)
  return () => {
    const chart = document.querySelector<HTMLElement>('#board .chart')!
    const to = Number(chart.dataset.position)
    if (from !== to && (action.startsWith('trade:') || action === 'turn')) {
      sail(chart, from, to)
    } else if (
      from === to &&
      action !== 'turn' &&
      action !== 'practice' &&
      before.dataset.journey === chart.dataset.journey
    ) {
      // Keep the original paths in the document for getPointAtLength().
      const vessel = before.querySelector('.ship')!
      if (vessel.classList.contains('underway')) {
        chart.querySelector('.course')!.replaceWith(before.querySelector('.course')!)
      }
      chart.querySelector('.ship')!.replaceWith(vessel)
    }
  }
}
