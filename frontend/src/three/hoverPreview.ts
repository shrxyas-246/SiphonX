import type { MockVideo } from '@/data/mockVideos'
import type * as THREE from 'three'
import { makeRenderer, Screen } from './screen'

/**
 * One shared canvas that jumps into whichever card the mouse rests on and
 * plays that video. Sharing it keeps the page to a single preview renderer.
 */
let canvas: HTMLCanvasElement | null = null
let renderer: THREE.WebGLRenderer | null = null
let screen: Screen | null = null
let raf = 0
let owner: HTMLElement | null = null

export function startPreview(host: HTMLElement, video: MockVideo) {
  stopPreview()
  try {
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.className = 'absolute inset-0 size-full opacity-0 transition-opacity duration-300'
      canvas.setAttribute('aria-hidden', 'true')
      renderer = makeRenderer(canvas)
      renderer.setSize(640, 360, false)
    }
    owner = host
    canvas.style.opacity = '0'
    host.appendChild(canvas)
    screen = new Screen(renderer!, video, 640, 360)
    const t0 = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      screen?.draw(video.still + (now - t0) / 1000)
      if (canvas) canvas.style.opacity = '1'
    }
    raf = requestAnimationFrame(tick)
  } catch {
    stopPreview()
  }
}

export function stopPreview(host?: HTMLElement) {
  if (host && host !== owner) return
  cancelAnimationFrame(raf)
  screen?.dispose()
  screen = null
  canvas?.remove()
  owner = null
}
