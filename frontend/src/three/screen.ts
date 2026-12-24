import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import type { MockVideo } from '@/data/mockVideos'
import { disposeScene, type SceneSpec } from './helpers'
import { SCENES } from './scenes'

export function makeRenderer(canvas: HTMLCanvasElement, { alpha = false, antialias = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias, alpha, powerPreference: 'high-performance' })
  r.toneMapping = THREE.ACESFilmicToneMapping
  return r
}

/** Draws one mock video: scene + soft bloom, straight to the canvas or into a texture. */
export class Screen {
  private spec: SceneSpec
  private composer: EffectComposer
  private bloom: UnrealBloomPass

  constructor(private renderer: THREE.WebGLRenderer, video: Pick<MockVideo, 'scene' | 'palette' | 'seed'>, width: number, height: number, toCanvas = true) {
    this.spec = SCENES[video.scene]({ palette: video.palette, seed: video.seed, renderer })
    const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(renderer, target)
    this.composer.setPixelRatio(1)
    this.composer.renderToScreen = toCanvas
    this.bloom = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), this.spec.bloom ?? 0.3, 0.65, 0.55)
    this.composer.addPass(new RenderPass(this.spec.scene, this.spec.camera))
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.resize(width, height)
  }

  resize(width: number, height: number) {
    this.composer.setSize(width, height)
    this.spec.camera.aspect = width / height
    this.spec.camera.updateProjectionMatrix()
  }

  draw(t: number) {
    this.renderer.toneMappingExposure = this.spec.exposure ?? 1
    // Scenes repeat every three minutes, like a cut back to the opening shot.
    this.spec.update(t % 180)
    this.composer.render()
  }

  /** The finished picture (already in display colours) when drawing to a texture. */
  get texture() {
    return this.composer.readBuffer.texture
  }

  dispose() {
    disposeScene(this.spec.scene)
    this.bloom.dispose()
    this.composer.dispose()
  }
}
