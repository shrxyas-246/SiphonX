import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { thumb, type MockVideo } from '@/data/mockVideos'
import { prefersCalm } from '@/lib/utils'
import { backlight, curvedScreen, loop, mountCanvas, picture } from './display'
import { rng } from '@/lib/random'
import { makeRenderer, Screen } from './screen'

interface Props {
  videos: MockVideo[]
  index: number
  onIndex: (i: number) => void
  onOpen: () => void
}

const R = 6
/** How far the viewer sits behind the middle of the ring. */
const BACK = 2.6
const SPAN = 0.6
const STEP = 0.665
const W = R * SPAN
const H = (W * 9) / 16
const FLOOR = -H / 2 - 0.05

/** The Discover hero: a curved wall of screens. The middle one plays live. */
export function HeroWall({ videos, index, onIndex, onOpen }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const api = useRef({ videos, index, onIndex, onOpen })
  api.current = { videos, index, onIndex, onOpen }

  useEffect(() => {
    const box = host.current!
    const el = mountCanvas(box, 'absolute inset-0 size-full cursor-pointer touch-pan-y')
    const renderer = makeRenderer(el, { alpha: true, antialias: true })
    renderer.setClearColor(0x000000, 0)
    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(30, 2, 0.1, 60)
    const ring = new THREE.Group()
    scene.add(ring)
    const light = backlight(W * 2.3, H * 2.9)
    light.position.z = -R - 0.6
    scene.add(light)

    const slots = Array.from({ length: 7 }, () => {
      const pivot = new THREE.Group()
      const face = curvedScreen(W, H, R)
      const floor = curvedScreen(W, H, R, true)
      face.position.z = floor.position.z = -R
      floor.position.y = FLOOR * 2
      pivot.add(floor, face)
      ring.add(pivot)
      return { pivot, face, floor }
    })

    const r = rng(7)
    const n = 220
    const dust = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) dust.set([(r() - 0.5) * 11, (r() - 0.5) * 5, 0.5 - r() * 5.5], i * 3)
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3))
    const dustMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, px: { value: 1 }, c: { value: new THREE.Color('#ffffff') } },
      vertexShader: `uniform float t,px; varying float a; void main(){ vec3 p=position; p.y+=sin(t*.25+p.x*3.)*.18; p.x+=sin(t*.17+p.z*2.)*.2; vec4 m=modelViewMatrix*vec4(p,1.); a=.5+.5*sin(t*.8+position.x*9.); gl_PointSize=px*(9./-m.z); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c,smoothstep(.5,.0,d)*a*.32); }`,
    })
    const specks = new THREE.Points(dustGeo, dustMat)
    specks.frustumCulled = false
    scene.add(specks)

    let wide = true
    const resize = () => {
      const w = box.clientWidth
      const h = box.clientHeight
      if (!w || !h) return
      const dpr = Math.min(devicePixelRatio, 1.75)
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      wide = w > 820
      cam.aspect = w / h
      // Keep the middle screen about the same share of the picture at any size.
      const wantH = wide ? H / 0.56 : Math.max(H / 0.72, (W * 1.1) / cam.aspect)
      cam.fov = 2 * Math.atan(wantH / 2 / (R + BACK)) * (180 / Math.PI)
      cam.updateProjectionMatrix()
      dustMat.uniforms.px.value = dpr * (h / 520)
    }
    const watch = new ResizeObserver(resize)
    watch.observe(box)
    resize()

    let pos = api.current.index
    let drag: { x: number; from: number; moved: boolean } | null = null
    let live: { screen: Screen; key: number; t0: number } | null = null
    let settled = 0
    let fade = 0
    const mouse = new THREE.Vector2()
    const look = new THREE.Vector2()
    const calm = prefersCalm()
    const tint = new THREE.Color()

    const stop = loop(el, (now, dt) => {
      const { videos: list, index: goal } = api.current
      if (!drag) pos += (goal - pos) * (calm ? 1 : 1 - Math.exp(-dt * 6.5))
      const near = Math.round(pos)
      settled = !drag && Math.abs(goal - pos) < 0.02 ? settled + dt : 0
      const at = (i: number) => list[((i % list.length) + list.length) % list.length]

      if (settled > 0.35 && live?.key !== goal && !calm) {
        live?.screen.dispose()
        live = { screen: new Screen(renderer, at(goal), 1120, 630, false), key: goal, t0: now }
        fade = 0
      }
      if (live && live.key === near && Math.abs(near - pos) < 0.5) {
        live.screen.draw(at(near).still + (now - live.t0))
        renderer.setRenderTarget(null)
        fade = Math.min(1, fade + dt * 1.6)
      } else fade = 0

      slots.forEach((s, k) => {
        const i = near + k - 3
        const off = i - pos
        const v = at(i)
        s.pivot.rotation.y = -off * STEP
        s.pivot.visible = Math.abs(off) < 2.6
        const on = Math.max(0, 1 - Math.abs(off))
        for (const m of [s.face, s.floor]) {
          const q = m.material.uniforms
          q.still.value = picture(thumb(v.id))
          if (live) q.live.value = live.screen.texture
          q.mixLive.value = live && i === live.key && i === near ? fade : 0
          q.dim.value = 0.5 + on * 0.5
          // The screen behind the title stays faint so the words are easy to read.
          q.opacity.value = wide && off < 0 ? 1 - Math.min(1, -off) * 0.72 : 1
          q.tint.value.set(v.palette.a)
        }
        s.face.position.z = -R + on * 0.22
        s.floor.position.z = s.face.position.z
      })

      tint.set(at(near).palette.a).lerp(new THREE.Color(at(near).palette.b), 0.25)
      ;(light.material.uniforms.c.value as THREE.Color).lerp(tint, 1 - Math.exp(-dt * 3))
      light.material.uniforms.power.value = 0.36
      dustMat.uniforms.t.value = now
      dustMat.uniforms.c.value.lerp(tint, 0.05)

      look.lerp(mouse, 1 - Math.exp(-dt * 4))
      const shift = wide ? 0.115 : 0
      ring.rotation.y = -shift
      light.position.set(Math.sin(shift) * (R + 0.6), 0.1, -Math.cos(shift) * (R + 0.6))
      cam.position.set(look.x * 0.65, 0.16 - look.y * 0.3, BACK)
      cam.rotation.set(look.y * 0.012 - (wide ? 0.034 : 0.05), look.x * 0.035, 0)
      renderer.toneMappingExposure = 1
      renderer.render(scene, cam)
    })

    const down = (e: PointerEvent) => {
      if (e.button) return
      drag = { x: e.clientX, from: pos, moved: false }
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      if (e.pointerType === 'mouse' && !calm) mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1)
      if (!drag) return
      const d = (e.clientX - drag.x) / (b.width * 0.55)
      if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true
      if (drag.moved) pos = drag.from - d
    }
    const up = (e: PointerEvent) => {
      if (!drag) return
      const { moved, from } = drag
      drag = null
      if (moved) {
        const to = Math.abs(pos - from) > 0.16 ? Math.round(from + Math.sign(pos - from) * Math.max(1, Math.abs(Math.round(pos - from)))) : Math.round(from)
        api.current.onIndex(to)
        return
      }
      const b = el.getBoundingClientRect()
      const x = (e.clientX - b.left) / b.width
      const left = wide ? 0.3 : 0.08
      const right = wide ? 0.95 : 0.92
      if (x < left) api.current.onIndex(api.current.index - 1)
      else if (x > right) api.current.onIndex(api.current.index + 1)
      else api.current.onOpen()
    }
    const cancel = () => (drag = null)
    const leave = () => mouse.set(0, 0)
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)
    el.addEventListener('pointerleave', leave)

    return () => {
      stop()
      watch.disconnect()
      live?.screen.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      el.remove()
    }
  }, [])

  return <div ref={host} className="absolute inset-0" />
}
