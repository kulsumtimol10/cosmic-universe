import * as THREE from 'three';
import {
  DEG_TO_RAD,
  J2000_JD,
  MOONS,
  PLANETS,
  SCALE_CONFIG,
  SUN_DATA
} from '../astrodynamics/constants.js';
import {
  auVectorToScene,
  getMoonRelativeScenePos,
  getPlanetRenderRadius,
  getPlanetState,
  getSunRenderRadius,
  samplePlanetOrbitPoints
} from '../astrodynamics/ephemeris.js';

import sunVert from '../shaders/sun.vert.glsl?raw';
import sunFrag from '../shaders/sun.frag.glsl?raw';
import coronaVert from '../shaders/corona.vert.glsl?raw';
import coronaFrag from '../shaders/corona.frag.glsl?raw';
import earthVert from '../shaders/earth.vert.glsl?raw';
import earthFrag from '../shaders/earth.frag.glsl?raw';
import cloudsVert from '../shaders/clouds.vert.glsl?raw';
import cloudsFrag from '../shaders/clouds.frag.glsl?raw';
import atmoVert from '../shaders/atmosphere.vert.glsl?raw';
import atmoFrag from '../shaders/atmosphere.frag.glsl?raw';
import planetVert from '../shaders/planet.vert.glsl?raw';
import planetFrag from '../shaders/planet.frag.glsl?raw';
import ringsVert from '../shaders/rings.vert.glsl?raw';
import ringsFrag from '../shaders/rings.frag.glsl?raw';

function createDeterministicRng(seed = 421337) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Photorealistic Three.js + Custom GLSL Solar System.
 * Supports floating-origin Float64 positioning, Explorer vs True 1:1 scale,
 * real NASA 2K imagery, Rayleigh/Mie atmospheres, bidirectional Saturn ring shadows,
 * real moon eclipse shadow transits, and an instanced 3,500-body Asteroid Belt.
 */
export class SolarSystem {
  constructor(scene, textureLoader, maxAnisotropy = 8) {
    this.scene = scene;
    this.textureLoader = textureLoader;
    this.maxAnisotropy = maxAnisotropy;
    this.scaleMode = 'explorer';
    this.showOrbits = true;
    this.selectedId = 'earth';

    this.root = new THREE.Group();
    this.root.name = 'SolarSystem';
    this.scene.add(this.root);

    this.orbitGroup = new THREE.Group();
    this.orbitGroup.name = 'KeplerianOrbits';
    this.root.add(this.orbitGroup);

    // Floating-origin Float64 heliocentric cache: id -> { x, y, z, radius, state }
    this.helioPositions = new Map();
    this.bodies = new Map(); // id -> render entry
    this.orbitLines = new Map(); // planetId -> THREE.Line
    this.moonOrbitLines = new Map(); // moonId -> THREE.Line
    this.pickableMeshes = [];

    this._dummyTexture = this._createWhite1x1Texture();

    this._buildLighting();
    this._buildSun();
    this._buildPlanets();
    this._buildMoons();
    this._buildAsteroidBelt();
    this._rebuildOrbitLines(J2000_JD);
  }

  _createWhite1x1Texture() {
    const data = new Uint8Array([255, 255, 255, 255]);
    const tex = new THREE.DataTexture(data, 1, 1);
    tex.needsUpdate = true;
    return tex;
  }

  _loadTex(url, srgb = true) {
    const tex = this.textureLoader.load(url);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  _buildLighting() {
    // Sun point light (zero decay so metallic PBR spacecraft shine across the entire system)
    this.sunLight = new THREE.PointLight(0xfff7ea, 3.6, 0, 0);
    this.root.add(this.sunLight);

    // Subtle cool/warm space-fill hemisphere light (affects PBR spacecraft only; custom planet shaders use uSunPos)
    this.hemiLight = new THREE.HemisphereLight(0x9ab8ff, 0x3b2c1e, 0.72);
    this.root.add(this.hemiLight);
  }

  _buildSun() {
    const sunGroup = new THREE.Group();
    sunGroup.name = 'Sun';
    this.root.add(sunGroup);

    const sunTex = this._loadTex('./textures/2k_sun.jpg', true);
    const sunGeom = new THREE.SphereGeometry(1, 96, 64);
    const sunMat = new THREE.ShaderMaterial({
      vertexShader: sunVert,
      fragmentShader: sunFrag,
      uniforms: {
        uMap: { value: sunTex },
        uTime: { value: 0 }
      }
    });
    const sunMesh = new THREE.Mesh(sunGeom, sunMat);
    sunMesh.userData.bodyId = 'sun';
    sunGroup.add(sunMesh);
    this.pickableMeshes.push(sunMesh);

    // Volumetric solar corona + subtle anamorphic flare billboard
    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: coronaVert,
      fragmentShader: coronaFrag,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1.0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const coronaMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), coronaMat);
    coronaMesh.renderOrder = 2;
    coronaMesh.frustumCulled = false;
    sunGroup.add(coronaMesh);

    this.bodies.set('sun', {
      id: 'sun',
      kind: 'star',
      data: SUN_DATA,
      group: sunGroup,
      mesh: sunMesh,
      material: sunMat,
      coronaMesh,
      coronaMat
    });
  }

  _createAtmosphereMesh(atmoCfg) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: atmoVert,
      fragmentShader: atmoFrag,
      uniforms: {
        uPlanetCenter: { value: new THREE.Vector3() },
        uSunPos: { value: new THREE.Vector3() },
        uPlanetRadius: { value: 1 },
        uAtmoRadius: { value: atmoCfg.scale },
        uPlanetShape: { value: new THREE.Vector3(1, 1, 1) },
        uInvTiltMat: { value: new THREE.Matrix3() },
        uRayleighColor: { value: new THREE.Vector3(...atmoCfg.rayleighColor) },
        uMieColor: { value: new THREE.Vector3(...atmoCfg.mieColor) },
        uSunsetTint: { value: new THREE.Vector3(...atmoCfg.sunsetTint) },
        uIntensity: { value: atmoCfg.intensity },
        uDensity: { value: atmoCfg.density }
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat);
    mesh.renderOrder = 4;
    return { mesh, material: mat, cfg: atmoCfg };
  }

  _buildPlanets() {
    const sphereGeom = new THREE.SphereGeometry(1, 96, 64);

    for (const p of PLANETS) {
      const group = new THREE.Group();
      group.name = `Planet_${p.id}`;
      this.root.add(group);

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = p.axialTiltDeg * DEG_TO_RAD;
      group.add(tiltGroup);

      let mesh, material, cloudsMesh = null, cloudsMat = null;
      let ringMesh = null, ringMat = null, ringTex = null;

      if (p.isEarth) {
        const dayTex = this._loadTex(p.texture, true);
        const nightTex = this._loadTex(p.nightTexture, true);
        const cloudTex = this._loadTex(p.cloudsTexture, false);
        const normalTex = this._loadTex(p.normalTexture, false);
        const specTex = this._loadTex(p.specularTexture, false);

        material = new THREE.ShaderMaterial({
          vertexShader: earthVert,
          fragmentShader: earthFrag,
          uniforms: {
            uDayMap: { value: dayTex },
            uNightMap: { value: nightTex },
            uNormalMap: { value: normalTex },
            uSpecularMap: { value: specTex },
            uCloudMap: { value: cloudTex },
            uSunPos: { value: new THREE.Vector3() },
            uMoonPos: { value: new THREE.Vector3(1e9, 0, 0) },
            uMoonRadius: { value: 0.45 },
            uSunRadius: { value: 11.5 },
            uCloudOffset: { value: 0 }
          }
        });
        mesh = new THREE.Mesh(sphereGeom, material);
        mesh.userData.bodyId = p.id;
        tiltGroup.add(mesh);

        // Elevated drifting 3D cloud deck
        cloudsMat = new THREE.ShaderMaterial({
          vertexShader: cloudsVert,
          fragmentShader: cloudsFrag,
          uniforms: {
            uCloudMap: { value: cloudTex },
            uSunPos: { value: new THREE.Vector3() },
            uMoonPos: { value: new THREE.Vector3(1e9, 0, 0) },
            uMoonRadius: { value: 0.45 },
            uSunRadius: { value: 11.5 },
            uCloudOffset: { value: 0 }
          },
          transparent: true,
          depthWrite: false
        });
        cloudsMesh = new THREE.Mesh(sphereGeom, cloudsMat);
        cloudsMesh.renderOrder = 2;
        tiltGroup.add(cloudsMesh);
      } else {
        const mapTex = this._loadTex(p.texture, true);
        if (p.rings) {
          ringTex = this._loadTex(p.rings.texture, true);
          ringTex.wrapS = THREE.ClampToEdgeWrapping;
          ringTex.wrapT = THREE.ClampToEdgeWrapping;
        }

        material = new THREE.ShaderMaterial({
          vertexShader: planetVert,
          fragmentShader: planetFrag,
          uniforms: {
            uMap: { value: mapTex },
            uRingMap: { value: ringTex || this._dummyTexture },
            uSunPos: { value: new THREE.Vector3() },
            uSunRadius: { value: 11.5 },
            uTint: { value: new THREE.Vector3(1, 1, 1) },
            uBrdfMode: { value: p.brdfMode ?? 0 },
            uBumpScale: { value: p.bumpScale ?? 0.006 },
            uLocalScale: { value: new THREE.Vector3(1, 1 - (p.oblateness || 0), 1) },
            uHasRingShadow: { value: p.rings ? 1 : 0 },
            uPlanetCenter: { value: new THREE.Vector3() },
            uRingNormal: { value: new THREE.Vector3(0, 1, 0) },
            uRingInner: { value: 1.24 },
            uRingOuter: { value: 2.32 },
            uRingOpacity: { value: p.rings ? p.rings.opacity : 0 },
            uCasterCount: { value: 0 },
            uCasters: {
              value: [
                new THREE.Vector4(),
                new THREE.Vector4(),
                new THREE.Vector4(),
                new THREE.Vector4()
              ]
            },
            uEclipseTint: { value: new THREE.Vector3(0.02, 0.02, 0.03) }
          }
        });
        mesh = new THREE.Mesh(sphereGeom, material);
        mesh.userData.bodyId = p.id;
        tiltGroup.add(mesh);

        // Planetary Ring Disc (Saturn & Uranus)
        if (p.rings) {
          const ringGeom = new THREE.RingGeometry(
            p.rings.innerRatio,
            p.rings.outerRatio,
            192,
            4
          );
          ringMat = new THREE.ShaderMaterial({
            vertexShader: ringsVert,
            fragmentShader: ringsFrag,
            uniforms: {
              uRingMap: { value: ringTex },
              uSunPos: { value: new THREE.Vector3() },
              uPlanetCenter: { value: new THREE.Vector3() },
              uPlanetRadius: { value: 1 },
              uInnerRadius: { value: p.rings.innerRatio },
              uOuterRadius: { value: p.rings.outerRatio },
              uOpacity: { value: p.rings.opacity },
              uTint: { value: new THREE.Vector3(...p.rings.tint) }
            },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide
          });
          ringMesh = new THREE.Mesh(ringGeom, ringMat);
          ringMesh.rotation.x = -Math.PI / 2;
          ringMesh.renderOrder = 3;
          tiltGroup.add(ringMesh);
        }
      }

      this.pickableMeshes.push(mesh);

      let atmosphere = null;
      if (p.atmosphere) {
        atmosphere = this._createAtmosphereMesh(p.atmosphere);
        tiltGroup.add(atmosphere.mesh);
      }

      this.bodies.set(p.id, {
        id: p.id,
        kind: 'planet',
        data: p,
        group,
        tiltGroup,
        mesh,
        material,
        cloudsMesh,
        cloudsMat,
        ringMesh,
        ringMat,
        atmosphere
      });
    }
  }

  _buildMoons() {
    const sphereGeom = new THREE.SphereGeometry(1, 48, 32);

    for (const m of MOONS) {
      const group = new THREE.Group();
      group.name = `Moon_${m.id}`;
      this.root.add(group);

      const mapTex = this._loadTex(m.texture, true);
      const shape = m.irregularScale || [1, 1, 1];
      const material = new THREE.ShaderMaterial({
        vertexShader: planetVert,
        fragmentShader: planetFrag,
        uniforms: {
          uMap: { value: mapTex },
          uRingMap: { value: this._dummyTexture },
          uSunPos: { value: new THREE.Vector3() },
          uSunRadius: { value: 11.5 },
          uTint: { value: new THREE.Vector3(...(m.tint || [1, 1, 1])) },
          uBrdfMode: { value: m.brdfMode ?? 1 },
          uBumpScale: { value: m.bumpScale ?? 0.018 },
          uLocalScale: { value: new THREE.Vector3(...shape) },
          uHasRingShadow: { value: 0 },
          uPlanetCenter: { value: new THREE.Vector3() },
          uRingNormal: { value: new THREE.Vector3(0, 1, 0) },
          uRingInner: { value: 1 },
          uRingOuter: { value: 2 },
          uRingOpacity: { value: 0 },
          uCasterCount: { value: m.id === 'moon' ? 1 : 0 },
          uCasters: {
            value: [
              new THREE.Vector4(),
              new THREE.Vector4(),
              new THREE.Vector4(),
              new THREE.Vector4()
            ]
          },
          // Earth casts a subtle copper-red Rayleigh-refracted umbra onto the Moon!
          uEclipseTint: {
            value:
              m.id === 'moon'
                ? new THREE.Vector3(0.45, 0.11, 0.04)
                : new THREE.Vector3(0.02, 0.02, 0.03)
          }
        }
      });

      const mesh = new THREE.Mesh(sphereGeom, material);
      mesh.userData.bodyId = m.id;
      group.add(mesh);
      this.pickableMeshes.push(mesh);

      let atmosphere = null;
      if (m.atmosphere) {
        atmosphere = this._createAtmosphereMesh(m.atmosphere);
        group.add(atmosphere.mesh);
      }

      // Subtle moon orbit ring centered on parent planet
      const segs = 96;
      const pts = [];
      const inc = m.inclinationDeg * DEG_TO_RAD;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const x = Math.cos(a);
        const zRaw = -Math.sin(a);
        pts.push(new THREE.Vector3(x, -zRaw * Math.sin(inc), zRaw * Math.cos(inc)));
      }
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x6c88b8,
        transparent: true,
        opacity: 0.2
      });
      const moonLine = new THREE.Line(lineGeom, lineMat);
      this.orbitGroup.add(moonLine);
      this.moonOrbitLines.set(m.id, moonLine);

      this.bodies.set(m.id, {
        id: m.id,
        kind: 'moon',
        data: m,
        group,
        mesh,
        material,
        atmosphere,
        shape
      });
    }
  }

  _buildAsteroidBelt() {
    const count = 3500;
    const rng = createDeterministicRng(20261221);

    // Jagged rocky icosahedron
    const baseGeom = new THREE.IcosahedronGeometry(1, 0);
    const posAttr = baseGeom.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i);
      const jitter = 0.72 + 0.45 * Math.abs(Math.sin(v.x * 12.7 + v.y * 7.3 + v.z * 19.1));
      v.multiplyScalar(jitter);
      posAttr.setXYZ(i, v.x, v.y, v.z);
    }
    baseGeom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0x5c564f,
      roughness: 0.94,
      metalness: 0.06
    });

    this.asteroidMesh = new THREE.InstancedMesh(baseGeom, mat, count);
    this.asteroidMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    this.asteroidMesh.frustumCulled = false;

    this.asteroidSpecs = [];
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // Main belt density peaks between 2.2 AU and 3.3 AU
      const rAU = 2.2 + Math.pow(rng(), 0.9) * 1.15;
      const angle = rng() * Math.PI * 2;
      const inc = (rng() - 0.5) * 12 * DEG_TO_RAD;
      const size = 0.014 + Math.pow(rng(), 3.2) * 0.082;
      const rot = [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI];

      this.asteroidSpecs.push({ rAU, angle, inc, size, rot });

      const shade = 0.48 + rng() * 0.45;
      color.setRGB(shade * 0.86, shade * 0.8, shade * 0.74);
      this.asteroidMesh.setColorAt(i, color);
    }
    this.asteroidMesh.instanceColor.needsUpdate = true;

    this.asteroidGroup = new THREE.Group();
    this.asteroidGroup.name = 'AsteroidBelt';
    this.asteroidGroup.add(this.asteroidMesh);
    this.root.add(this.asteroidGroup);

    this._layoutAsteroids();
  }

  _layoutAsteroids() {
    const dummy = new THREE.Object3D();
    const isTrue = this.scaleMode === 'true';
    const scaleBoost = isTrue ? 12.0 : 1.0;

    for (let i = 0; i < this.asteroidSpecs.length; i++) {
      const a = this.asteroidSpecs[i];
      const xAU = Math.cos(a.angle) * a.rAU;
      const zAU = -Math.sin(a.angle) * a.rAU;
      const yAU = Math.sin(a.inc) * a.rAU * Math.sin(a.angle * 1.3);
      const pos = auVectorToScene(xAU, yAU, zAU, this.scaleMode);

      dummy.position.set(pos.x, pos.y, pos.z);
      dummy.rotation.set(a.rot[0], a.rot[1], a.rot[2]);
      const s = a.size * scaleBoost;
      dummy.scale.set(s * 1.15, s * 0.82, s);
      dummy.updateMatrix();
      this.asteroidMesh.setMatrixAt(i, dummy.matrix);
    }
    this.asteroidMesh.instanceMatrix.needsUpdate = true;
  }

  _rebuildOrbitLines(jd) {
    for (const line of this.orbitLines.values()) {
      this.orbitGroup.remove(line);
      line.geometry.dispose();
      line.material.dispose();
    }
    this.orbitLines.clear();

    for (const p of PLANETS) {
      const pts = samplePlanetOrbitPoints(p.id, jd, this.scaleMode, 256);
      const vectors = pts.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z));
      const geom = new THREE.BufferGeometry().setFromPoints(vectors);
      const isSelected = p.id === this.selectedId;
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(p.orbitColor),
        transparent: true,
        opacity: isSelected ? 0.56 : 0.22
      });
      const line = new THREE.Line(geom, mat);
      line.frustumCulled = false;
      this.orbitGroup.add(line);
      this.orbitLines.set(p.id, line);
    }
  }

  setScaleMode(mode, jd) {
    if (this.scaleMode === mode) return;
    this.scaleMode = mode;
    this._rebuildOrbitLines(jd);
    this._layoutAsteroids();
  }

  setShowOrbits(visible) {
    this.showOrbits = visible;
    this.orbitGroup.visible = visible;
  }

  setSelectedId(id) {
    this.selectedId = id;
    for (const [pid, line] of this.orbitLines.entries()) {
      line.material.opacity = pid === id ? 0.62 : 0.2;
    }
  }

  /**
   * Fade out a planet's wireframe orbit line when the camera zooms close to it
   * so close-up cinematic shots never have a line slicing through the planet's equator.
   */
  updateOrbitFade(cameraPos, focusId, cinemaMode = false) {
    if (!this.showOrbits || cinemaMode) {
      this.orbitGroup.visible = false;
      return;
    }
    this.orbitGroup.visible = true;
    const camDist = cameraPos.length();
    const focused = this.helioPositions.get(focusId);
    const closeFade = focused
      ? THREE.MathUtils.smoothstep(camDist, focused.radius * 4.5, focused.radius * 12.0)
      : 1.0;

    for (const [pid, line] of this.orbitLines.entries()) {
      if (pid === focusId) {
        line.material.opacity = 0.55 * closeFade;
      } else {
        line.material.opacity = 0.2 * (0.35 + 0.65 * closeFade);
      }
    }
  }

  /**
   * Step 1 per frame: Compute exact Float64 heliocentric coordinates for Sun,
   * all 8 planets, and all 11 major moons from NASA JPL J2000 ephemeris.
   */
  computeHeliocentricPositions(jd) {
    const sunR = getSunRenderRadius(this.scaleMode);
    this.helioPositions.set('sun', {
      x: 0,
      y: 0,
      z: 0,
      radius: sunR,
      state: { rAU: 0, speedKmS: 0, lightTimeMinutes: 0 }
    });

    for (const p of PLANETS) {
      const state = getPlanetState(p.id, jd);
      const pos = auVectorToScene(state.xAU, state.yAU, state.zAU, this.scaleMode);
      const radius = getPlanetRenderRadius(p.id, this.scaleMode);
      this.helioPositions.set(p.id, {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        radius,
        state
      });
    }

    for (const m of MOONS) {
      const parent = this.helioPositions.get(m.parent);
      const rel = getMoonRelativeScenePos(m, jd, this.scaleMode);
      const moonR =
        this.scaleMode === 'true'
          ? m.radiusKm / SCALE_CONFIG.trueScale.kmPerUnit
          : m.explorerRadius;

      this.helioPositions.set(m.id, {
        x: parent.x + rel.x,
        y: parent.y + rel.y,
        z: parent.z + rel.z,
        radius: moonR,
        orbitRadius: rel.radius,
        parentId: m.parent,
        state: parent.state
      });
    }
  }

  getHeliocentricPos(id) {
    return this.helioPositions.get(id) || this.helioPositions.get('sun');
  }

  /**
   * Step 2 per frame: Apply Float64 floating-origin shift so the focused target sits
   * near world (0,0,0), updating transforms, spins, ring shadows, and moon eclipses.
   */
  applyFloatingOrigin(origin, jd, elapsedSec) {
    const ox = origin.x;
    const oy = origin.y;
    const oz = origin.z;

    const sunEntry = this.helioPositions.get('sun');
    const sunWorld = new THREE.Vector3(-ox, -oy, -oz);
    const sunR = sunEntry.radius;

    // Sun & corona
    const sunObj = this.bodies.get('sun');
    sunObj.group.position.copy(sunWorld);
    sunObj.mesh.scale.setScalar(sunR);
    sunObj.mesh.rotation.y = elapsedSec * 0.015;
    sunObj.material.uniforms.uTime.value = elapsedSec;
    sunObj.coronaMesh.scale.setScalar(sunR * 4.2);
    sunObj.coronaMat.uniforms.uTime.value = elapsedSec;
    this.sunLight.position.copy(sunWorld);

    // Shift heliocentric orbit lines & asteroid belt cleanly in one transform
    this.orbitGroup.position.set(-ox, -oy, -oz);
    this.asteroidGroup.position.set(-ox, -oy, -oz);
    this.asteroidGroup.rotation.y = (jd - J2000_JD) * 0.0012;

    // Earth & Moon world positions for mutual eclipses
    const earthHelio = this.helioPositions.get('earth');
    const moonHelio = this.helioPositions.get('moon');
    const earthWorld = new THREE.Vector3(earthHelio.x - ox, earthHelio.y - oy, earthHelio.z - oz);
    const moonWorld = new THREE.Vector3(moonHelio.x - ox, moonHelio.y - oy, moonHelio.z - oz);

    const daysSinceJ2000 = jd - J2000_JD;

    // Update all 8 planets
    for (const p of PLANETS) {
      const h = this.helioPositions.get(p.id);
      const b = this.bodies.get(p.id);
      const r = h.radius;
      const px = h.x - ox;
      const py = h.y - oy;
      const pz = h.z - oz;

      b.group.position.set(px, py, pz);

      // Authentic sidereal rotation angle (clamped gentle visual speed when time is paused? No, true jd-driven + gentle alive drift when live!)
      const rotDays = p.rotationPeriodHours / 24.0;
      const spinAngle = (daysSinceJ2000 / rotDays) * Math.PI * 2;

      if (p.isEarth) {
        b.mesh.scale.set(r, r * (1 - p.oblateness), r);
        b.mesh.rotation.y = spinAngle;
        const cloudDrift = elapsedSec * 0.0014;

        b.material.uniforms.uSunPos.value.copy(sunWorld);
        b.material.uniforms.uMoonPos.value.copy(moonWorld);
        b.material.uniforms.uMoonRadius.value = moonHelio.radius;
        b.material.uniforms.uSunRadius.value = sunR;
        b.material.uniforms.uCloudOffset.value = cloudDrift;

        b.cloudsMesh.scale.setScalar(r * 1.0085);
        b.cloudsMesh.rotation.y = spinAngle;
        b.cloudsMat.uniforms.uSunPos.value.copy(sunWorld);
        b.cloudsMat.uniforms.uMoonPos.value.copy(moonWorld);
        b.cloudsMat.uniforms.uMoonRadius.value = moonHelio.radius;
        b.cloudsMat.uniforms.uSunRadius.value = sunR;
        b.cloudsMat.uniforms.uCloudOffset.value = cloudDrift;
      } else {
        b.mesh.scale.set(r, r * (1 - (p.oblateness || 0)), r);
        b.mesh.rotation.y = spinAngle;

        b.material.uniforms.uSunPos.value.copy(sunWorld);
        b.material.uniforms.uSunRadius.value = sunR;
        b.material.uniforms.uPlanetCenter.value.set(px, py, pz);

        if (b.ringMesh && p.rings) {
          b.ringMesh.scale.setScalar(r);
          // World-space normal of the tilted ring plane
          const ringNormal = new THREE.Vector3(0, 1, 0).applyEuler(b.tiltGroup.rotation).normalize();
          b.material.uniforms.uRingNormal.value.copy(ringNormal);
          b.material.uniforms.uRingInner.value = r * p.rings.innerRatio;
          b.material.uniforms.uRingOuter.value = r * p.rings.outerRatio;

          b.ringMat.uniforms.uSunPos.value.copy(sunWorld);
          b.ringMat.uniforms.uPlanetCenter.value.set(px, py, pz);
          b.ringMat.uniforms.uPlanetRadius.value = r * (1 - (p.oblateness || 0) * 0.45);
        }

        // Galilean moon shadow transits on Jupiter!
        if (p.id === 'jupiter') {
          const galileans = ['io', 'europa', 'ganymede', 'callisto'];
          const arr = b.material.uniforms.uCasters.value;
          for (let i = 0; i < 4; i++) {
            const mh = this.helioPositions.get(galileans[i]);
            arr[i].set(mh.x - ox, mh.y - oy, mh.z - oz, mh.radius);
          }
          b.material.uniforms.uCasterCount.value = 4;
        }
      }

      if (b.atmosphere) {
        const atmoR = r * b.atmosphere.cfg.scale;
        const sy = 1 - (p.oblateness || 0);
        b.atmosphere.mesh.scale.set(atmoR, atmoR * sy, atmoR);
        b.atmosphere.material.uniforms.uPlanetCenter.value.set(px, py, pz);
        b.atmosphere.material.uniforms.uSunPos.value.copy(sunWorld);
        b.atmosphere.material.uniforms.uPlanetRadius.value = r;
        b.atmosphere.material.uniforms.uAtmoRadius.value = atmoR;
        b.atmosphere.material.uniforms.uPlanetShape.value.set(1, sy, 1);
        b.tiltGroup.updateMatrix();
        b.atmosphere.material.uniforms.uInvTiltMat.value
          .setFromMatrix4(b.tiltGroup.matrix)
          .invert();
      }
    }

    // Update all 11 major moons
    for (const m of MOONS) {
      const mh = this.helioPositions.get(m.id);
      const ph = this.helioPositions.get(m.parent);
      const mb = this.bodies.get(m.id);
      const mx = mh.x - ox;
      const my = mh.y - oy;
      const mz = mh.z - oz;
      const r = mh.radius;

      mb.group.position.set(mx, my, mz);
      mb.mesh.scale.set(r * mb.shape[0], r * mb.shape[1], r * mb.shape[2]);
      // Tidally locked face toward parent planet
      mb.mesh.rotation.y = Math.atan2(ph.x - mh.x, ph.z - mh.z);

      mb.material.uniforms.uSunPos.value.copy(sunWorld);
      mb.material.uniforms.uSunRadius.value = sunR;
      mb.material.uniforms.uPlanetCenter.value.set(mx, my, mz);

      if (m.id === 'moon') {
        mb.material.uniforms.uCasters.value[0].set(
          earthWorld.x,
          earthWorld.y,
          earthWorld.z,
          earthHelio.radius
        );
      }

      if (mb.atmosphere) {
        const atmoR = r * mb.atmosphere.cfg.scale;
        mb.atmosphere.mesh.scale.setScalar(atmoR);
        mb.atmosphere.material.uniforms.uPlanetCenter.value.set(mx, my, mz);
        mb.atmosphere.material.uniforms.uSunPos.value.copy(sunWorld);
        mb.atmosphere.material.uniforms.uPlanetRadius.value = r;
        mb.atmosphere.material.uniforms.uAtmoRadius.value = atmoR;
      }

      // Position moon orbit line on parent planet (in orbitGroup coordinates = heliocentric!)
      const mLine = this.moonOrbitLines.get(m.id);
      if (mLine) {
        mLine.position.set(ph.x, ph.y, ph.z);
        mLine.scale.setScalar(mh.orbitRadius);
        const focused = this.selectedId === m.parent || this.selectedId === m.id;
        mLine.visible = focused;
      }
    }

    return sunWorld;
  }
}
