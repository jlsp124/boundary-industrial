export const motion = matchMedia('(prefers-reduced-motion: reduce)')

export function one<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(selector)
  if (!el) throw new Error('Missing interface element ' + selector)
  return el
}

export function all<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return [...root.querySelectorAll<T>(selector)]
}

export function write(selector: string, text: string, root?: ParentNode) {
  one(selector,root).textContent = text
}

export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
export const ramp = (value: number, start: number, end: number) => clamp((value-start)/(end-start))
export const smooth = (t: number) => t*t*(3-2*t)

export function goTo(target: HTMLElement, smooth = true) {
  target.scrollIntoView({behavior: !motion.matches && smooth ? 'smooth' : 'instant', block: 'start'})
}

export function announce(text: string) {
  write('#announcement', text)
}

export function setPressed(button: HTMLElement, state: boolean) {
  button.setAttribute('aria-pressed', String(state))
}

export function toggleDialog(dialog: HTMLDialogElement, open: boolean) {
  if (dialog.open === open) return
  if (open) {
    dialog.showModal()
  } else {
    dialog.close()
  }
}
