import * as THREE from 'three';
import { DEG_TO_RAD, OBLIQUITY_J2000_DEG } from '../astrodynamics/constants.js';
import starVert from '../shaders/starfield.vert.glsl?raw';
import starFrag from '../shaders/starfield.frag.glsl?raw';

/**
 * Approximate Planck blackbody RGB color from stellar effective temperature (K).
 */
function kelvinToRgb(kelvin) {
  const t = Math.max(1800, Math.min(35000, kelvin)) / 100;
  let r, g, b;

  if (t <= 66) {
    r = 1.0;
    g = Math.max(0, Math.min(1, (99.4708025861 * Math.log(t) - 161.1195681661) / 255));
    if (t <= 19) {
      b = 0.0;
    } else {
      b = Math.max(0, Math.min(1, (138.5177312231 * Math.log(t - 10) - 305.0447927307) / 255));
    }
  } else {
    r = Math.max(0, Math.min(1, (329.698727446 * Math.pow(t - 60, -0.1332047592)) / 255));
    g = Math.max(0, Math.min(1, (288.1221695283 * Math.pow(t - 60, -0.0755148492)) / 255));
    b = 1.0;
  }

  // Soft saturation polish so stars read crisp white-tinted rather than neon
  const mixWhite = 0.25;
  return [
    r * (1 - mixWhite) + mixWhite,
    g * (1 - mixWhite) + mixWhite,
    b * (1 - mixWhite) + mixWhite
  ];
}

/**
 * Deep Space Skybox (ESO Milky Way tilted 60.2° to J2000 ecliptic) +
 * 8,777 real naked-eye stars from the Yale Bright Star Catalog (BSC5).
 */
export class StarSky {
  constructor(scene, textureLoader) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'StarSky';
    this.scene.add(this.group);

    this.starMaterial = null;
    this.milkyWayMesh = null;

    this._buildMilkyWay(textureLoader);
    this._loadRealStarCatalog();
  }

  _buildMilkyWay(textureLoader) {
    const tex = textureLoader.load('./textures/2k_stars_milky_way.jpg');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    // Subtle dark-sky astrophotography brightness so Milky Way arches naturally behind crisp planets
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      color: new THREE.Color(0x5d6c88)
    });

    const geom = new THREE.SphereGeometry(450_000, 48, 32);
    this.milkyWayMesh = new THREE.Mesh(geom, mat);
    this.milkyWayMesh.renderOrder = -100;
    this.milkyWayMesh.frustumCulled = false;

    // Real 60.2° tilt between the Galactic Plane and the Solar System Ecliptic Plane
    this.milkyWayMesh.rotation.order = 'YXZ';
    this.milkyWayMesh.rotation.x = 60.2 * DEG_TO_RAD;
    this.milkyWayMesh.rotation.y = 266.4 * DEG_TO_RAD;

    this.group.add(this.milkyWayMesh);
  }

  async _loadRealStarCatalog() {
    try {
      const res = await fetch('./data/stars.json');
      if (!res.ok) return;
      const stars = await res.json();
      if (!Array.isArray(stars) || stars.length === 0) return;

      const count = stars.length;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const brights = new Float32Array(count);

      const eps = OBLIQUITY_J2000_DEG * DEG_TO_RAD;
      const cosEps = Math.cos(eps);
      const sinEps = Math.sin(eps);
      const skyR = 400_000;

      for (let i = 0; i < count; i++) {
        const [raDeg, decDeg, mag, kelvin] = stars[i];
        const ra = raDeg * DEG_TO_RAD;
        const dec = decDeg * DEG_TO_RAD;

        // Equatorial unit vector
        const cosDec = Math.cos(dec);
        const xEq = cosDec * Math.cos(ra);
        const yEq = cosDec * Math.sin(ra);
        const zEq = Math.sin(dec);

        // Rotate Equatorial J2000 -> Ecliptic J2000
        const xEcl = xEq;
        const yEcl = yEq * cosEps + zEq * sinEps;
        const zEcl = -yEq * sinEps + zEq * cosEps;

        // Three.js scene frame (X = xEcl, Y = zEcl, Z = -yEcl)
        positions[i * 3 + 0] = xEcl * skyR;
        positions[i * 3 + 1] = zEcl * skyR;
        positions[i * 3 + 2] = -yEcl * skyR;

        const [r, g, b] = kelvinToRgb(kelvin);
        colors[i * 3 + 0] = r;
        colors[i * 3 + 1] = g;
        colors[i * 3 + 2] = b;

        // Visual magnitude -> apparent size & HDR flux
        const norm = Math.max(0, (6.6 - mag) / 8.06);
        sizes[i] = 1.45 + Math.pow(norm, 2.0) * 7.6;
        brights[i] = 0.34 + Math.pow(norm, 2.2) * 2.55;
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geom.setAttribute('aBright', new THREE.BufferAttribute(brights, 1));

      this.starMaterial = new THREE.ShaderMaterial({
        vertexShader: starVert,
        fragmentShader: starFrag,
        uniforms: {
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
          uExposureScale: { value: 1.0 }
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });

      const points = new THREE.Points(geom, this.starMaterial);
      points.renderOrder = -95;
      points.frustumCulled = false;
      this.group.add(points);
    } catch (err) {
      console.warn('Star catalog fallback:', err);
    }
  }

  /**
   * Anchor skybox to camera & apply authentic solar-glare exposure adaptation.
   */
  update(camera, sunWorldPos) {
    if (this.milkyWayMesh) {
      this.milkyWayMesh.position.copy(camera.position);
    }
    if (this.starMaterial) {
      this.starMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);

      // Dim background stars gently when camera looks directly toward the Sun
      const lookDir = new THREE.Vector3();
      camera.getWorldDirection(lookDir);
      const toSun = sunWorldPos.clone().sub(camera.position).normalize();
      const glare = Math.max(0, lookDir.dot(toSun));
      const exposure = 1.0 - Math.pow(glare, 5.0) * 0.55;
      this.starMaterial.uniforms.uExposureScale.value = exposure;
    }
  }
}
