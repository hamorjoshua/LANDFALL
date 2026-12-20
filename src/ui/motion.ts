// Measure the old table before the session replaces it. Animations reflect the
// committed state. They never advance play or update the save.
const table = '#bottom .table'
const items = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(table + ' ' + selector),
]
const center = (r: DOMRect) => [r.x + r.width / 2, r.y + r.height / 2] as const
const ease = 'cubic-bezier(.22,.68,.25,1)'

function glide(card: HTMLElement, from: DOMRect, delay: number, deal: boolean) {
  const to = card.getBoundingClientRect()
  const [x, y] = center(from)
  const [u, v] = center(to)
  const end = getComputedStyle(card).transform
  const small = from.width < to.width * 0.75
  const scale = small ? from.width / to.width : 1
  const start = `translate(${x - u}px, ${y - v}px) scale(${scale}) rotate(${deal ? -10 : 0}deg) ${end}`
  if (!small && Math.hypot(x - u, y - v) < 1) return
  const duration = deal ? 435 : small ? 295 : 185
  const timing: KeyframeAnimationOptions = { duration, delay, fill: 'backwards', easing: ease }
  if (deal) {
    const arc = `translate(${(x - u) * 0.36}px, ${(y - v) * 0.52 - 18}px) scale(.91) rotate(6deg) ${end}`
    card.animate(
      [
        { transform: start, zIndex: 5 },
        { transform: arc, zIndex: 5, offset: 0.44 },
        { transform: `translateY(2px) rotate(-1deg) ${end}`, zIndex: 5, offset: 0.81 },
        { transform: end, zIndex: 5 },
      ],
      timing,
    )
    const sleeve = card.querySelector('.turnover')!
    sleeve.classList.add('flipping')
    const flip = sleeve.animate(
      [
        { transform: 'perspective(550px) rotateY(-180deg)' },
        { transform: 'perspective(550px) rotateY(-180deg)', offset: 0.26 },
        { transform: 'perspective(550px) rotateY(0deg)' },
      ],
      { ...timing, easing: 'ease-in-out' },
    )
    flip.onfinish = flip.oncancel = () => sleeve.classList.remove('flipping')
  } else {
    card.animate([{ transform: start }, { transform: end }], timing)
  }
}

function putDown(card: HTMLElement, from: DOMRect, to: DOMRect, delay: number) {
  const [x, y] = center(from)
  const [u, v] = center(to)
  // This detached card is visual only, even if the player taps through the flight.
  const layer = document.createElement('div')
  layer.className = 'hand flight'
  layer.inert = true
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, {
    left: x + 'px',
    top: y + 'px',
    width: from.width + 'px',
    height: from.height + 'px',
  })
  card.removeAttribute('data-a')
  layer.append(card)
  document.body.append(layer)
  const movement = layer.animate(
    [
      { transform: 'translate(-50%, -50%)' },
      {
        transform: `translate(calc(-50% + ${u - x}px), calc(-50% + ${v - y}px)) scale(${to.width / from.width})`,
      },
    ],
    { duration: 240, delay, easing: ease, fill: 'backwards' },
  )
  movement.onfinish = movement.oncancel = () => layer.remove()
}

export function animateCards(action: string) {
  document.querySelectorAll('.flight').forEach((el) => el.remove())
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return
  const fresh = action === '!start' || action === 'depart'
  const played = action === 'support' || action === 'turn' || action.startsWith('trade:')
  if (!fresh && !played && !action.startsWith('select:') && !action.startsWith('choose:')) return

  const charter = document.querySelector<HTMLElement>('#bottom [data-next]')
  const reserved = charter?.getBoundingClientRect()
  const oldHand = new Map(
    items('[data-card]').map((card) => [
      card.dataset.card!,
      { card, box: card.getBoundingClientRect() },
    ]),
  )
  const oldRoute = new Map(
    items('[data-stop]').map((stop) => [stop.dataset.stop!, stop.getBoundingClientRect()]),
  )
  return () => {
    const deck = items('[data-pile="Draw"]')[0]
    if (!deck) return
    const from = deck.getBoundingClientRect()
    const hand = items('[data-card]')
    let first = fresh ? 45 : 110
    if (action === 'depart') {
      first = 230
      if (charter && reserved) {
        putDown(charter, reserved, from, 65)
        first = 335
      }
      deck.animate(
        [
          { transform: 'rotate(-6deg)' },
          { transform: 'translate(10px,-3px) rotate(8deg)' },
          { transform: 'rotate(-6deg)' },
        ],
        { duration: 230, easing: ease },
      )
    }
    let draw = 0
    for (const card of hand) {
      const k = card.dataset.card!
      const previous = oldHand.get(k)?.box ?? oldRoute.get(k)
      if (fresh || (!previous && played && card.matches('button'))) {
        glide(card, from, first + draw++ * 95, true)
      } else if (previous) {
        glide(card, previous, played ? 55 : 0, false)
      }
    }
    if (draw) {
      // Count down visually as each back leaves the stack. Only the label in
      // this render is touched. The accessible count is final from the start.
      const label = deck.parentElement!.querySelector('b')!
      const left = Number(label.textContent)
      label.textContent = String(left + draw)
      for (let i = 0; i < draw; i++) {
        const n = left + draw - i - 1
        window.setTimeout(
          () => {
            label.textContent = String(n)
          },
          first + i * 95,
        )
      }
    }
    if (!played) return
    const aside = items('[data-pile="Aside"]')[0]!
    let discarded = 0
    for (const [k, old] of oldHand) {
      if (hand.some((el) => el.dataset.card === k)) continue
      const target = items(`[data-stop="${k}"]`)[0] || aside
      putDown(old.card, old.box, target.getBoundingClientRect(), discarded++ * 32)
    }
  }
}
