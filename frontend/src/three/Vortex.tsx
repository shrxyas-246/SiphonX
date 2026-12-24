import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { thumb, VIDEOS } from '@/data/mockVideos'
import { prefersCalm } from '@/lib/utils'
import { loop, mountCanvas } from './display'
import { rng } from '@/lib/random'
import { makeRenderer } from './screen'

/**
 * The sign-in picture: thousands of videos drawn into one point, which is what
 * a recommendation engine does. This is where the name SiphonX comes from.
 */
export function Vortex({ boost }: { boost: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const fast = useRef(boost)
  fast.current = boost

  useEffect(() => {
    const box = host.current!
    const el = mountCanvas(box)
    const renderer = makeRenderer(el, { alpha: true, antialias: true })
    renderer.setClearColor(0, 0)
    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 80)

    // All thumbnails share one texture so the whole swirl is a single draw call.
    const cols = 8
    const rows = 4
    const atlas = document.createElement('canvas')
    atlas.width = cols * 256
    atlas.height = rows * 144
    const g = atlas.getContext('2d')!
    const tex = new THREE.CanvasTexture(atlas)
    tex.anisotropy = 8
    VIDEOS.slice(0, cols * rows).forEach((v, i) => {
      g.fillStyle = v.palette.a
      g.fillRect((i % cols) * 256, Math.floor(i / cols) * 144, 256, 144)
      const im = new Image()
      im.onload = () => {
        g.drawImage(im, (i % cols) * 256, Math.floor(i / cols) * 144, 256, 144)
        tex.needsUpdate = true
      }
      im.src = thumb(v.id)
    })

    const n = 190
    const r = rng(12)
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1.6, 0.9, 10, 1) as unknown as THREE.InstancedBufferGeometry)
    geo.instanceCount = n
    const seed = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) seed.set([i / n, r(), r(), i % (cols * rows)], i * 4)
    geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4))
    const FLOW = /* glsl */ `
      vec3 path(float k,float a0,float j){ float e=pow(1.-k,1.65); float rad=.32+e*(6.6+j*2.4); float a=a0+k*k*7.5+k*4.; return vec3(cos(a)*rad, sin(a)*rad*.9, 3.2-pow(k,.85)*15.); }`
    const mat = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: true,
      uniforms: { t: { value: 0 }, map: { value: tex }, far: { value: new THREE.Color('#5b3dff') } },
      vertexShader: `attribute vec4 seed; uniform float t; varying vec2 u,q; varying float k,face; ${FLOW}
        void main(){ k=fract(seed.x+t*.022); float a=seed.y*6.2832; vec3 c=path(k,a,seed.z); vec3 d=normalize(path(k+.012,a,seed.z)-c);
        vec3 inw=normalize(vec3(-c.xy,2.6)); vec3 up=normalize(cross(inw,d)); vec3 nn=cross(d,up);
        float s=mix(1.15,.2,pow(k,.8))*(.75+seed.z*.5); vec3 p=c+d*position.x*s+up*position.y*s+nn*(position.x*position.x)*-.09*s;
        face=.55+.45*abs(nn.z); u=uv; q=vec2(mod(seed.w,8.),3.-floor(seed.w/8.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 far; varying vec2 u,q; varying float k,face;
        void main(){ vec2 p=(u-.5)*vec2(1.6,.9); vec2 d=abs(p)-vec2(.8,.45)+.07; float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.07; float a=1.-smoothstep(-.012,.004,sd);
        vec3 c=texture2D(map,(q+clamp(u,.01,.99))/vec2(8.,4.)).rgb*face; c=mix(c,far*1.1,smoothstep(.45,1.,k)*.75);
        a*=smoothstep(0.,.07,k)*smoothstep(1.,.93,k); if(a<.02) discard; gl_FragColor=vec4(c*(1.+smoothstep(.7,1.,k)),a); }`,
    })
    const cards = new THREE.Mesh(geo, mat)
    cards.frustumCulled = false
    scene.add(cards)

    const m = 1500
    const ps = new Float32Array(m * 3)
    for (let i = 0; i < m * 3; i++) ps[i] = r()
    const pg = new THREE.BufferGeometry()
    pg.setAttribute('position', new THREE.BufferAttribute(ps, 3))
    const pm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: mat.uniforms.t, px: { value: 1 }, a: { value: new THREE.Color('#8a6bff') }, b: { value: new THREE.Color('#3ddcf5') } },
      vertexShader: `uniform float t,px; varying float k,h; ${FLOW} void main(){ k=fract(position.x+t*(.03+position.z*.03)); h=position.y; vec3 p=path(k,position.y*6.2832,position.z*1.3-.3); vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=px*(16./-m.z); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform vec3 a,b; varying float k,h; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(a,b,step(.6,h)),smoothstep(.5,0.,d)*smoothstep(0.,.1,k)*(.25+k*.6)); }`,
    })
    const pts = new THREE.Points(pg, pm)
    pts.frustumCulled = false
    scene.add(pts)

    const core = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec2 u; void main(){ float d=length(u); vec3 c=mix(vec3(.24,.86,.96),vec3(.43,.29,1.),smoothstep(.0,.55,d)); float g=pow(max(1.-d,0.),3.2)*.75+smoothstep(.1,.0,d)*.8; gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.12,.0,d)),g); }`,
      }),
    )
    core.position.z = -12.4
    scene.add(core)

    const resize = () => {
      const w = box.clientWidth
      const h = box.clientHeight
      if (!w || !h) return
      const dpr = Math.min(devicePixelRatio, 1.75)
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      // Slide the eye of the swirl to the right of the form on wide screens.
      if (w > 900) cam.setViewOffset(w, h, -w * 0.2, 0, w, h)
      else cam.setViewOffset(w, h, 0, h * 0.24, w, h)
      cam.updateProjectionMatrix()
      pm.uniforms.px.value = dpr * (h / 700)
    }
    const watch = new ResizeObserver(resize)
    watch.observe(box)
    resize()

    const mouse = new THREE.Vector2()
    const move = (e: PointerEvent) => mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
    addEventListener('pointermove', move)
    const calm = prefersCalm()
    let speed = 1
    let t = 20
    const stop = loop(el, (_, dt) => {
      speed += ((fast.current ? 13 : 1) - speed) * (1 - Math.exp(-dt * 3))
      if (!calm) t += dt * speed
      mat.uniforms.t.value = t
      cam.position.x += (mouse.x * 0.7 - cam.position.x) * 0.04
      cam.position.y += (-mouse.y * 0.45 - cam.position.y) * 0.04
      cam.position.z = 6.4 - (speed - 1) * 0.12
      cam.lookAt(0, 0, -8)
      renderer.render(scene, cam)
    })
    return () => {
      stop()
      watch.disconnect()
      removeEventListener('pointermove', move)
      renderer.dispose()
      renderer.forceContextLoss()
      el.remove()
    }
  }, [])

  return <div ref={host} className="absolute inset-0" />
}
