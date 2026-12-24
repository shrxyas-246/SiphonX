import * as THREE from 'three'

/**
 * Curved cinema screens. Pictures arrive already in display colours, so these
 * shaders pass them through without any tone mapping.
 */
const VERT = /* glsl */ `
uniform vec2 size; uniform float radius; varying vec2 u; varying vec3 w;
void main(){
  u=uv; vec3 p=position;
  float a=p.x*size.x/radius;
  p=vec3(sin(a)*radius, p.y*size.y, radius-cos(a)*radius);
  vec4 q=modelMatrix*vec4(p,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q;
}`

const FRAG = /* glsl */ `
uniform sampler2D still, live; uniform float mixLive, dim, opacity, corner, mirror; uniform vec2 size; uniform vec3 tint; varying vec2 u;
vec3 pic(vec2 q){ return mix(texture2D(still,q).rgb, texture2D(live,q).rgb, mixLive); }
void main(){
  vec2 p=(u-.5)*size; vec2 d=abs(p)-size*.5+corner;
  float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-corner;
  float a=1.-smoothstep(-fwidth(sd),fwidth(sd)*.4,sd);
  vec3 c;
  if(mirror>.5){
    vec2 q=vec2(u.x,1.-u.y); float b=.004+u.y*0.+(1.-q.y)*0.; float h=1.-u.y; c=vec3(0.);
    for(int i=-3;i<=3;i++) for(int j=-1;j<=1;j++) c+=pic(vec2(u.x+float(j)*.006*(1.+h*3.), clamp(h+float(i)*.011*(1.+h*4.),0.,1.)));
    c/=21.; a*=pow(1.-h,1.8)*.6;
  } else c=pic(u);
  c=mix(c,tint*dot(c,vec3(.3,.59,.11)),.12*(1.-dim))*dim;
  gl_FragColor=vec4(c,a*opacity);
}`

const blank = new THREE.DataTexture(new Uint8Array([10, 13, 26, 255]), 1, 1)
blank.needsUpdate = true

export interface ScreenMesh extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {}

export function curvedScreen(width: number, height: number, radius: number, mirror = false) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1, 40, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: mirror ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: {
        size: { value: new THREE.Vector2(width, height) },
        radius: { value: radius },
        still: { value: blank },
        live: { value: blank },
        mixLive: { value: 0 },
        dim: { value: 1 },
        opacity: { value: 1 },
        corner: { value: 0.07 },
        mirror: { value: mirror ? 1 : 0 },
        tint: { value: new THREE.Color('#7f8cff') },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    }),
  )
  m.frustumCulled = false
  return m as ScreenMesh
}

const cache = new Map<string, THREE.Texture>()
const loader = new THREE.TextureLoader()
export function picture(url: string) {
  let t = cache.get(url)
  if (!t) {
    t = loader.load(url)
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.anisotropy = 8
    cache.set(url, t)
  }
  return t
}

/** Soft coloured light behind a screen. */
export function backlight(width: number, height: number) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { c: { value: new THREE.Color('#6d4aff') }, power: { value: 0.5 } },
      vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 u; uniform vec3 c; uniform float power;
        void main(){ vec2 p=(u-.5)*2.; float d=length(max(abs(p)-vec2(.42,.3),0.)/vec2(.58,.7)); float g=pow(clamp(1.-d,0.,1.),2.4);
        float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)/200.; gl_FragColor=vec4(c,g*power+n*step(.01,g)); }`,
    }),
  )
}

/** Adds a fresh canvas to a box. Call the returned function to remove it. */
export function mountCanvas(host: HTMLElement, className = 'absolute inset-0 size-full') {
  const el = document.createElement('canvas')
  el.className = className
  el.setAttribute('aria-hidden', 'true')
  host.appendChild(el)
  return el
}

/** Runs a draw loop only while the canvas is on screen and the tab is visible. */
export function loop(el: HTMLElement, frame: (now: number, dt: number) => void) {
  let id = 0
  let last = 0
  let visible = true
  const tick = (now: number) => {
    id = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    frame(now / 1000, dt)
  }
  const sync = () => {
    cancelAnimationFrame(id)
    id = 0
    if (visible && !document.hidden) {
      last = performance.now()
      id = requestAnimationFrame(tick)
    }
  }
  const seen = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    sync()
  })
  seen.observe(el)
  document.addEventListener('visibilitychange', sync)
  sync()
  return () => {
    cancelAnimationFrame(id)
    seen.disconnect()
    document.removeEventListener('visibilitychange', sync)
  }
}
