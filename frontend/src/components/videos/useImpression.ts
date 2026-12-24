import { useEffect, useRef } from 'react'
import { RULES, track } from '@/services/events'

/** Records one impression when at least half the card stays on screen for a second. */
export function useImpression<T extends HTMLElement>(content_id: string, position: number, surface: string) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let timer: number | undefined
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer)
        if (e.isIntersecting)
          timer = window.setTimeout(() => {
            track('impression', { content_id, position, surface })
            io.disconnect()
          }, RULES.impressionVisibleMs)
      },
      { threshold: 0.5 },
    )
    io.observe(el)
    return () => {
      clearTimeout(timer)
      io.disconnect()
    }
  }, [content_id, position, surface])
  return ref
}
