import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function easeInOutQuint(t) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

/**
 * Floating-origin cinematic camera controller.
 * Keeps the focused celestial body or spacecraft at world (0,0,0) with Float64 origin tracking,
 * automatically computing dramatic 3/4 sunlit terminator hero framing on every focus change.
 */
export class CameraRig {
  constructor(camera, domElement) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.068;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.95;

    this.focusId = 'earth';
    this.cameraPreset = 'terminator'; // 'terminator' | 'daylight' | 'overview' | 'chase'

    // Float64 floating origin currently used to shift the world
    this.origin = { x: 0, y: 0, z: 0 };
    this._initialized = false;

    // Smooth transition state
    this._transition = null;

    // Cancel camera glide immediately if user manually grabs the orbit controls
    this.controls.addEventListener('start', () => {
      if (this._transition) {
        this._transition = null;
      }
    });
  }

  /**
   * Compute an iconic 3/4 sunlit terminator camera offset around a body given its
   * heliocentric position and render radius.
   */
  _computeHeroOffset(focusId, helioPos, preset = 'terminator') {
    const r = Math.max(helioPos.radius || 1.5, 0.01);

    if (focusId === 'sun' && preset === 'overview') {
      return new THREE.Vector3(145, 96, 192);
    }
    if (focusId === 'sun' && preset === 'grandtour') {
      // Wide outer Solar System framing showing Earth -> Jupiter -> Saturn -> Uranus -> Neptune!
      return new THREE.Vector3(300, 345, 425);
    }
    if (focusId === 'sun') {
      return new THREE.Vector3(r * 3.8, r * 1.45, r * 4.1);
    }

    // Direction from body toward Sun (-helioPos normalized)
    const toSun = new THREE.Vector3(-helioPos.x, -helioPos.y, -helioPos.z);
    if (toSun.lengthSq() < 1e-8) {
      toSun.set(1, 0, 0);
    } else {
      toSun.normalize();
    }

    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, toSun).normalize();

    // Distance multiplier tailored to planet rings, comet tails, spacecraft, or overview
    let distMult = 3.35;
    if (focusId === 'saturn') distMult = 4.65;
    else if (focusId === 'uranus') distMult = 4.1;
    else if (focusId === 'halley') distMult = 11.5;
    else if (focusId === 'iss' || focusId === 'hubble' || focusId === 'jwst' || focusId === 'parker' || focusId === 'voyager1' || focusId === 'transfer-probe') {
      distMult = 2.9;
    }

    const dist = r * distMult;

    if (preset === 'daylight') {
      // Bright sun-lit hero angle (~22° off sun line)
      return toSun
        .clone()
        .multiplyScalar(0.92)
        .addScaledVector(right, 0.34)
        .addScaledVector(up, 0.22)
        .normalize()
        .multiplyScalar(dist);
    }

    if (preset === 'aurora') {
      // ISS-style night polar pass framing Earth's emerald Aurora Borealis + night city lights + twilight rim
      return toSun
        .clone()
        .multiplyScalar(-0.48)
        .addScaledVector(right, 0.48)
        .addScaledVector(up, 0.74)
        .normalize()
        .multiplyScalar(dist * 0.96);
    }

    if (preset === 'backlit') {
      // Cassini backlit eclipse angle looking through forward-scattered rings toward the Sun
      return toSun
        .clone()
        .multiplyScalar(-0.84)
        .addScaledVector(right, 0.34)
        .addScaledVector(up, 0.42)
        .normalize()
        .multiplyScalar(dist * 1.05);
    }

    if (preset === 'overview') {
      return new THREE.Vector3(0, dist * 2.4, dist * 1.4);
    }

    if (preset === 'chase' && helioPos.aheadX !== undefined) {
      const vel = new THREE.Vector3(
        helioPos.aheadX - helioPos.x,
        helioPos.aheadY - helioPos.y,
        helioPos.aheadZ - helioPos.z
      );
      if (vel.lengthSq() > 1e-10) {
        vel.normalize();
        return vel
          .clone()
          .multiplyScalar(-dist * 1.15)
          .addScaledVector(up, dist * 0.42)
          .addScaledVector(right, dist * 0.35);
      }
    }

    // JWST hero angle: frame the cold anti-Sun side so the 18-segment golden
    // primary mirror & secondary tripod gleam right above the 5-layer Kapton sunshield!
    if (focusId === 'jwst') {
      return toSun
        .clone()
        .multiplyScalar(-0.32)
        .addScaledVector(right, 0.84)
        .addScaledVector(up, 0.44)
        .normalize()
        .multiplyScalar(dist * 1.18);
    }

    // Default 'terminator': dramatic 3/4 sunlit + twilight sunset arc + night city lights / ring shadow!
    // Saturn looks extra iconic slightly higher above the ring plane
    const elev = focusId === 'saturn' ? 0.38 : 0.24;
    const sunMix = focusId === 'earth' ? 0.46 : 0.58;
    const sideMix = focusId === 'earth' ? 0.84 : 0.76;

    return toSun
      .clone()
      .multiplyScalar(sunMix)
      .addScaledVector(right, sideMix)
      .addScaledVector(up, elev)
      .normalize()
      .multiplyScalar(dist);
  }

  _updateZoomLimits(focusId, radius) {
    const r = Math.max(radius || 1.0, 0.005);
    this.controls.minDistance = focusId === 'sun' ? r * 1.55 : r * 1.38;
    this.controls.maxDistance = Math.max(r * 180, 950_000);
  }

  /**
   * Snap camera immediately on startup (or deep-link `?view=...`).
   */
  snapTo(focusId, helioPos, preset = 'terminator') {
    this.focusId = focusId;
    this.cameraPreset = preset;
    this.origin.x = helioPos.x;
    this.origin.y = helioPos.y;
    this.origin.z = helioPos.z;
    this._transition = null;
    this._initialized = true;

    const offset = this._computeHeroOffset(focusId, helioPos, preset);
    this.camera.position.copy(offset);
    this.controls.target.set(0, 0, 0);
    this._updateZoomLimits(focusId, helioPos.radius);
    this.controls.update();
  }

  /**
   * Smoothly fly to a new focus body or camera preset.
   */
  focusOn(focusId, targetHelioPos, preset = 'terminator', durationSec = 1.45) {
    if (!this._initialized) {
      this.snapTo(focusId, targetHelioPos, preset);
      return;
    }

    this.focusId = focusId;
    this.cameraPreset = preset;
    this._updateZoomLimits(focusId, targetHelioPos.radius);

    const endOffset = this._computeHeroOffset(focusId, targetHelioPos, preset);
    this._transition = {
      elapsed: 0,
      duration: Math.max(0.25, durationSec),
      startOrigin: { ...this.origin },
      startCamRel: this.camera.position.clone(),
      endOffset
    };
  }

  /**
   * Update floating origin & damped OrbitControls every frame.
   */
  update(targetHelioPos, dtSec) {
    if (!this._initialized) {
      this.snapTo(this.focusId, targetHelioPos, this.cameraPreset);
      return this.origin;
    }

    if (this._transition) {
      this._transition.elapsed += dtSec;
      const rawT = Math.min(1, this._transition.elapsed / this._transition.duration);
      const t = easeInOutQuint(rawT);

      // Recompute live hero offset in case planet moved during glide
      const liveEndOffset = this._computeHeroOffset(
        this.focusId,
        targetHelioPos,
        this.cameraPreset
      );

      this.origin.x =
        this._transition.startOrigin.x + (targetHelioPos.x - this._transition.startOrigin.x) * t;
      this.origin.y =
        this._transition.startOrigin.y + (targetHelioPos.y - this._transition.startOrigin.y) * t;
      this.origin.z =
        this._transition.startOrigin.z + (targetHelioPos.z - this._transition.startOrigin.z) * t;

      this.camera.position.lerpVectors(this._transition.startCamRel, liveEndOffset, t);
      this.controls.target.set(0, 0, 0);

      if (rawT >= 1) {
        this._transition = null;
      }
    } else {
      // Exact lock to focused body in Float64 -> zero jitter even in 1:1 true scale!
      this.origin.x = targetHelioPos.x;
      this.origin.y = targetHelioPos.y;
      this.origin.z = targetHelioPos.z;
      this.controls.target.set(0, 0, 0);

      // Gentle chase cam follow for active transfer probe
      if (this.cameraPreset === 'chase' && targetHelioPos.aheadX !== undefined) {
        const desired = this._computeHeroOffset(this.focusId, targetHelioPos, 'chase');
        this.camera.position.lerp(desired, 1 - Math.exp(-dtSec * 3.0));
      }
    }

    this._updateZoomLimits(this.focusId, targetHelioPos.radius);
    this.controls.update();
    return this.origin;
  }
}
