// Fold the cutouts about the paper tabs at their bases. Keep known ports visible
// on the chart so the player can plan before choosing the next card.
function openPort(model: HTMLElement, delay: number, fresh: boolean) {
  model.animate(
    [
      {
        transform: fresh
          ? 'perspective(220px) rotateX(85deg)'
          : 'perspective(220px) rotateX(28deg)',
      },
      { transform: 'perspective(220px) rotateX(-9deg) translateY(-2px)', offset: 0.62 },
      { transform: getComputedStyle(model).transform },
    ],
    { duration: fresh ? 415 : 300, delay, fill: 'backwards', easing: 'ease-out' },
  )
}

const goods = () => [...document.querySelectorAll<HTMLElement>('#board .pkg.full')]

// Match by type before animating, including duplicate loads of timber or wool.
// Selling or using the first good can shift every remaining slot to the left.
function unpack(before: HTMLElement[]) {
  const incoming: HTMLElement[] = []
  for (const slot of goods()) {
    const match = before.findIndex((old) => old.dataset.good === slot.dataset.good)
    if (match >= 0) before.splice(match, 1)
    else incoming.push(slot)
  }

  for (const slot of incoming) {
    const token = slot.querySelector<HTMLElement>('.token')!
    const old = before.shift()?.querySelector<HTMLElement>('.token')
    if (old) {
      const wrapper = document.createElement('span')
      wrapper.className = 'fold'
      token.before(wrapper)
      wrapper.append(old, token)
      const fold = old.animate(
        [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-90deg) translateY(-7px)' }],
        { duration: 175, delay: 80, fill: 'both', easing: 'ease-in' },
      )
      fold.onfinish = () => old.remove()
    }
    token.animate(
      [
        { transform: 'rotateY(90deg) translateY(-9px)' },
        { transform: 'rotateY(-12deg) translateY(2px)', offset: 0.71 },
        { transform: 'none' },
      ],
      { duration: 285, delay: old ? 255 : 110, fill: 'backwards', easing: 'ease-out' },
    )
  }
}

export function animateTheatre(action: string) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return
  const opening = action === '!start'
  const depart = action === 'depart'
  const trade = action.startsWith('trade:')
  if (!opening && !depart && !trade && !action.startsWith('select:')) return
  const known = new Set(
    [...document.querySelectorAll<HTMLElement>('[data-quay]')].map((port) => port.dataset.quay),
  )
  const previous = trade ? goods() : []
  return () => {
    const ports = document.querySelectorAll<HTMLElement>('[data-quay]')
    let delay = 0
    for (const port of ports) {
      const fresh = opening || (depart && !known.has(port.dataset.quay))
      if (!fresh && !port.classList.contains('active')) continue
      openPort(port.querySelector<HTMLElement>('.island')!, delay, fresh)
      delay += 38
    }
    if (trade) unpack(previous)
  }
}
