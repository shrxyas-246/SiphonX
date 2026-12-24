import * as THREE from 'three'
import { rng } from '@/lib/random'
import { camera, col, dots, glow, NOISE, sky, smooth, stars, studio, type SceneOptions, type SceneSpec } from './helpers'

const M = new THREE.Matrix4()
const Q = new THREE.Quaternion()
const V = new THREE.Vector3()
const S = new THREE.Vector3()
const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) => {
  M.compose(V.set(x, y, z), Q.identity(), S.set(sx, sy, sz))
  mesh.setMatrixAt(i, M)
}

/* ---------- Technology / Education ---------- */

function neural({ palette: p, seed }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 9, 24)
  const g = new THREE.Group()
  scene.add(g)
  const layers = [5, 9, 13, 13, 9, 4].map((n, l) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + l
      const rad = n < 6 ? 1.1 : i % 2 ? 2.5 : 1.35
      return new THREE.Vector3((l - 2.5) * 2.5, Math.sin(a) * rad, Math.cos(a) * rad)
    }),
  )
  const all = layers.flat()
  const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial(), all.length)
  all.forEach((v, i) => {
    place(nodes, i, v.x, v.y, v.z, 0.17)
    nodes.setColorAt(i, col(i % 4 === 0 ? p.b : p.a).multiplyScalar(1.15))
  })
  g.add(nodes)
  const edges: [THREE.Vector3, THREE.Vector3][] = []
  for (let l = 0; l < layers.length - 1; l++)
    for (const a of layers[l]) for (const b of layers[l + 1]) if (r() < 0.55) edges.push([a, b])
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(edges.flat()),
    new THREE.LineBasicMaterial({ color: col(p.a), transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  g.add(lines)
  const pulses = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshBasicMaterial({ color: col(p.c).multiplyScalar(1.3) }),
    150,
  )
  const pick = Array.from({ length: 150 }, () => ({ e: edges[Math.floor(r() * edges.length)], o: r(), s: 0.25 + r() * 0.4 }))
  g.add(pulses)
  const cam = camera(42, 0, 0, 13)
  return {
    scene,
    camera: cam,
    bloom: 0.42,
    update(t) {
      pick.forEach(({ e, o, s }, i) => {
        const k = (o + t * s) % 1
        V.lerpVectors(e[0], e[1], k)
        place(pulses, i, V.x, V.y, V.z, 0.038 * Math.sin(k * Math.PI) + 0.008)
      })
      pulses.instanceMatrix.needsUpdate = true
      g.rotation.x = t * 0.12
      cam.position.set(Math.sin(t * 0.13 + 0.2) * 4.6, 2 + Math.sin(t * 0.2), 9.2)
      cam.lookAt(0, 0, 0)
    },
  }
}

function chip({ palette: p, seed, renderer }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 10, 26)
  scene.environment = studio(renderer, p)
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.3, 40),
    new THREE.MeshStandardMaterial({ color: col(p.bg).lerp(col(p.a), 0.09), roughness: 0.55, metalness: 0.35 }),
  )
  board.position.y = -0.15
  scene.add(board)
  const metal = (c: THREE.ColorRepresentation, rough = 0.28) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.9 })
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    b.position.set(x, y, z)
    scene.add(b)
    return b
  }
  box(4.6, 0.25, 4.6, 0, 0.12, 0, metal('#12141d', 0.5))
  box(3.7, 0.3, 3.7, 0, 0.38, 0, metal('#aab0c8', 0.24))
  const core = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, a: { value: col(p.a) }, b: { value: col(p.b) } },
      vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 u; uniform float t; uniform vec3 a,b; ${NOISE}
        void main(){ vec2 g=u*12.; vec2 c=floor(g), f=fract(g);
        float cell=step(.09,f.x)*step(.09,f.y); float on=hash(c+floor(t*2.+hash(c)*9.));
        vec3 k=mix(a,b,hash(c*1.7)); gl_FragColor=vec4(k*cell*(.14+1.15*pow(on,3.)),1.); }`,
    }),
  )
  core.rotation.x = -Math.PI / 2
  core.position.y = 0.535
  scene.add(core)
  // Traces leave the chip on four sides and bend once.
  const paths: THREE.Vector3[][] = []
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < 13; i++) {
      const o = (i - 6) * 0.32
      const out = 3.4 + r() * 3.5
      const bend = o + Math.sign(o || 1) * (0.6 + r() * 3.6)
      const pts = [[2.3, o], [out, o], [out + Math.abs(bend - o) * 0.7, bend], [15, bend]].map(([x, z]) => new THREE.Vector3(x, 0.03, z))
      pts.forEach((v) => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), (s * Math.PI) / 2))
      paths.push(pts)
    }
  const segs: THREE.Vector3[] = []
  paths.forEach((q) => q.slice(1).forEach((v, i) => segs.push(q[i], v)))
  const trace = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 0.055), metal(col(p.c).lerp(col('#c9a25a'), 0.55), 0.35), segs.length / 2)
  const X = new THREE.Vector3(1, 0, 0)
  for (let i = 0; i < segs.length; i += 2) {
    const d = segs[i + 1].clone().sub(segs[i])
    M.compose(segs[i].clone().addScaledVector(d, 0.5), Q.setFromUnitVectors(X, d.clone().normalize()), S.set(d.length() + 0.05, 1, 1))
    trace.setMatrixAt(i / 2, M)
  }
  scene.add(trace)
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal('#2a2f44', 0.4), 130)
  for (let i = 0; i < 130; i++) {
    const a = r() * Math.PI * 2
    const d = 4.6 + r() * 11
    const h = 0.15 + r() * 0.5
    place(parts, i, Math.cos(a) * d, h / 2, Math.sin(a) * d, 0.25 + r() * 0.7, h, 0.25 + r() * 0.6)
  }
  scene.add(parts)
  const n = 90
  const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: col(p.b).multiplyScalar(1.8) }), n)
  const run = Array.from({ length: n }, () => ({ q: paths[Math.floor(r() * paths.length)], o: r(), s: 0.12 + r() * 0.2, d: r() < 0.5 }))
  const curves = new Map(paths.map((q) => [q, new THREE.CurvePath<THREE.Vector3>()]))
  curves.forEach((c, q) => q.slice(1).forEach((v, i) => c.add(new THREE.LineCurve3(q[i], v))))
  scene.add(sparks)
  const light = new THREE.PointLight(p.a, 16, 14)
  light.position.set(0, 2.4, 0)
  scene.add(light, glow(p.a, 6, 0.14).translateY(0.9))
  const cam = camera(38, 6, 5, 8)
  return {
    scene,
    camera: cam,
    bloom: 0.3,
    update(t) {
      ;(core.material as THREE.ShaderMaterial).uniforms.t.value = t
      run.forEach(({ q, o, s, d }, i) => {
        const k = (o + t * s) % 1
        const v = curves.get(q)!.getPointAt(d ? k : 1 - k)
        place(sparks, i, v.x, 0.07, v.z, 0.055)
      })
      sparks.instanceMatrix.needsUpdate = true
      const a = 0.65 + t * 0.07
      cam.position.set(Math.cos(a) * 7.6, 4.1 + Math.sin(t * 0.17) * 0.8, Math.sin(a) * 7.6)
      cam.lookAt(0, 0.1, 0)
    },
  }
}

function streams({ palette: p, seed }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 10, 26)
  const mats: THREE.ShaderMaterial[] = []
  const cs = [p.a, p.b, p.c]
  for (let i = 0; i < 46; i++) {
    const y = (r() - 0.5) * 9
    const z = (r() - 0.5) * 7
    const lane = Math.floor(r() * 3) - 1
    const e = (r() - 0.5) * 0.7
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-13, y * 1.2, z),
      new THREE.Vector3(-6, y * 0.8, z * 0.8),
      new THREE.Vector3(-1, e, e * 0.8),
      new THREE.Vector3(2, e * 0.9, -e),
      new THREE.Vector3(6.5, lane * 2.1 + e, e),
      new THREE.Vector3(14, lane * 3.6 + e, e * 2),
    ])
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, c: { value: col(cs[lane + 1]) }, o: { value: r() }, s: { value: 0.12 + r() * 0.12 } },
      vertexShader: `varying vec2 u; varying float d; void main(){ u=uv; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 u; varying float d; uniform float t,o,s; uniform vec3 c;
        void main(){ float k=fract(u.x*3.-t*s*3.+o); float head=smoothstep(.62,.985,k)*(1.-smoothstep(.985,1.,k));
        gl_FragColor=vec4(c*(.13+1.25*head)*smoothstep(26.,8.,d),1.); }`,
    })
    mats.push(m)
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.035, 6), m))
  }
  const hub = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.07, 12, 60),
    new THREE.MeshBasicMaterial({ color: col(p.c).multiplyScalar(0.9) }),
  )
  hub.rotation.y = Math.PI / 2
  const hub2 = hub.clone()
  hub2.position.x = 1.6
  hub2.scale.setScalar(0.8)
  hub.position.x = -0.6
  scene.add(hub, hub2, glow(p.a, 4, 0.16))
  const cam = camera(44, 3, 2, 11)
  return {
    scene,
    camera: cam,
    bloom: 0.36,
    update(t) {
      mats.forEach((m) => (m.uniforms.t.value = t))
      cam.position.set(4.6 + Math.sin(t * 0.12) * 3, 2.4 + Math.sin(t * 0.19) * 1.2, 9.6)
      cam.lookAt(0.6, 0, 0)
    },
  }
}

function sorting({ palette: p, seed, renderer }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const n = 44
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 14, 32)
  scene.environment = studio(renderer, p)
  // Record a real merge sort so the video shows the true order of writes.
  const start = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[start[i], start[j]] = [start[j], start[i]]
  }
  const writes: [number, number][] = []
  const work = [...start]
  for (let w = 1; w < n; w *= 2)
    for (let lo = 0; lo < n; lo += w * 2) {
      const a = work.slice(lo, lo + w)
      const b = work.slice(lo + w, lo + w * 2)
      let k = lo
      while (a.length || b.length) {
        const v = !b.length || (a.length && a[0] <= b[0]) ? a.shift()! : b.shift()!
        work[k] = v
        writes.push([k++, v])
      }
    }
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.35 }), n)
  scene.add(bars)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshStandardMaterial({ color: col(p.bg), roughness: 0.34, metalness: 0.5 }))
  floor.rotation.x = -Math.PI / 2
  scene.add(floor, new THREE.AmbientLight('#ffffff', 0.35))
  const key = new THREE.DirectionalLight('#ffffff', 1.5)
  key.position.set(4, 8, 6)
  scene.add(key)
  const cam = camera(36, 0, 4, 14)
  const c1 = col(p.a)
  const c2 = col(p.b)
  const hot = col(p.c).multiplyScalar(3)
  const tmp = new THREE.Color()
  const total = 16
  return {
    scene,
    camera: cam,
    bloom: 0.16,
    update(t) {
      const k = Math.min(1, (t % (total + 3)) / total)
      const upto = Math.floor(k * writes.length)
      const now = [...start]
      for (let i = 0; i < upto; i++) now[writes[i][0]] = writes[i][1]
      const at = k < 1 ? writes[Math.min(upto, writes.length - 1)][0] : -1
      now.forEach((v, i) => {
        const h = 0.35 + (v / n) * 5
        place(bars, i, (i - n / 2 + 0.5) * 0.36, h / 2, 0, 0.27, h, 0.8)
        bars.setColorAt(i, i === at ? hot : tmp.copy(c1).lerp(c2, v / n))
      })
      bars.instanceMatrix.needsUpdate = true
      bars.instanceColor!.needsUpdate = true
      cam.position.set(-3.4 + Math.sin(t * 0.14) * 3.4, 4.6, 13.6)
      cam.lookAt(0.2, 2.35, 0)
    },
  }
}

/* ---------- Science ---------- */

function planet({ palette: p, seed }: SceneOptions): SceneSpec {
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.add(stars(seed))
  const sun = new THREE.Vector3(-0.75, 0.28, 0.6).normalize()
  const u = { t: { value: 0 }, a: { value: col(p.a) }, b: { value: col(p.b) }, c: { value: col(p.c) }, s: { value: sun }, k: { value: seed } }
  const vs = `varying vec3 n,w; varying vec2 u; varying vec3 l; void main(){ l=position; u=uv; n=normalize(mat3(modelMatrix)*normal); vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`
  const tone = `#include <tonemapping_fragment>
  #include <colorspace_fragment>`
  const g = new THREE.Group()
  g.rotation.z = 0.36
  g.rotation.x = 0.16
  scene.add(g)
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: vs,
      fragmentShader: `varying vec3 n,w,l; varying vec2 u; uniform vec3 a,b,c,s; uniform float t,k; ${NOISE}
        void main(){ float y=l.y*1.5; float w1=fbm(vec2(u.x*9.+t*.04,y*2.+k)); float band=fbm(vec2(y*2.4+w1*.75,k*3.));
        vec3 q=mix(a,b,smoothstep(.25,.7,band)); q=mix(q,c,smoothstep(.55,.85,fbm(vec2(u.x*14.+t*.06,y*6.)))*.4);
        float d=max(dot(n,s),0.); float sh=smoothstep(.0,.05,abs(l.y+l.x*.12-.62)); d*=mix(.35,1.,sh);
        float f=pow(1.-max(dot(n,normalize(cameraPosition-w)),0.),3.);
        gl_FragColor=vec4(q*(pow(d,.85)*1.02+.012)+c*f*(d*.7+.04),1.); 
${tone}
}`,
    }),
  )
  g.add(ball)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.3, 6.1, 160, 4),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: vs,
      fragmentShader: `varying vec3 n,w,l; varying vec2 u; uniform vec3 a,b,c,s; uniform float t,k; ${NOISE}
        void main(){ float r=length(l.xy); float v=fbm(vec2(r*9.,k))*.7+noise(vec2(r*46.,2.))*.4;
        float gap=smoothstep(.0,.06,abs(r-4.95)); float e=smoothstep(3.3,3.5,r)*smoothstep(6.1,5.7,r);
        vec3 o=w; float pr=dot(-o,s); float d=length(o+s*pr); float shade=(pr>0.&&d<2.6)?.06:1.;
        float grain=.75+.5*hash(floor(vec2(atan(l.y,l.x)*90.,r*60.)));
        gl_FragColor=vec4(mix(b,c,v)*.8*shade*grain,e*gap*smoothstep(.2,.75,v)*.95); 
${tone}
}`,
    }),
  )
  ring.rotation.x = -Math.PI / 2
  g.add(ring)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), new THREE.MeshStandardMaterial({ color: '#c9cbd8', roughness: 1 }))
  const light = new THREE.DirectionalLight('#ffffff', 3)
  light.position.copy(sun).multiplyScalar(10)
  scene.add(moon, light)
  const cam = camera(40, 0, 1.4, 11)
  return {
    scene,
    camera: cam,
    bloom: 0.25,
    update(t) {
      u.t.value = t
      ball.rotation.y = t * 0.05
      moon.position.set(Math.cos(t * 0.11 + 2.4) * 7.2, 1.2, Math.sin(t * 0.11 + 2.4) * 7.2)
      cam.position.set(Math.sin(t * 0.045 + 0.2) * 3.4, 2 + Math.sin(t * 0.08) * 1.1, 10.4 - smooth(0, 60, t) * 2.2)
      cam.lookAt(0.5, 0, 0)
    },
  }
}

function blackhole({ palette: p, seed }: SceneOptions): SceneSpec {
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  const back = stars(seed, 1800, 90)
  scene.add(back)
  const u = { t: { value: 0 }, a: { value: col(p.a) }, b: { value: col(p.b) }, c: { value: col(p.c) } }
  const disc = (inner: number, outer: number, dim: number) =>
    new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 200, 6),
      new THREE.ShaderMaterial({
        uniforms: { ...u, r0: { value: inner }, r1: { value: outer }, m: { value: dim } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec2 q; uniform float t,r0,r1,m; uniform vec3 a,b,c; ${NOISE}
          void main(){ float r=length(q); float k=clamp((r-r0)/(r1-r0),0.,1.); float an=atan(q.y,q.x);
          float sp=an+t*(1.5/pow(r,.8))+r*1.3; vec2 cs=vec2(cos(sp),sin(sp));
          float n=fbm(cs*3.2+r*2.7)*fbm(vec2(r*7.,cs.x*1.3+cs.y))*3.2;
          vec3 h=mix(c,mix(b,a,smoothstep(.2,.9,k)),smoothstep(0.,.35,k));
          float beam=1.+.65*cos(an+2.9); float e=smoothstep(0.,.05,k)*pow(1.-k,1.5);
          gl_FragColor=vec4(h*n*e*beam*m,1.); }`,
      }),
    )
  const flat = disc(1.75, 6.4, 1.35)
  flat.rotation.x = -Math.PI / 2
  const halo = disc(1.42, 2.5, 0.7)
  const hole = new THREE.Mesh(new THREE.SphereGeometry(1.38, 64, 48), new THREE.MeshBasicMaterial({ color: '#000000' }))
  const photon = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.022, 12, 160), new THREE.MeshBasicMaterial({ color: col(p.c).multiplyScalar(1.2) }))
  scene.add(flat, halo, hole, photon, glow(p.a, 15, 0.07))
  const cam = camera(42, 0, 1, 10)
  return {
    scene,
    camera: cam,
    bloom: 0.34,
    update(t) {
      u.t.value = t
      cam.position.set(Math.sin(t * 0.06) * 3, 1.25 + Math.sin(t * 0.1) * 0.7, 9.2 - smooth(0, 80, t) * 2.4)
      cam.lookAt(0, 0, 0)
      cam.rotateZ(-0.16)
      halo.quaternion.copy(cam.quaternion)
      photon.quaternion.copy(cam.quaternion)
      back.rotation.y = t * 0.006
    },
  }
}

function dna({ palette: p, seed, renderer }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 7, 21)
  scene.environment = studio(renderer, p)
  const n = 96
  const g = new THREE.Group()
  g.rotation.z = -1.02
  scene.add(g)
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.18, metalness: 0.1, clearcoat: 1 })
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 20), m, n * 2)
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), m.clone(), n)
  const Y = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i < n; i++) {
    const y = (i - n / 2) * 0.3
    const a = i * 0.29
    const A = new THREE.Vector3(Math.cos(a) * 1.65, y, Math.sin(a) * 1.65)
    const B = new THREE.Vector3(Math.cos(a + 2.5) * 1.65, y, Math.sin(a + 2.5) * 1.65)
    place(balls, i * 2, A.x, A.y, A.z, 0.27)
    place(balls, i * 2 + 1, B.x, B.y, B.z, 0.27)
    balls.setColorAt(i * 2, col(p.a))
    balls.setColorAt(i * 2 + 1, col(p.b))
    const d = B.clone().sub(A)
    M.compose(A.clone().addScaledVector(d, 0.5), Q.setFromUnitVectors(Y, d.clone().normalize()), S.set(0.075, d.length(), 0.075))
    rods.setMatrixAt(i, M)
    rods.setColorAt(i, r() < 0.5 ? col(p.c) : col('#e8ebff'))
  }
  g.add(balls, rods)
  const dust = new Float32Array(900).map(() => (r() - 0.5) * 22)
  scene.add(dots(dust, p.c, 0.1, 0.55))
  const key = new THREE.DirectionalLight('#ffffff', 1.4)
  key.position.set(3, 5, 6)
  scene.add(key)
  const cam = camera(40, 0, 0, 9)
  return {
    scene,
    camera: cam,
    bloom: 0.22,
    update(t) {
      g.children.forEach((c) => (c.rotation.y = t * 0.25))
      cam.position.set(Math.sin(t * 0.1) * 1.6, Math.sin(t * 0.07) * 1.2, 8 + Math.sin(t * 0.09) * 1.2)
      cam.lookAt(0, 0, 0)
    },
  }
}

/* ---------- Gaming ---------- */

function city({ palette: p, seed }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  const haze = col(p.bg).lerp(col(p.a), 0.22)
  scene.background = haze
  scene.fog = new THREE.Fog(haze, 12, 74)
  scene.add(sky(p.bg, '#' + haze.getHexString(), p.bg, 0.02))
  const rows = 26
  const gap = 3.4
  const period = rows * gap
  const cols = 9
  const heights = Array.from({ length: rows * cols * 2 }, () => 2 + Math.pow(r(), 2.4) * 15)
  const count = rows * cols * 2 * 2
  const mat = new THREE.ShaderMaterial({
    uniforms: { a: { value: col(p.a) }, b: { value: col(p.b) }, c: { value: col(p.c) }, f: { value: haze }, d: { value: col(p.bg) } },
    vertexShader: `varying vec3 w,n,s; varying float z,id; void main(){ vec4 q=instanceMatrix*vec4(position,1.); id=instanceMatrix[3].x*3.1+mod(instanceMatrix[3].z,${period.toFixed(2)})*7.7;
      s=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z)*position; n=normal; w=q.xyz; vec4 m=viewMatrix*q; z=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 w,n,s; varying float z,id; uniform vec3 a,b,c,f,d; ${NOISE}
      void main(){ vec2 g=vec2(abs(n.x)>.5?s.z:s.x,w.y)*vec2(3.2,2.6); vec2 i=floor(g),q=fract(g);
      float win=step(.2,q.x)*step(q.x,.78)*step(.25,q.y)*step(q.y,.78)*(1.-step(.5,n.y)); float h=hash(i+floor(id));
      vec3 k=h>.93?b:(h>.82?a:c); vec3 o=d*(.35+.5*max(n.y,0.))+k*win*step(.55,h)*(.12+h*.72);
      float edge=1.-smoothstep(0.,.5,w.y); o+=a*edge*.35;
      gl_FragColor=vec4(mix(o,f,smoothstep(12.,74.,z)),1.); 
#include <tonemapping_fragment>
      #include <colorspace_fragment> }`,
  })
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, count)
  blocks.frustumCulled = false
  let i = 0
  for (let rep = 0; rep < 2; rep++)
    for (let z = 0; z < rows; z++)
      for (let x = 0; x < cols * 2; x++) {
        const side = x < cols ? -1 : 1
        const h = heights[z * cols * 2 + x]
        place(blocks, i++, side * (4.3 + (x % cols) * 3.3), h / 2, -(z + rep * rows) * gap, 2.4, h, 2.5)
      }
  scene.add(blocks)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(90, 260), new THREE.MeshBasicMaterial({ color: col(p.bg).multiplyScalar(0.7) }))
  road.rotation.x = -Math.PI / 2
  road.position.z = -90
  scene.add(road)
  const cars = [p.b, p.c].map((c, k) => {
    const pts = dots(new Float32Array(60 * 3), c, 0.55)
    pts.frustumCulled = false
    scene.add(pts)
    return { pts, dir: k ? 1 : -1, data: Array.from({ length: 60 }, () => ({ x: (k ? 1 : -1) * (0.45 + (r() < 0.5 ? 0.75 : 0)), z: r() * 90, s: 7 + r() * 5 })) }
  })
  const cam = camera(58, 0, 4, 0)
  return {
    scene,
    camera: cam,
    bloom: 0.34,
    update(t) {
      const z = -((t * 3.2) % period)
      cam.position.set(Math.sin(t * 0.16) * 1.1, 4.4 + Math.sin(t * 0.13) * 1.7, z)
      cam.lookAt(Math.sin(t * 0.16 + 0.5) * 1.4, 4.4, z - 14)
      cars.forEach(({ pts, dir, data }) => {
        const a = pts.geometry.attributes.position as THREE.BufferAttribute
        data.forEach((q, k) => a.setXYZ(k, q.x, 0.22, z - ((((q.z + dir * t * q.s) % 90) + 90) % 90)))
        a.needsUpdate = true
      })
    },
  }
}

function voxel({ palette: p, seed }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.add(sky(p.bg, p.a, p.c, -0.12))
  scene.fog = new THREE.Fog(p.a, 34, 90)
  const g = new THREE.Group()
  scene.add(g)
  const cubes: [number, number, number, string][] = []
  const N = 9
  const h = (x: number, z: number) => Math.floor(2.4 * Math.sin(x * 0.42 + seed) + 1.9 * Math.cos(z * 0.5 - seed) + 1.4)
  for (let x = -N; x <= N; x++)
    for (let z = -N; z <= N; z++) {
      const d = Math.hypot(x, z)
      if (d > N - r() * 1.6) continue
      const top = Math.max(-1, h(x, z))
      const bottom = -Math.round((1 - d / N) * 8 + r() * 2) - 2
      for (let y = Math.max(bottom, top - 14); y <= top; y++) {
        if (y < top - 1 && d < N - 2.4 && y > bottom + 1) continue
        cubes.push([x, y, z, y === top ? (top < 0 ? '#4bb6e8' : top > 3 ? '#eef3ff' : r() < 0.5 ? '#58b368' : '#4aa35c') : y > top - 3 ? '#8a5a3c' : '#6d6f86'])
      }
      if (top >= 0 && top < 3 && d < N - 2 && r() < 0.07) {
        for (let k = 1; k <= 3; k++) cubes.push([x, top + k, z, '#6b4128'])
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = 0; c < 2; c++) if (r() < 0.88) cubes.push([x + a, top + 4 + c, z + b, r() < 0.5 ? p.b : '#f28fb1'])
      }
    }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.96, 0.96, 0.96), new THREE.MeshStandardMaterial({ roughness: 0.85 }), cubes.length)
  cubes.forEach(([x, y, z, c], i) => {
    place(mesh, i, x, y, z, 1)
    mesh.setColorAt(i, col(c).multiplyScalar(0.88 + r() * 0.2))
  })
  g.add(mesh)
  const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#8892c8', emissiveIntensity: 0.4 }), 46)
  for (let i = 0; i < 46; i++) {
    const a = Math.floor(i / 6) * 0.9 + r() * 0.35
    const d = 27 + (Math.floor(i / 6) % 3) * 5
    place(clouds, i, Math.cos(a) * d, -9 + (Math.floor(i / 6) % 4) * 4.4 + r(), Math.sin(a) * d, 2 + r() * 2.6, 1, 2 + r() * 1.6)
  }
  scene.add(clouds)
  const sun = new THREE.DirectionalLight('#fff1d6', 2.4)
  sun.position.set(8, 13, 7)
  scene.add(sun, new THREE.HemisphereLight('#dfe6ff', p.a, 0.95))
  const cam = camera(36, 0, 9, 30)
  return {
    scene,
    camera: cam,
    bloom: 0.03,
    update(t) {
      g.position.y = Math.sin(t * 0.7) * 0.35
      clouds.rotation.y = t * 0.02
      const a = 0.7 + t * 0.09
      cam.position.set(Math.cos(a) * 25, 11 + Math.sin(t * 0.13) * 3, Math.sin(a) * 25)
      cam.lookAt(0, -0.4, 0)
    },
  }
}

/* ---------- Documentaries ---------- */

function mountains({ palette: p, seed }: SceneOptions): SceneSpec {
  const scene = new THREE.Scene()
  scene.add(sky(p.bg, '#' + col(p.b).multiplyScalar(0.8).getHexString(), p.a, 0.0))
  const u = { t: { value: 0 }, lo: { value: col(p.a) }, hi: { value: col('#f4f6ff') }, f: { value: col(p.b) }, w: { value: col(p.c) }, k: { value: seed * 13.7 } }
  const geo = new THREE.PlaneGeometry(90, 90, 300, 300)
  geo.rotateX(-Math.PI / 2)
  scene.add(
    new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: `uniform float t,k; varying float h,z; varying vec3 n; ${NOISE}
          float H(vec2 q){ q+=vec2(k,-t*.55); float v=0.,a=1.,s=0.; vec2 e=q*.085; for(int i=0;i<6;i++){ float m=1.-abs(noise(e)*2.-1.); v+=m*m*a; s+=a; a*=.47; e=e*2.07+3.1; } v/=s;
            float valley=smoothstep(1.5,13.,abs(q.x-k)); return v*v*17.*(.12+valley); }
          void main(){ vec3 q=position; h=H(q.xz); q.y=h; float e=.32; n=normalize(vec3(h-H(position.xz+vec2(e,0.)),e,h-H(position.xz+vec2(0.,e))));
          vec4 m=modelViewMatrix*vec4(q,1.); z=-m.z; gl_Position=projectionMatrix*m; }`,
        fragmentShader: `varying float h,z; varying vec3 n; uniform vec3 lo,hi,f,w;
          void main(){ vec3 s=normalize(vec3(.55,.42,-.5)); vec3 N=normalize(n); float d=max(dot(N,s),0.);
          float snow=smoothstep(.55,.82,N.y+h*.03-.14); vec3 b=mix(lo,hi,snow);
          vec3 o=b*(d*.72*mix(vec3(1.),w,.7)+f*.17+.015); gl_FragColor=vec4(mix(o,f*.62,smoothstep(9.,58.,z)*.92),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment> }`,
      }),
    ),
  )
  const sun = glow(p.c, 30, 0.5)
  sun.position.set(16, 9, -60)
  const core = glow('#ffffff', 6, 0.75)
  core.position.copy(sun.position)
  scene.add(sun, core)
  const cam = camera(46, 0, 5, 20)
  return {
    scene,
    camera: cam,
    bloom: 0.15,
    update(t) {
      u.t.value = t
      cam.position.set(Math.sin(t * 0.09) * 1.6, 5.4 + Math.sin(t * 0.11) * 0.8, 20)
      cam.lookAt(1.8, 4.6, 0)
      cam.rotateZ(Math.sin(t * 0.12) * 0.03)
    },
  }
}

function ocean({ palette: p, seed }: SceneOptions): SceneSpec {
  const scene = new THREE.Scene()
  scene.add(sky(p.bg, p.a, p.bg, 0))
  const st = stars(seed, 900, 150, '#dfe6ff')
  scene.add(st)
  const moon = new THREE.Vector3(-9, 9.5, -60)
  const u = { t: { value: 0 }, d: { value: col(p.bg) }, s: { value: col(p.a) }, g: { value: col(p.c) }, m: { value: moon } }
  const geo = new THREE.PlaneGeometry(150, 110, 260, 200)
  geo.rotateX(-Math.PI / 2)
  const WAVE = `float W(vec2 p,float t){ float h=0.; h+=sin(p.x*.32+t*.8)*.34; h+=sin(p.y*.42-t*.95+p.x*.13)*.3; h+=sin((p.x+p.y)*.9+t*1.5)*.12; h+=sin(p.x*1.7-p.y*1.3+t*2.1)*.06; return h; }`
  const sea = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `uniform float t; varying vec3 w; ${WAVE} void main(){ vec3 q=position; q.y=W(q.xz,t); w=(modelMatrix*vec4(q,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform float t; uniform vec3 d,s,g,m; varying vec3 w; ${NOISE} ${WAVE}
        float R(vec2 p){ return W(p,t)+.07*noise(p*3.2+t*.9)+.035*noise(p*8.-t*1.3); }
        void main(){ float e=.05; float h=R(w.xz); vec3 n=normalize(vec3(h-R(w.xz+vec2(e,0.)),e,h-R(w.xz+vec2(0.,e))));
        vec3 v=normalize(cameraPosition-w); vec3 r=reflect(-v,n); float f=pow(1.-max(dot(n,v),0.),4.);
        vec3 c=mix(d*.55,s,clamp(f,0.,1.)*.9); float sp=pow(max(dot(r,normalize(m-w)),0.),260.)*1.9+pow(max(dot(r,normalize(m-w)),0.),26.)*.2;
        c+=g*sp; float z=length(cameraPosition-w); gl_FragColor=vec4(mix(c,s,smoothstep(28.,78.,z)*.9),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment> }`,
    }),
  )
  sea.position.z = -34
  scene.add(sea)
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshBasicMaterial({ color: col('#fdf6e6'), fog: false }))
  disc.position.copy(moon)
  scene.add(disc, glow(p.c, 26, 0.35).translateX(moon.x).translateY(moon.y).translateZ(moon.z))
  const boat = new THREE.Group()
  const dark = new THREE.MeshBasicMaterial({ color: col(p.bg).multiplyScalar(0.35), side: THREE.DoubleSide })
  const hull = new THREE.Shape()
  hull.moveTo(-1.5, 0.4)
  hull.quadraticCurveTo(-1.1, -0.35, -0.4, -0.35)
  hull.lineTo(0.8, -0.35)
  hull.quadraticCurveTo(1.4, -0.25, 1.75, 0.55)
  hull.closePath()
  boat.add(new THREE.Mesh(new THREE.ShapeGeometry(hull), dark))
  const sail = (pts: [number, number][]) => boat.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map((q) => new THREE.Vector2(...q)))), dark))
  sail([[0.05, 0.55], [0.05, 3.6], [-1.35, 0.7]])
  sail([[0.2, 0.6], [0.2, 3.1], [1.4, 0.75]])
  sail([[0.09, 0.3], [0.09, 3.8], [0.15, 3.8], [0.15, 0.3]])
  const lamp = glow('#ffb765', 0.9)
  lamp.position.set(-1.1, 0.75, 0.1)
  boat.add(lamp)
  scene.add(boat)
  const cam = camera(44, 0, 2, 9)
  const wave = (x: number, z: number, t: number) => Math.sin(x * 0.32 + t * 0.8) * 0.34 + Math.sin(z * 0.42 - t * 0.95 + x * 0.13) * 0.3
  return {
    scene,
    camera: cam,
    bloom: 0.3,
    update(t) {
      u.t.value = t
      const x = 2.6 - t * 0.02
      const z = -7
      boat.position.set(x, wave(x, z + 34, t) + 0.18, z)
      boat.rotation.z = Math.cos(x * 0.32 + t * 0.8) * 0.07
      cam.position.set(Math.sin(t * 0.07) * 0.9, 1.9 + Math.sin(t * 0.5) * 0.14, 6)
      cam.lookAt(-0.6, 2.7, -14)
    },
  }
}

/* ---------- Music ---------- */

function vinyl({ palette: p, renderer }: SceneOptions): SceneSpec {
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 9, 20)
  scene.environment = studio(renderer, p)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30, 0.6, 30), new THREE.MeshStandardMaterial({ color: col(p.bg).lerp(col(p.a), 0.13), roughness: 0.42, metalness: 0.3 }))
  deck.position.y = -0.48
  scene.add(deck)
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.6, 0.22, 96), new THREE.MeshStandardMaterial({ color: '#c3c8da', roughness: 0.25, metalness: 1 }))
  platter.position.y = -0.1
  scene.add(platter)
  const u = { t: { value: 0 }, a: { value: col(p.a) }, b: { value: col(p.b) }, c: { value: col(p.c) } }
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 128),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec2 q; varying vec3 w; void main(){ q=position.xy; vec4 m=modelMatrix*vec4(position,1.); w=m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }`,
      fragmentShader: `varying vec2 q; varying vec3 w; uniform float t; uniform vec3 a,b,c; ${NOISE}
        float an(vec3 T,vec3 L,vec3 v,float s){ float d=dot(T,normalize(L+v)); return pow(sqrt(max(1.-d*d,0.)),s); }
        void main(){ float r=length(q); vec3 v=normalize(cameraPosition-w); vec3 T=normalize(vec3(-w.z,0.,w.x));
        float gr=.62+.38*sin(r*170.)*.6+.2*noise(vec2(r*28.,1.)); float band=smoothstep(.0,.03,abs(fract(r*1.35)-.5)-.02);
        vec3 k=vec3(.012)+(a*an(T,normalize(vec3(-.8,.7,.3)),v,46.)*1.25+b*an(T,normalize(vec3(.9,.6,-.4)),v,46.)*1.05+vec3(1.)*an(T,normalize(vec3(.1,1.,.6)),v,140.)*.35)*gr*mix(.4,1.,band);
        float ang=atan(q.y,q.x)+t*3.49; float l=1.-smoothstep(1.12,1.135,r);
        vec3 lab=mix(b,c,step(.0,sin(ang*2.)*.5+.0)); lab=mix(lab,vec3(.02),smoothstep(.0,.02,.03-abs(r-.95))); lab*=.55+.25*max(v.y,0.);
        k=mix(k,lab,l); k=mix(k,vec3(.9),1.-smoothstep(.06,.075,r));
        gl_FragColor=vec4(k,1.); 
#include <tonemapping_fragment>
        #include <colorspace_fragment> }`,
    }),
  )
  disc.rotation.x = -Math.PI / 2
  disc.position.y = 0.03
  scene.add(disc)
  const steel = new THREE.MeshStandardMaterial({ color: '#e6e9f5', roughness: 0.18, metalness: 1 })
  const arm = new THREE.Group()
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.75, 0), new THREE.Vector3(-0.2, 0.75, 1.6), new THREE.Vector3(-0.55, 0.68, 3), new THREE.Vector3(-1.25, 0.3, 4.05)]), 40, 0.055, 12),
    steel,
  )
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.62), new THREE.MeshStandardMaterial({ color: col(p.b), roughness: 0.4 }))
  head.position.set(-1.36, 0.2, 4.22)
  head.rotation.y = 0.55
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.95, 40), steel)
  post.position.y = 0.25
  arm.add(tube, head, post)
  arm.position.set(4.35, 0, -2.6)
  scene.add(arm)
  const key = new THREE.PointLight('#ffffff', 26, 30)
  key.position.set(-3, 6, 4)
  scene.add(key)
  const cam = camera(36, 0, 4, 8)
  return {
    scene,
    camera: cam,
    bloom: 0.25,
    update(t) {
      u.t.value = t
      arm.rotation.y = -0.12 - ((t * 0.002) % 0.3)
      const a = 1.15 + Math.sin(t * 0.08) * 0.5
      cam.position.set(Math.cos(a) * 7.4, 3.3 + Math.sin(t * 0.11) * 0.6, Math.sin(a) * 7.4)
      cam.lookAt(0.5, 0, -0.1)
    },
  }
}

function equalizer({ palette: p, seed, renderer }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 9, 24)
  scene.environment = studio(renderer, p)
  const n = 72
  const rings = 3
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.2, emissiveIntensity: 0 }), n * rings)
  const tops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), n * rings)
  scene.add(bars, tops)
  const freq = Array.from({ length: n }, () => [1.3 + r() * 2.6, r() * 6.3, 3 + r() * 4, r() * 6.3])
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: col(p.bg).lerp(col(p.a), 0.06), roughness: 0.16, metalness: 0.75 }))
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 48, 32), new THREE.MeshPhysicalMaterial({ color: col(p.c), roughness: 0.08, metalness: 0.9, clearcoat: 1 }))
  scene.add(orb)
  const l = new THREE.PointLight(p.a, 26, 18)
  l.position.set(0, 3, 0)
  scene.add(l, new THREE.AmbientLight('#ffffff', 0.18))
  const c1 = col(p.a)
  const c2 = col(p.b)
  const tmp = new THREE.Color()
  const cam = camera(40, 0, 4, 11)
  return {
    scene,
    camera: cam,
    bloom: 0.26,
    update(t) {
      const beat = Math.pow(1 - ((t * 1.9) % 1), 3)
      for (let k = 0; k < rings; k++)
        for (let i = 0; i < n; i++) {
          const f = freq[(i + k * 9) % n]
          const mir = Math.abs(((i / n) * 2 + k * 0.3) % 2 - 1)
          const h = 0.12 + (0.5 + 0.5 * Math.sin(t * f[0] * 2 + f[1])) * (0.5 + 0.5 * Math.sin(t * f[2] + f[3])) * (1.9 - k * 0.45) * (0.7 + mir) + beat * mir * 0.9
          const a = (i / n) * Math.PI * 2 + t * 0.05 * (k % 2 ? -1 : 1)
          const d = 2.6 + k * 1.35
          const id = k * n + i
          Q.setFromAxisAngle(S.set(0, 1, 0), -a)
          M.compose(V.set(Math.cos(a) * d, h / 2, Math.sin(a) * d), Q, S.set(0.5, h, 0.13 + k * 0.035))
          bars.setMatrixAt(id, M)
          M.compose(V.set(Math.cos(a) * d, h + 0.035, Math.sin(a) * d), Q, S.set(0.52, 0.05, 0.14 + k * 0.035))
          tops.setMatrixAt(id, M)
          tmp.copy(c1).lerp(c2, Math.min(1, h / 2.6))
          bars.setColorAt(id, tmp)
          tops.setColorAt(id, tmp.multiplyScalar(1.25))
        }
      for (const m of [bars, tops]) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor!.needsUpdate = true
      }
      orb.position.y = 1.35 + beat * 0.35
      orb.scale.setScalar(1 + beat * 0.12)
      const a = t * 0.09 + 0.8
      cam.position.set(Math.cos(a) * 8.6, 3.7 + Math.sin(t * 0.17), Math.sin(a) * 8.6)
      cam.lookAt(0, 0.7, 0)
    },
  }
}

/* ---------- Sports ---------- */

function basket({ palette: p, seed, renderer }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 16, 46)
  scene.environment = studio(renderer, p)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 60),
    new THREE.ShaderMaterial({
      uniforms: { a: { value: col('#a8672f') }, f: { value: col(p.bg) }, g: { value: col(p.a) } },
      vertexShader: `varying vec3 w; varying float z; void main(){ vec4 m=modelMatrix*vec4(position,1.); w=m.xyz; vec4 q=viewMatrix*m; z=-q.z; gl_Position=projectionMatrix*q; }`,
      fragmentShader: `varying vec3 w; varying float z; uniform vec3 a,f,g; ${NOISE}
        float L(float d){ return 1.-smoothstep(.04,.06,abs(d)); }
        void main(){ vec2 q=w.xz; float b=floor(q.x*2.6); vec3 c=a*(.42+.2*hash(vec2(b,floor(q.y*.35+hash(vec2(b,3.))*7.)))+.07*noise(vec2(q.x*30.,q.y*2.)));
        float key=step(abs(q.x),2.4)*step(q.y,5.8)*step(0.,q.y); c=mix(c,g*.35,key*.75);
        float l=0.; l=max(l,L(abs(q.x)-2.4)*step(0.,q.y)*step(q.y,5.8)); l=max(l,L(q.y-5.8)*step(abs(q.x),2.4)); l=max(l,L(length(q-vec2(0.,5.8))-1.8)*step(5.8,q.y)); l=max(l,L(length(q-vec2(0.,1.2))-6.75)*step(1.,q.y)); l=max(l,L(q.y));
        c=mix(c,vec3(.95),l*.9); float sp=exp(-dot(q-vec2(0.,5.),q-vec2(0.,5.))*.018); c*=.25+1.5*sp;
        gl_FragColor=vec4(mix(c,f,smoothstep(18.,44.,z)),1.); 
#include <tonemapping_fragment>
        #include <colorspace_fragment> }`,
    }),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 0.05), new THREE.MeshPhysicalMaterial({ color: '#dfe6ff', transparent: true, opacity: 0.26, roughness: 0.05 }))
  board.position.set(0, 3.6, 0.9)
  const white = new THREE.MeshBasicMaterial({ color: '#aeb6d6' })
  const frame = (w: number, h: number, y: number, k: number) => {
    for (const [sx, sy, x, yy] of [[w, k, 0, h / 2], [w, k, 0, -h / 2], [k, h, w / 2, 0], [k, h, -w / 2, 0]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, 0.06), white)
      b.position.set(x, y + yy, 0.93)
      scene.add(b)
    }
  }
  frame(1.95, 1.2, 3.6, 0.05)
  frame(0.62, 0.46, 3.45, 0.04)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.025, 12, 48), new THREE.MeshStandardMaterial({ color: '#ff5a26', emissive: '#ff4a16', emissiveIntensity: 0.6 }))
  rim.rotation.x = Math.PI / 2
  rim.position.set(0, 3.15, 1.36)
  const netPts: THREE.Vector3[] = []
  for (let i = 0; i < 14; i++)
    for (let k = 0; k < 4; k++)
      for (const d of [1, -1]) {
        const f = (j: number, a: number) => new THREE.Vector3(Math.cos(a) * (0.37 - j * 0.045), 3.15 - j * 0.14, 1.36 + Math.sin(a) * (0.37 - j * 0.045))
        const a = ((i + k * 0.5 * 1) / 14) * Math.PI * 2
        netPts.push(f(k, a), f(k + 1, a + (d * Math.PI) / 14))
      }
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(netPts), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }))
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), new THREE.MeshStandardMaterial({ color: '#232842', roughness: 0.5 }))
  pole.position.set(0, 1.8, -0.6)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.6), pole.material)
  beam.position.set(0, 3.5, 0.15)
  scene.add(board, rim, net, pole, beam)
  const crowd = new Float32Array(1500 * 3)
  for (let i = 0; i < 1500; i++) {
    const row = Math.floor(r() * 12)
    crowd.set([(r() - 0.5) * 44, 1.2 + row * 0.75, -7 - row * 1.1], i * 3)
  }
  scene.add(dots(crowd, p.b, 0.34, 0.35))
  const flash = dots(new Float32Array(crowd.slice(0, 36)), '#ffffff', 1.5, 0.9)
  scene.add(flash)
  for (let i = 0; i < 6; i++) {
    const s = glow(i % 2 ? p.a : '#ffffff', 4.4, 0.5)
    s.position.set((i - 2.5) * 6, 12.4, -14)
    scene.add(s)
  }
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 48, 32),
    new THREE.ShaderMaterial({
      vertexShader: `varying vec3 l,n; void main(){ l=normalize(position); n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 l,n; void main(){ float s=min(min(abs(l.x),abs(l.y)),abs(abs(l.z)-.62+.35*l.x*l.x)); float k=smoothstep(.02,.045,s);
        float d=max(dot(n,normalize(vec3(.4,.9,.5))),0.); vec3 c=mix(vec3(.03,.02,.02),vec3(.93,.34,.07),k); gl_FragColor=vec4(c*(.22+1.15*d),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment> }`,
    }),
  )
  scene.add(ball)
  const key = new THREE.DirectionalLight('#ffffff', 2)
  key.position.set(3, 10, 8)
  scene.add(key)
  const cam = camera(42, 2, 2, 9)
  const from = new THREE.Vector3(-1.9, 1.9, 7.2)
  const to = new THREE.Vector3(0, 3.15, 1.36)
  return {
    scene,
    camera: cam,
    bloom: 0.2,
    update(t) {
      const k = (t % 3.4) / 1.35
      if (k < 1) {
        ball.position.lerpVectors(from, to, k)
        ball.position.y += Math.sin(k * Math.PI) * 1.9
      } else {
        const d = k - 1
        ball.position.set(0, Math.max(0.235, 3.15 - d * 0.9 - d * d * 7), 1.36 + d * 0.1)
        if (d > 0.62) ball.position.y = 0.235 + Math.abs(Math.sin((d - 0.62) * 5)) * Math.max(0, 1.1 - d * 0.75)
      }
      ball.rotation.x = -t * 5
      ;(flash.material as THREE.PointsMaterial).opacity = Math.pow(Math.abs(Math.sin(t * 7.3)), 14)
      cam.position.set(2.7 + Math.sin(t * 0.13) * 1.1, 1.7 + Math.sin(t * 0.17) * 0.4, 7.4)
      cam.lookAt(-0.35, 2.75, 1.2)
    },
  }
}

/* ---------- Entertainment ---------- */

function film({ palette: p, seed }: SceneOptions): SceneSpec {
  const r = rng(seed)
  const scene = new THREE.Scene()
  scene.background = col(p.bg)
  scene.fog = new THREE.Fog(p.bg, 9, 26)
  const u = { t: { value: 0 }, a: { value: col(p.a) }, b: { value: col(p.b) }, c: { value: col(p.c) } }
  // Ribbon of film twisting through space.
  const steps = 420
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= steps; i++) {
    const k = i / steps
    const a = k * Math.PI * 5
    const rad = 3 + Math.sin(k * Math.PI * 2) * 0.7
    const c = new THREE.Vector3(Math.cos(a) * rad, (k - 0.5) * 11, Math.sin(a) * rad)
    const w = new THREE.Vector3(Math.cos(a) * 0.28, 1, Math.sin(a) * 0.28).normalize().multiplyScalar(0.82)
    pos.push(c.x + w.x, c.y + w.y, c.z + w.z, c.x - w.x, c.y - w.y, c.z - w.z)
    uv.push(k * 40, 1, k * 40, 0)
    if (i < steps) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const strip = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      transparent: true,
      vertexShader: `varying vec2 q; varying float z; void main(){ q=uv; vec4 m=modelViewMatrix*vec4(position,1.); z=-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 q; varying float z; uniform float t; uniform vec3 a,b,c; ${NOISE}
        void main(){ float x=q.x-t*.5; float f=fract(x), i=floor(x); float v=q.y;
        float hole=step(.22,fract(x*4.))*step(fract(x*4.),.7)*(step(.035,v)*step(v,.105)+step(.895,v)*step(v,.965)); if(hole>.5) discard;
        float in1=step(.05,f)*step(f,.95)*step(.15,v)*step(v,.85); vec2 s=vec2(f,(v-.15)/.7); float h=hash(vec2(i,4.));
        vec3 sk=mix(mix(a,b,h),c,s.y*.8); float hill=step(s.y,.32+.16*sin(s.x*5.+h*9.)); sk=mix(sk,a*.22,hill); sk+=c*.8*smoothstep(.13,.1,length((s-vec2(.25+h*.5,.68))*vec2(1.45,1.)));
        vec3 o=mix(vec3(.018),sk*.62,in1); gl_FragColor=vec4(o*smoothstep(26.,7.,z),1.); }`,
    }),
  )
  scene.add(strip)
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(4.6, 17, 64, 1, true),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 q; uniform float t; uniform vec3 c; ${NOISE} void main(){ float n=.55+.45*noise(vec2(q.x*34.,t*.6)); gl_FragColor=vec4(c*n*pow(q.y,2.2)*.2,1.); }`,
    }),
  )
  beam.rotation.z = 1.25
  beam.position.set(1.6, 1.3, -6)
  const lamp = glow('#ffffff', 4, 0.8)
  lamp.position.set(-6.4, 3.95, -6)
  scene.add(beam, lamp, glow(p.c, 11, 0.2).translateX(-6.4).translateY(3.95).translateZ(-6.2))
  const dust = new Float32Array(1200).map(() => (r() - 0.5) * 17)
  const d = dots(dust, p.c, 0.07, 0.7)
  scene.add(d)
  const cam = camera(42, 0, 0, 11)
  return {
    scene,
    camera: cam,
    bloom: 0.18,
    update(t) {
      u.t.value = t
      strip.rotation.y = t * 0.1
      d.rotation.y = t * 0.02
      cam.position.set(Math.sin(t * 0.1) * 2, 0.6 + Math.sin(t * 0.14) * 1.1, 9.4)
      cam.lookAt(0, 0, 0)
      cam.rotateZ(0.2)
    },
  }
}

export const SCENES = {
  neural, chip, streams, sorting, planet, blackhole, dna, city, voxel, mountains, ocean, vinyl, equalizer, basket, film,
}
export type SceneName = keyof typeof SCENES
