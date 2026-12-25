import * as THREE from 'three';

/**
 * Physically occluded cinema optical solar lens flare overlay.
 * Projects the Sun to screen space, tests exact analytical ray-sphere occlusion
 * against the focused body, and renders subtle warm anamorphic glare + ghost rings
 * along the optical axis when the Sun is unobstructed in frame.
 */
export class SolarLensFlare {
  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'lens-flare-layer';
    this.container.innerHTML = `
      <div class="flare-anamorphic" id="flare-streak"></div>
      <div class="flare-ghost g1" id="flare-g1"></div>
      <div class="flare-ghost g2" id="flare-g2"></div>
      <div class="flare-ghost g3" id="flare-g3"></div>
    `;
    document.body.appendChild(this.container);

    this.elStreak = this.container.querySelector('#flare-streak');
    this.elG1 = this.container.querySelector('#flare-g1');
    this.elG2 = this.container.querySelector('#flare-g2');
    this.elG3 = this.container.querySelector('#flare-g3');

    this._ndc = new THREE.Vector3();
    this._toSun = new THREE.Vector3();
    this._toBody = new THREE.Vector3();
    this._smoothedIntensity = 0;
  }

  /**
   * Compute smooth [0..1] visibility of the Sun from camera past the focused occluder sphere.
   */
  _computeVisibility(cameraPos, sunWorldPos, bodyRadius, focusId) {
    if (focusId === 'sun') return 0.72;
    this._toSun.copy(sunWorldPos).sub(cameraPos);
    const sunDist = this._toSun.length();
    if (sunDist < 1e-4) return 0;
    const sunDir = this._toSun.multiplyScalar(1 / sunDist);

    // Focused body sits at world (0,0,0) in floating-origin coordinates
    this._toBody.set(-cameraPos.x, -cameraPos.y, -cameraPos.z);
    const proj = this._toBody.dot(sunDir);
    if (proj <= 0 || proj >= sunDist) return 1.0;

    const perp = this._toBody.addScaledVector(sunDir, -proj).length();
    const edge = Math.max(0.01, bodyRadius);
    // Smooth diamond-ring transition right across planet's limb
    return THREE.MathUtils.smoothstep(perp, edge * 0.96, edge * 1.16);
  }

  update(camera, sunWorldPos, focusRadius, focusId, dtSec) {
    this._ndc.copy(sunWorldPos).project(camera);

    const inFront = this._ndc.z >= -1 && this._ndc.z <= 1;
    const radialNdc = Math.hypot(this._ndc.x, this._ndc.y);
    const screenFade = inFront
      ? 1.0 - THREE.MathUtils.smoothstep(radialNdc, 0.78, 1.38)
      : 0.0;

    let target = 0;
    if (screenFade > 0.005) {
      const vis = this._computeVisibility(camera.position, sunWorldPos, focusRadius, focusId);
      target = screenFade * vis;
    }

    // Smooth optical iris adaptation
    const k = 1 - Math.exp(-Math.max(0.001, dtSec) * 10);
    this._smoothedIntensity += (target - this._smoothedIntensity) * k;

    if (this._smoothedIntensity < 0.01) {
      this.container.style.opacity = '0';
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const sx = (this._ndc.x * 0.5 + 0.5) * w;
    const sy = (-this._ndc.y * 0.5 + 0.5) * h;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const dx = cx - sx;
    const dy = cy - sy;

    this.container.style.opacity = String(Math.min(1, this._smoothedIntensity));

    this.elStreak.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
    this.elG1.style.transform = `translate(${(sx + dx * 0.55).toFixed(1)}px, ${(sy + dy * 0.55).toFixed(1)}px) translate(-50%, -50%)`;
    this.elG2.style.transform = `translate(${(sx + dx * 1.32).toFixed(1)}px, ${(sy + dy * 1.32).toFixed(1)}px) translate(-50%, -50%)`;
    this.elG3.style.transform = `translate(${(sx + dx * 1.85).toFixed(1)}px, ${(sy + dy * 1.85).toFixed(1)}px) translate(-50%, -50%)`;
  }
}
