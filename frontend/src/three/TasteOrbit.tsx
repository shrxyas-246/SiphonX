import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { prefersCalm } from '@/lib/utils'
import { loop, mountCanvas } from './display'
import { studio } from './helpers'
import { makeRenderer } from './screen'

export const CATEGORY_COLOR: Record<string, string> = {
  Technology: '#7a5cff', Education: '#2f8dff', Science: '#22b8d6', Gaming: '#ff4f8b',
  Documentaries: '#ff9a4d', Music: '#c65bff', Sports: '#ff5f4a', Entertainment: '#e8b23a',
}

/** Profile picture of taste: bigger, closer planets are topics you watch more. */
export function TasteOrbit({ rows }: { rows: { category: string; share: number }[] }) {
  const host = useRef<HTMLDivElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const data = JSON.stringify(rows)

  useEffect(() => {
    const list: typeof rows = JSON.parse(data)
    const box = host.current!
    const el = mountCanvas(box)
    const renderer = makeRenderer(el, { alpha: true, antialias: true })
    renderer.setClearColor(0, 0)
    const scene = new THREE.Scene()
    scene.environment = studio(renderer, { bg: '#0a0d1c', a: '#6d4aff', b: '#3ddcf5', c: '#ffffff' })
    const cam = new THREE.PerspectiveCamera(34, 2, 0.1, 60)
    const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 6), new THREE.MeshPhysicalMaterial({ color: '#6d4aff', roughness: 0.15, metalness: 0.4, clearcoat: 1, emissive: '#3a1fd0', emissiveIntensity: 0.5 }))
    const lamp = new THREE.PointLight('#c9bcff', 40, 20)
    scene.add(sun, lamp, new THREE.HemisphereLight('#dfe4ff', '#20264a', 1))
    const planets = list.map((r, i) => {
      const size = 0.14 + r.share * 0.4
      const orbit = 1.4 + i * 0.5
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(size, 40, 28),
        new THREE.MeshPhysicalMaterial({ color: CATEGORY_COLOR[r.category], roughness: 0.32, metalness: 0.1, clearcoat: 0.8, transparent: r.share < 0.02, opacity: r.share < 0.02 ? 0.45 : 1 }),
      )
      const ring = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, k) => new THREE.Vector3(Math.cos((k / 128) * 6.2832) * orbit, 0, Math.sin((k / 128) * 6.2832) * orbit))),
        new THREE.LineBasicMaterial({ color: '#8b95c9', transparent: true, opacity: 0.22 }),
      )
      scene.add(m, ring)
      return { m, orbit, size, a: i * 2.4 + 0.6, s: 0.16 / Math.sqrt(orbit) }
    })
    const resize = () => {
      const w = box.clientWidth
      const h = box.clientHeight
      if (!w || !h) return
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      const k = Math.max(1, 1.45 / cam.aspect)
      cam.position.set(0, 8.6 * k, 9.2 * k)
      cam.lookAt(0, 0.35, 0)
      cam.updateProjectionMatrix()
    }
    const watch = new ResizeObserver(resize)
    watch.observe(box)
    resize()
    const v = new THREE.Vector3()
    const calm = prefersCalm()
    let t = 0
    const stop = loop(el, (_, dt) => {
      if (!calm) t += dt
      sun.rotation.y = t * 0.3
      planets.forEach((p, i) => {
        const a = p.a + t * p.s
        p.m.position.set(Math.cos(a) * p.orbit, 0, Math.sin(a) * p.orbit)
        const tag = labels.current?.children[i] as HTMLElement | undefined
        if (tag) {
          v.copy(p.m.position).add(new THREE.Vector3(0, -p.size * 0.8, p.size * 0.75 + 0.1)).project(cam)
          tag.style.transform = `translate(-50%, 0) translate(${((v.x + 1) / 2) * box.clientWidth}px, ${((1 - v.y) / 2) * box.clientHeight}px)`
        }
      })
      renderer.render(scene, cam)
    })
    return () => {
      stop()
      watch.disconnect()
      renderer.dispose()
      renderer.forceContextLoss()
      el.remove()
    }
  }, [data])

  return (
    <>
      <div ref={host} className="absolute inset-0" role="img" aria-label={`Your interests, strongest first: ${rows.map((r) => r.category).join(', ')}`} />
      <div ref={labels} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {rows.map((r) => (
          <span key={r.category} className="absolute left-0 top-0 whitespace-nowrap text-[13px] font-medium text-ink [text-shadow:0_0_6px_var(--panel),0_0_3px_var(--panel)]">{r.category}</span>
        ))}
      </div>
    </>
  )
}
