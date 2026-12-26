import { all, one, prepareMedia, setPressed } from './dom'

export function initWorkshop() {
  const group = one('.shop-angles')
  const angles = all('button', group)
  const prepare = prepareMedia(one('#workshop'))
  group.hidden = false
  angles.forEach((button,i) => {
    button.addEventListener('click', () => {
      prepare()
      const views = all<HTMLImageElement>('#shop-views img')
      for (const [j,view] of views.entries()) {
        setPressed(angles[j], i===j)
        view.setAttribute('aria-hidden', String(i!==j))
      }
    })
  })
}
