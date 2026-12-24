import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { curvedScreen } from './display'

/**
 * Cinema mode: a dark theatre lit only by the film. Seats, walls and floor
 * read the current picture, so the room changes colour with the video.
 */
export class CinemaRoom {
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80)
  private live = { value: null as THREE.Texture | null }
  private screens = [curvedScreen(10.4, 5.85, 17), curvedScreen(10.4, 5.85, 17, true)]
  private look = new THREE.Vector2()
  mouse = new THREE.Vector2()

  constructor() {
    const [face, floor] = this.screens
    face.position.set(0, 3.35, -9)
    floor.position.set(0, 3.35 - 5.85 - 0.12, -9)
    for (const s of this.screens) {
      s.material.uniforms.mixLive.value = 1
      s.material.uniforms.corner.value = 0.04
      this.scene.add(s)
    }
    floor.material.uniforms.opacity.value = 0.8

    // Average colour of the picture, read once per corner of each shape.
    const AVG = `uniform sampler2D live; vec3 avg(float side){ vec3 c=vec3(0.); for(int i=0;i<4;i++) for(int j=0;j<3;j++) c+=texture2D(live,vec2(clamp(.125+float(i)*.25+side*.2,0.,1.),.17+float(j)*.33)).rgb; return pow(c/12.,vec3(.8))*1.15+.012; }`
    const seat = new THREE.ShaderMaterial({
      uniforms: { live: this.live },
      vertexShader: `${AVG} varying vec3 n,w,g; void main(){ vec4 q=instanceMatrix*vec4(position,1.); w=q.xyz; n=normalize(mat3(instanceMatrix)*normal); g=avg(clamp(w.x/7.,-1.,1.)); gl_Position=projectionMatrix*viewMatrix*q; }`,
      fragmentShader: `varying vec3 n,w,g; void main(){ vec3 L=vec3(w.x*.35,3.6,-9.)-w; float d=length(L); L/=d; vec3 V=normalize(cameraPosition-w);
        float k=max(dot(normalize(n),L),0.); float rim=pow(1.-max(dot(normalize(n),V),0.),2.2)*smoothstep(-.2,.6,n.y+.35);
        vec3 c=vec3(.011,.013,.028)+g*(k*.8+rim*2.1)*(60./(d*d+30.)); gl_FragColor=vec4(c,1.); }`,
    })
    const M = new THREE.Matrix4()
    const rows = 5
    const per = 14
    const back = new THREE.InstancedMesh(new RoundedBoxGeometry(0.78, 0.98, 0.2, 5, 0.09), seat, rows * per)
    const arm = new THREE.InstancedMesh(new RoundedBoxGeometry(0.1, 0.16, 0.62, 3, 0.04), seat, rows * (per + 1))
    let a = 0
    for (let r = 0; r < rows; r++) {
      const z = -4.6 + r * 1.75
      const y = -0.75 + r * 0.24
      for (let i = 0; i < per; i++) {
        const x = (i - (per - 1) / 2) * 0.94 + (r % 2) * 0.12
        M.makeRotationX(0.16).setPosition(x, y, z)
        back.setMatrixAt(r * per + i, M)
      }
      for (let i = 0; i <= per; i++) arm.setMatrixAt(a++, M.makeTranslation((i - per / 2) * 0.94 + (r % 2) * 0.12, y - 0.06, z - 0.28))
    }
    back.frustumCulled = arm.frustumCulled = false
    this.scene.add(back, arm)

    const wall = (x: number, turn: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 11),
        new THREE.ShaderMaterial({
          uniforms: { live: this.live, side: { value: Math.sign(x) } },
          vertexShader: `${AVG} uniform float side; varying vec3 w,g; varying vec2 u; void main(){ u=uv; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; g=avg(side); gl_Position=projectionMatrix*viewMatrix*q; }`,
          fragmentShader: `uniform float side; varying vec3 w,g; varying vec2 u; void main(){ float d=distance(w,vec3(side*4.6,3.3,-9.)); float s=fract(w.z*1.15); float slat=smoothstep(0.,.1,s)*smoothstep(1.,.62,s);
            vec3 c=vec3(.008,.01,.022)+g*(.25+.75*slat)*(24./(d*d+14.))*1.1; float lamp=smoothstep(.35,0.,abs(w.y-2.6))*smoothstep(.12,0.,abs(fract(w.z*.23)-.5)); c+=vec3(1.,.62,.3)*lamp*.2;
            gl_FragColor=vec4(c,1.); }`,
        }),
      )
      m.position.set(x, 3.4, 1)
      m.rotation.y = turn
      this.scene.add(m)
    }
    wall(-8.2, Math.PI / 2)
    wall(8.2, -Math.PI / 2)
    this.scene.background = new THREE.Color('#04050c')
  }

  setSize(aspect: number) {
    this.camera.aspect = aspect
    this.camera.fov = aspect < 1.2 ? 58 : 38
    this.camera.updateProjectionMatrix()
  }

  update(texture: THREE.Texture, dt: number) {
    this.live.value = texture
    this.screens.forEach((s) => (s.material.uniforms.live.value = texture))
    this.look.lerp(this.mouse, 1 - Math.exp(-dt * 3))
    this.camera.position.set(this.look.x * 0.8, 2.15 - this.look.y * 0.3, 6.1)
    this.camera.lookAt(this.look.x * 0.25, 1.85, -9)
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      ;(m.material as THREE.Material | undefined)?.dispose?.()
    })
  }
}
