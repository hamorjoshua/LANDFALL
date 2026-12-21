import { wake, waterline } from './foam.ts'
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
    <g class="vessel" transform="translate(${x} ${y})">
      <g class="rig" transform="scale(${facing} 1)">
        <g class="brig">
          <image href="./art/brig.webp" x="-20" y="-38" width="42" height="42"/>
          ${waterline}
        </g>
      </g>
    </g>
  </svg>`
}

function sail(chart: HTMLElement, from: number, to: number) {
  const journey = chart.dataset.journey!
  const ship = chart.querySelector<SVGSVGElement>('.ship')!
  const hull = ship.querySelector<SVGGElement>('.vessel')!
  const rig = ship.querySelector<SVGGElement>('.rig')!
  const trail = chart.querySelector<SVGPathElement>('.wake')!
  const bow = ship.querySelector<SVGGElement>('.bow')!
  const stern = ship.querySelector<SVGGElement>('.stern')!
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
    const position = `translate(${p.x} ${p.y})`
    hull.setAttribute('transform', position)
    trail.setAttribute('transform', position)
    rig.setAttribute('transform', `scale(${facing} 1) rotate(${roll})`)
    // Slide the rigid paper curls apart as the ship gains speed.
    const speed = 4 * t * (1 - t) * Math.min(1, (5 * length) / duration)
    bow.setAttribute('transform', `translate(${3.8 * speed} ${-1.2 * speed}) rotate(${-2 * speed})`)
    stern.setAttribute('transform', `translate(${-5 * speed} ${-0.8 * speed})`)
    trail.setAttribute('d', t < 1 ? wake(at, distance) : '')
    trail.style.opacity = String(Math.min(0.84, distance / 18, 4 * (1 - t)))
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
