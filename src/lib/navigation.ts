import { all, one, motion } from './dom'

export function navigation() {
  const mast = one('#mast')
  const toggle = one<HTMLButtonElement>('.menu-toggle')
  const menu = one('#section-links')
  const mobile = matchMedia('(max-width: 940px)')

  function expand(state: boolean) {
    toggle.setAttribute('aria-expanded',String(state))
    toggle.setAttribute('aria-label',state ? 'Close menu' : 'Open menu')
    mast.classList.toggle('expanded',state)
    menu.hidden = !state
  }

  toggle.addEventListener('click', () => expand(menu.hidden))
  mobile.addEventListener('change', () => expand(false))
  document.addEventListener('pointerdown', e => {
    if (!menu.hidden && !mast.contains(e.target as Node)) expand(false)
  })
  mast.addEventListener('click',e => {
    if ((e.target as Element).closest('a')) expand(false)
  })
  mast.addEventListener('focusout',e => {
    if (e.relatedTarget && !mast.contains(e.relatedTarget as Node)) expand(false)
  })
  document.addEventListener('keydown',e => {
    if (e.key !== 'Escape' || menu.hidden) return
    expand(false)
    toggle.focus()
  })

  const tabs = all<HTMLAnchorElement>('.navigation a')
  const chapters = tabs.map(t => document.getElementById(t.hash.slice(1)))
  const renew = () => {
    mast.classList.toggle('solid', scrollY > 32)
    let current = -1
    for (const [i,section] of chapters.entries()) {
      if (section && section.getBoundingClientRect().top <= innerHeight*.33) current = i
    }
    if ((document.querySelector('#enquire')?.getBoundingClientRect().top ?? Infinity) < innerHeight*.33) current = -1
    tabs.forEach((t,i) => {
      if (current === i) t.setAttribute('aria-current','location')
      else if (t.hasAttribute('aria-current')) t.removeAttribute('aria-current')
    })
  }
  addEventListener('scroll',renew,{passive:true})
  addEventListener('resize',renew)
  renew()
}

/** Keep jumps across the pinned shot immediate for buyers who already know their unit. */
export function reveal(target: HTMLElement, focus = true, smooth = true) {
  const distance = Math.abs(target.getBoundingClientRect().top)
  if (focus) {
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1
    target.focus({preventScroll:true})
  }
  const animate = smooth && !motion.matches && distance < innerHeight * 1.45
  target.scrollIntoView({behavior:animate ? 'smooth' : 'instant',block:'start'})
}
