import * as THREE from 'three'
import { rng } from '@/lib/random'

/** Four colours that give each mock video its own look. */
export interface Palette {
  bg: string
  a: string
  b: string
  c: string
}

/**
 * A mock "video". Everything is a pure function of time, so play, pause,
 * seek and playback speed all work like they do on a real video file.
 */
export interface SceneSpec {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  update: (t: number) => void
  bloom?: number
  exposure?: number
}

export interface SceneOptions {
  palette: Palette
  seed: number
  renderer: THREE.WebGLRenderer
}

export const col = (c: string) => new THREE.Color(c)

export const NOISE = /* glsl */ `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
}
float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+17.1; a*=0.5; } return v; }
`

let glowTex: THREE.Texture | null = null
function glowTexture() {
  if (glowTex) return glowTex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.25, 'rgba(255,255,255,.45)')
  r.addColorStop(0.6, 'rgba(255,255,255,.08)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  glowTex = new THREE.CanvasTexture(c)
  return glowTex
}

export function glow(color: string, size: number, opacity = 1) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color: col(color),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  )
  s.scale.setScalar(size)
  return s
}

export function dots(positions: Float32Array, color: string, size: number, opacity = 1) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map: glowTexture(),
      color: col(color),
      size,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  )
}

export function stars(seed: number, count = 1400, radius = 90, color = '#ffffff') {
  const r = rng(seed + 99)
  const p = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const u = r() * 2 - 1
    const th = r() * Math.PI * 2
    const q = Math.sqrt(1 - u * u)
    const d = radius * (0.7 + r() * 0.3)
    p.set([q * Math.cos(th) * d, u * d, q * Math.sin(th) * d], i * 3)
  }
  return dots(p, color, 0.55, 0.9)
}

/** Big inside-out sphere with a vertical colour gradient, used as a sky. */
export function sky(top: string, mid: string, bottom: string, horizon = 0) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { t: { value: col(top) }, m: { value: col(mid) }, b: { value: col(bottom) }, h: { value: horizon } },
      vertexShader: `varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 p; uniform vec3 t,m,b; uniform float h;
        void main(){ float y=p.y-h; vec3 c=y>0.?mix(m,t,pow(clamp(y*2.2,0.,1.),.65)):mix(m,b,clamp(-y*5.,0.,1.));
        gl_FragColor=vec4(c,1.); 
#include <tonemapping_fragment>
        #include <colorspace_fragment> }`,
    }),
  )
}

/** Soft studio lighting for shiny materials, tinted by the palette. */
export function studio(renderer: THREE.WebGLRenderer, p: Palette) {
  const s = new THREE.Scene()
  s.background = col(p.bg).multiplyScalar(0.5)
  const panel = (c: string, power: number, x: number, y: number, z: number, w: number, h: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(power), side: THREE.DoubleSide }),
    )
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  panel(p.a, 9, -6, 3, 2, 3, 6)
  panel(p.b, 7, 6, 2, -3, 3, 6)
  panel('#ffffff', 6, 0, 7, 1, 5, 2)
  panel(p.c, 3, 0, -2, -7, 9, 1.5)
  const gen = new THREE.PMREMGenerator(renderer)
  const env = gen.fromScene(s, 0.03).texture
  gen.dispose()
  return env
}

export function camera(fov: number, x: number, y: number, z: number) {
  const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 500)
  c.position.set(x, y, z)
  return c
}

export const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

/** Frees GPU memory when a scene is closed. */
export function disposeScene(scene: THREE.Scene) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose?.()
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    mats.forEach((x) => x.dispose())
  })
  scene.environment?.dispose()
}
