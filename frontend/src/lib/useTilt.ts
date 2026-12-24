import { useCallback, type PointerEvent } from 'react'
import { prefersCalm } from './utils'

/** Makes an element with the "tilt" class lean toward the mouse. */
export function useTilt(max = 9) {
  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse' || prefersCalm()) return
      const el = e.currentTarget
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      el.dataset.on = '1'
      el.style.setProperty('--on', '1')
      el.style.setProperty('--ry', ((x - 0.5) * 2 * max).toFixed(2))
      el.style.setProperty('--rx', ((0.5 - y) * 2 * max).toFixed(2))
      el.style.setProperty('--mx', x.toFixed(3))
      el.style.setProperty('--my', y.toFixed(3))
    },
    [max],
  )
  const onPointerLeave = useCallback((e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget
    delete el.dataset.on
    for (const k of ['--on', '--rx', '--ry']) el.style.setProperty(k, '0')
  }, [])
  return { onPointerMove, onPointerLeave }
}
