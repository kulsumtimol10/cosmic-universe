import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Three.js HDR Renderer & Selective Bloom Pipeline.
 * Uses logarithmic depth buffer for seamless precision across spacecraft
 * close-ups and planetary orbital scales, paired with ACES Filmic tone mapping.
 */
export class CosmosRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      logarithmicDepthBuffer: true
    });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x010205);

    this.camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.002,
      5_000_000
    );

    // Half-float HDR render target with 4x MSAA so bright HDR peaks bloom cleanly
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(window.innerWidth * this.pixelRatio)),
      Math.max(1, Math.floor(window.innerHeight * this.pixelRatio)),
      {
        type: THREE.HalfFloatType,
        samples: 4
      }
    );

    this.composer = new EffectComposer(this.renderer, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    // High bloom threshold (1.06) so ONLY Sun photosphere, corona, ocean glints,
    // brightest stars, and ion thrusters bloom — keeping planet details razor sharp
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.52,
      0.55,
      1.06
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  getMaxAnisotropy() {
    return Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(w, h);
  }

  render() {
    this.composer.render();
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.composer.dispose();
    this.renderer.dispose();
  }
}
