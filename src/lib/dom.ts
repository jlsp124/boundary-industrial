export const motion = matchMedia('(prefers-reduced-motion: reduce)')
export const saveData = (navigator as Navigator & {connection?:{saveData?: boolean}}).connection?.saveData === true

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

export function announce(text: string) {
  write('#announcement', text)
}

export function setPressed(button: HTMLElement, state: boolean) {
  button.setAttribute('aria-pressed', String(state))
}

/** Start the image request a little before the visitor reaches its section. */
export function prepareMedia(container: HTMLElement, trigger = container) {
  const templates = all<HTMLTemplateElement>('template[data-media]',container)
  const observer = new IntersectionObserver(entries=>{
    if (entries.some(e=>e.isIntersecting)) mount()
  },{rootMargin:'650px 0px'})
  function mount() {
    if (!templates.length) return
    observer.disconnect()
    for (const template of templates.splice(0)) template.replaceWith(template.content)
  }
  observer.observe(trigger)
  return mount
}
