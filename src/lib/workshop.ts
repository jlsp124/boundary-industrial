import { all, one, setPressed } from './dom'

export function initWorkshop() {
  const group = one('.shop-angles')
  const angles = all('button', group)
  const views = all<HTMLImageElement>('#shop-views img')
  group.hidden = false
  angles.forEach((button,i) => {
    button.addEventListener('click', () => {
      for (const [j,view] of views.entries()) {
        setPressed(angles[j], i===j)
        view.setAttribute('aria-hidden', String(i!==j))
      }
    })
  })
}
