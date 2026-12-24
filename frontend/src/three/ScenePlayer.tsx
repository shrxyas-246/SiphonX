import { useEffect, useRef } from 'react'
import type { MockVideo } from '@/data/mockVideos'
import { CinemaRoom } from './cinema'
import { loop, mountCanvas } from './display'
import { makeRenderer, Screen } from './screen'

interface Props {
  video: MockVideo
  /** Current playback time in seconds. Read on every frame. */
  time: React.RefObject<number>
  cinema?: boolean
  /** Small canvas that receives a blurred copy for the light around the player. */
  ambient?: React.RefObject<HTMLCanvasElement | null>
}

/** Shows a mock video: its 3D scene, drawn at the current playback time. */
export function ScenePlayer({ video, time, cinema = false, ambient }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const mode = useRef(cinema)
  mode.current = cinema

  useEffect(() => {
    const box = host.current!
    const el = mountCanvas(box)
    const renderer = makeRenderer(el, { antialias: true })
    let w = 0
    let h = 0
    let screen: Screen | null = null
    let room: CinemaRoom | null = null
    let drawn = ''
    const build = () => {
      screen?.dispose()
      screen = new Screen(renderer, video, Math.max(2, w), Math.max(2, h), !mode.current)
      if (mode.current) room ??= new CinemaRoom()
      room?.setSize(w / h || 1.78)
    }
    let built = mode.current
    const watch = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio, 1.5)
      const k = Math.min(1, 1920 / (box.clientWidth * dpr || 1))
      w = Math.round(box.clientWidth * dpr * k)
      h = Math.round(box.clientHeight * dpr * k)
      if (!w || !h) return
      renderer.setPixelRatio(1)
      renderer.setSize(w, h, false)
      if (mode.current) build()
      else if (screen) screen.resize(w, h)
      else build()
      drawn = ''
    })
    watch.observe(box)
    let frame = 0
    const stop = loop(el, (_, dt) => {
      if (!screen) return
      if (built !== mode.current) {
        built = mode.current
        build()
        drawn = ''
      }
      const key = time.current.toFixed(3)
      if (key === drawn && !mode.current) return
      drawn = key
      screen.draw(time.current + video.still)
      if (mode.current && room) {
        renderer.setRenderTarget(null)
        room.update(screen.texture, dt)
        renderer.render(room.scene, room.camera)
      } else if (ambient?.current && frame++ % 5 === 0) {
        const g = ambient.current.getContext('2d')
        g?.drawImage(el, 0, 0, ambient.current.width, ambient.current.height)
      }
    })
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      room?.mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1)
    }
    box.addEventListener('pointermove', move)
    return () => {
      stop()
      watch.disconnect()
      box.removeEventListener('pointermove', move)
      screen?.dispose()
      room?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      el.remove()
    }
  }, [video, time, ambient])

  return <div ref={host} className="absolute inset-0" aria-label={`Playing: ${video.title}`} role="img" />
}
