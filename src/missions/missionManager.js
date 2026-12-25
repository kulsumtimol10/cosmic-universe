import * as THREE from 'three';
import { DEG_TO_RAD, J2000_JD, MISSIONS } from '../astrodynamics/constants.js';
import { auVectorToScene, solveKepler } from '../astrodynamics/ephemeris.js';
import {
  computeHohmannTransfer,
  sampleTransferArc,
  sampleTransferPoint
} from '../astrodynamics/transfers.js';
import {
  computeLambertTransfer,
  sampleLambertArc,
  sampleLambertPoint
} from '../astrodynamics/lambert.js';
import {
  GRAVITY_ASSIST_PRESETS,
  sampleGravityAssistArcs,
  sampleGravityAssistPoint,
  solveGravityAssistMission
} from '../astrodynamics/gravityAssist.js';
import {
  buildHubbleModel,
  buildISSModel,
  buildJWSTModel,
  buildParkerModel,
  buildTransferProbeModel,
  buildVoyagerModel
} from './spacecraftFactory.js';

/**
 * Manages live aerospace spacecraft missions (ISS, JWST, Parker Solar Probe, Voyager 1)
 * and the Interactive Hohmann Transfer Orbit planner & animated interplanetary probe.
 */
export class MissionManager {
  constructor(scene) {
    this.scene = scene;
    this.visible = true;

    this.root = new THREE.Group();
    this.root.name = 'AerospaceMissions';
    this.scene.add(this.root);

    this.orbitGroup = new THREE.Group();
    this.orbitGroup.name = 'MissionOrbits';
    this.root.add(this.orbitGroup);

    this.helioPositions = new Map();
    this.spacecraft = new Map();
    this.pickableMeshes = [];

    // Active Hohmann Transfer state
    this.transferPlan = null;
    this.transferLine = null;
    this.transferMarkers = null;
    this.transferProbe = null;
    this.transferActive = false;
    this.transferProgress = 0; // [0..1]
    this.transferSpeed = 0.045; // progress per real second (~22 sec full animation)
    this.transferTelemetry = null;

    this._buildSpacecraft();
    this._buildTransferVisuals();
  }

  _registerSpacecraft(id, meta, model, trailColor) {
    const group = new THREE.Group();
    group.name = `Spacecraft_${id}`;
    group.add(model);
    this.root.add(group);

    // Add invisible generous click-hitbox so spacecraft are easy to select
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.userData.bodyId = id;
    group.add(hitSphere);
    this.pickableMeshes.push(hitSphere);

    this.spacecraft.set(id, {
      id,
      data: meta,
      group,
      model,
      trailColor,
      orbitLine: null
    });
  }

  _buildSpacecraft() {
    const byId = new Map(MISSIONS.map((m) => [m.id, m]));
    this._registerSpacecraft('iss', byId.get('iss'), buildISSModel(), 0x4de8ff);
    this._registerSpacecraft('hubble', byId.get('hubble'), buildHubbleModel(), 0x6ea8ff);
    this._registerSpacecraft('jwst', byId.get('jwst'), buildJWSTModel(), 0xffcb57);
    this._registerSpacecraft('parker', byId.get('parker'), buildParkerModel(), 0xff7640);
    this._registerSpacecraft('voyager1', byId.get('voyager1'), buildVoyagerModel(), 0xb794ff);

    this._buildStaticMissionTrails('explorer');
  }

  _buildStaticMissionTrails(scaleMode) {
    for (const sc of this.spacecraft.values()) {
      if (sc.orbitLine) {
        this.orbitGroup.remove(sc.orbitLine);
        sc.orbitLine.geometry.dispose();
        sc.orbitLine.material.dispose();
        sc.orbitLine = null;
      }
    }

    // 1. ISS 51.6° LEO circle (positioned on Earth each frame)
    {
      const pts = [];
      const inc = 51.64 * DEG_TO_RAD;
      for (let i = 0; i <= 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a) * Math.sin(inc), -Math.sin(a) * Math.cos(inc)));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x4de8ff, transparent: true, opacity: 0.45 })
      );
      this.orbitGroup.add(line);
      this.spacecraft.get('iss').orbitLine = line;
    }

    // 1b. Hubble Space Telescope 28.5° LEO circle (positioned on Earth each frame)
    {
      const pts = [];
      const inc = 28.47 * DEG_TO_RAD;
      for (let i = 0; i <= 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a) * Math.sin(inc), -Math.sin(a) * Math.cos(inc)));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x6ea8ff, transparent: true, opacity: 0.42 })
      );
      this.orbitGroup.add(line);
      this.spacecraft.get('hubble').orbitLine = line;
    }

    // 2. Parker Solar Probe high-eccentricity heliocentric dive orbit (a = 0.39 AU, e = 0.84)
    {
      const pts = [];
      const a = 0.39;
      const e = 0.84;
      const inc = 3.4 * DEG_TO_RAD;
      const b = a * Math.sqrt(1 - e * e);
      for (let i = 0; i <= 192; i++) {
        const E = (i / 192) * Math.PI * 2;
        const xEcl = a * (Math.cos(E) - e);
        const yEcl = b * Math.sin(E);
        const zEcl = yEcl * Math.sin(inc);
        const p = auVectorToScene(xEcl, zEcl, -yEcl, scaleMode);
        pts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xff7640, transparent: true, opacity: 0.48 })
      );
      line.frustumCulled = false;
      this.orbitGroup.add(line);
      this.spacecraft.get('parker').orbitLine = line;
    }

    // 3. Voyager 1 outbound hyperbolic trajectory climbing +35° north of the ecliptic
    {
      const pts = [];
      const az = 255 * DEG_TO_RAD;
      const el = 35 * DEG_TO_RAD;
      for (let i = 0; i <= 64; i++) {
        const rAU = 1.0 + (i / 64) * 38.0;
        const xEcl = rAU * Math.cos(el) * Math.cos(az);
        const yEcl = rAU * Math.cos(el) * Math.sin(az);
        const zEcl = rAU * Math.sin(el);
        const p = auVectorToScene(xEcl, zEcl, -yEcl, scaleMode);
        pts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xb794ff, transparent: true, opacity: 0.42 })
      );
      line.frustumCulled = false;
      this.orbitGroup.add(line);
      this.spacecraft.get('voyager1').orbitLine = line;
    }
  }

  _buildTransferVisuals() {
    this.transferProbe = new THREE.Group();
    this.transferProbe.name = 'TransferProbe';
    this.transferProbeModel = buildTransferProbeModel();
    this.transferProbe.add(this.transferProbeModel);
    this.transferProbe.visible = false;
    this.root.add(this.transferProbe);

    const geom = new THREE.BufferGeometry();
    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95
    });
    this.transferLine = new THREE.Line(geom, mat);
    this.transferLine.visible = false;
    this.transferLine.frustumCulled = false;
    this.orbitGroup.add(this.transferLine);

    // Departure & Arrival glowing node rings
    this.transferMarkers = new THREE.Group();
    this.transferMarkers.visible = false;
    const depDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff })
    );
    const arrDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffb84d })
    );
    this.transferMarkers.add(depDot, arrDot);
    this.transferMarkers.userData = { depDot, arrDot };
    this.orbitGroup.add(this.transferMarkers);

    // Multi-leg gravity-assist trajectory container
    this.slingshotGroup = new THREE.Group();
    this.slingshotGroup.name = 'GravityAssistArcs';
    this.slingshotGroup.visible = false;
    this.orbitGroup.add(this.slingshotGroup);
  }

  setVisible(visible) {
    this.visible = visible;
    this.root.visible = visible;
  }

  onScaleModeChanged(scaleMode) {
    this._buildStaticMissionTrails(scaleMode);
    if (this.transferPlan) {
      this._refreshTransferGeometry(scaleMode);
    }
  }

  /**
   * Plan and display a Hohmann transfer ellipse between originId and targetId.
   */
  planTransfer(originId, targetId, jd, scaleMode) {
    this.transferPlan = computeHohmannTransfer(originId, targetId, jd);
    this._refreshTransferGeometry(scaleMode);
    return this.transferPlan;
  }

  /**
   * Plan and display a true 3D ballistic Lambert intercept between originId at launchJd
   * and targetId at (launchJd + tofDays).
   */
  planLambertTransfer(originId, targetId, launchJd, tofDays, scaleMode) {
    const plan = computeLambertTransfer(originId, targetId, launchJd, tofDays);
    if (!plan) return null;
    this.transferPlan = plan;
    this._refreshTransferGeometry(scaleMode);
    return plan;
  }

  planGravityAssist(presetId, scaleMode) {
    const preset =
      GRAVITY_ASSIST_PRESETS.find((p) => p.id === presetId) || GRAVITY_ASSIST_PRESETS[0];
    const mission = solveGravityAssistMission(preset);
    this.transferPlan = mission;
    this.transferActive = false;
    this.transferProbe.visible = false;
    this._refreshTransferGeometry(scaleMode);
    return mission;
  }

  launchGravityAssist(presetId, scaleMode) {
    const mission = this.planGravityAssist(presetId, scaleMode);
    this.transferActive = true;
    this.transferProgress = 0;
    this.transferSpeed = 0.032; // ~31 seconds for full multi-decade Grand Tour playback
    this.transferProbe.visible = true;
    return mission;
  }

  _clearSlingshotVisuals() {
    while (this.slingshotGroup.children.length > 0) {
      const ch = this.slingshotGroup.children.pop();
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
    }
    this.slingshotGroup.visible = false;
  }

  _refreshTransferGeometry(scaleMode) {
    if (!this.transferPlan) return;
    this._clearSlingshotVisuals();

    if (this.transferPlan.mode === 'gravity-assist') {
      this.transferLine.visible = false;
      this.transferMarkers.visible = false;

      const arcs = sampleGravityAssistArcs(this.transferPlan, scaleMode, 110);
      const markerScale = scaleMode === 'true' ? 220 : 1.35;

      for (const arc of arcs) {
        const vecs = arc.points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
        const geom = new THREE.BufferGeometry().setFromPoints(vecs);
        const mat = new THREE.LineBasicMaterial({
          color: arc.color,
          transparent: true,
          opacity: 0.94
        });
        const line = new THREE.Line(geom, mat);
        line.frustumCulled = false;
        this.slingshotGroup.add(line);

        // Luminous waypoint encounter sphere at leg start & end
        const nodePt = arc.points[arc.points.length - 1];
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 14, 14),
          new THREE.MeshBasicMaterial({ color: arc.color })
        );
        dot.position.set(nodePt.x, nodePt.y, nodePt.z);
        dot.scale.setScalar(markerScale);
        this.slingshotGroup.add(dot);
      }

      this.slingshotGroup.visible = true;
      return;
    }

    const isLambert = this.transferPlan.mode === 'lambert';
    const pts = isLambert
      ? sampleLambertArc(this.transferPlan, scaleMode, 160)
      : sampleTransferArc(this.transferPlan, scaleMode, 140);

    const posArr = new Float32Array(pts.length * 3);
    const colArr = new Float32Array(pts.length * 3);
    const cStart = new THREE.Color(0x38e8ff);
    const cEnd = new THREE.Color(0xffbe55);
    const cMix = new THREE.Color();

    for (let i = 0; i < pts.length; i++) {
      posArr[i * 3 + 0] = pts[i].x;
      posArr[i * 3 + 1] = pts[i].y;
      posArr[i * 3 + 2] = pts[i].z;
      cMix.lerpColors(cStart, cEnd, i / Math.max(1, pts.length - 1));
      colArr[i * 3 + 0] = cMix.r;
      colArr[i * 3 + 1] = cMix.g;
      colArr[i * 3 + 2] = cMix.b;
    }

    this.transferLine.geometry.dispose();
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    this.transferLine.geometry = geom;
    this.transferLine.visible = true;

    const { depDot, arrDot } = this.transferMarkers.userData;
    const first = pts[0];
    const last = pts[pts.length - 1];
    depDot.position.set(first.x, first.y, first.z);
    arrDot.position.set(last.x, last.y, last.z);
    const markerScale = scaleMode === 'true' ? 180 : 1.15;
    depDot.scale.setScalar(markerScale);
    arrDot.scale.setScalar(markerScale);
    this.transferMarkers.visible = true;
  }

  launchTransferProbe(originId, targetId, jd, scaleMode) {
    const plan = this.planTransfer(originId, targetId, jd, scaleMode);
    this.transferActive = true;
    this.transferProgress = 0;
    this.transferSpeed = 0.045;
    this.transferProbe.visible = true;
    return plan;
  }

  launchLambertIntercept(originId, targetId, launchJd, tofDays, scaleMode) {
    const plan = this.planLambertTransfer(originId, targetId, launchJd, tofDays, scaleMode);
    if (!plan) return null;
    this.transferActive = true;
    this.transferProgress = 0;
    this.transferSpeed = 0.045;
    this.transferProbe.visible = true;
    return plan;
  }

  /**
   * When a real 3D Lambert intercept or multi-leg gravity-assist mission is active,
   * returns the synchronized Julian Date so planets move in exact Keplerian lockstep!
   */
  getSynchronizedInterceptJd() {
    if (!this.transferActive || !this.transferPlan) return null;
    if (this.transferPlan.mode === 'lambert') {
      return this.transferPlan.launchJd + this.transferProgress * this.transferPlan.tofDays;
    }
    if (this.transferPlan.mode === 'gravity-assist') {
      return this.transferPlan.startJd + this.transferProgress * this.transferPlan.totalTofDays;
    }
    return null;
  }

  clearTransfer() {
    this.transferPlan = null;
    this.transferActive = false;
    this.transferProgress = 0;
    this.transferTelemetry = null;
    this.transferLine.visible = false;
    this.transferMarkers.visible = false;
    this.transferProbe.visible = false;
    this._clearSlingshotVisuals();
  }

  computeHeliocentricPositions(jd, scaleMode, solarSystem, dtSec) {
    const earth = solarSystem.getHeliocentricPos('earth');
    const days = jd - J2000_JD;

    // 1. ISS: 92.6-minute LEO (51.64° inclination) around Earth
    const issPeriodDays = 92.68 / 1440;
    const issAngle = (days / issPeriodDays) * Math.PI * 2;
    const issInc = 51.64 * DEG_TO_RAD;
    const issOrbitR = scaleMode === 'true' ? earth.radius + 420 / 10_000 : earth.radius * 1.24;
    const issScale = scaleMode === 'true' ? 0.008 : 0.085;
    this.helioPositions.set('iss', {
      x: earth.x + Math.cos(issAngle) * issOrbitR,
      y: earth.y + Math.sin(issAngle) * Math.sin(issInc) * issOrbitR,
      z: earth.z - Math.sin(issAngle) * Math.cos(issInc) * issOrbitR,
      radius: issScale * 1.6,
      meshScale: issScale,
      orbitRadius: issOrbitR,
      parentPos: earth
    });

    // 1b. Hubble Space Telescope: 95.4-min LEO (535 km · 28.47° inclination) around Earth
    const hstPeriodDays = 95.4 / 1440;
    const hstAngle = 1.95 + (days / hstPeriodDays) * Math.PI * 2;
    const hstInc = 28.47 * DEG_TO_RAD;
    const hstOrbitR = scaleMode === 'true' ? earth.radius + 535 / 10_000 : earth.radius * 1.34;
    const hstScale = scaleMode === 'true' ? 0.008 : 0.088;
    this.helioPositions.set('hubble', {
      x: earth.x + Math.cos(hstAngle) * hstOrbitR,
      y: earth.y + Math.sin(hstAngle) * Math.sin(hstInc) * hstOrbitR,
      z: earth.z - Math.sin(hstAngle) * Math.cos(hstInc) * hstOrbitR,
      radius: hstScale * 1.6,
      meshScale: hstScale,
      orbitRadius: hstOrbitR,
      parentPos: earth
    });

    // 2. JWST: Sun–Earth L2 Halo Orbit (~1.5M km radially anti-Sun from Earth)
    const earthDirLen = Math.hypot(earth.x, earth.y, earth.z) || 1;
    const ux = earth.x / earthDirLen;
    const uy = earth.y / earthDirLen;
    const uz = earth.z / earthDirLen;
    // Perpendicular basis for halo ellipse around L2
    const px = -uz;
    const pz = ux;
    const haloAng = (days / 168.0) * Math.PI * 2;
    const l2Dist = scaleMode === 'true' ? 1_500_000 / 10_000 : earth.radius * 2.75;
    const haloAmp = scaleMode === 'true' ? 35 : 0.45;
    const jwstScale = scaleMode === 'true' ? 0.015 : 0.14;
    this.helioPositions.set('jwst', {
      x: earth.x + ux * l2Dist + px * Math.cos(haloAng) * haloAmp,
      y: earth.y + uy * l2Dist + Math.sin(haloAng) * haloAmp * 0.65,
      z: earth.z + uz * l2Dist + pz * Math.cos(haloAng) * haloAmp,
      radius: jwstScale * 1.5,
      meshScale: jwstScale,
      antiSunDir: [ux, uy, uz]
    });

    // 3. Parker Solar Probe: 88-day eccentric perihelion dive (a = 0.39 AU, e = 0.84)
    const parkerM = ((days / 88.0) * Math.PI * 2) % (Math.PI * 2);
    const parkerE = solveKepler(parkerM, 0.84);
    const pA = 0.39;
    const pE = 0.84;
    const pX = pA * (Math.cos(parkerE) - pE);
    const pY = pA * Math.sqrt(1 - pE * pE) * Math.sin(parkerE);
    const pZ = pY * Math.sin(3.4 * DEG_TO_RAD);
    const parkerScene = auVectorToScene(pX, pZ, -pY, scaleMode);
    const parkerScale = scaleMode === 'true' ? 0.04 : 0.24;
    this.helioPositions.set('parker', {
      x: parkerScene.x,
      y: parkerScene.y,
      z: parkerScene.z,
      radius: parkerScale * 1.5,
      meshScale: parkerScale
    });

    // 4. Voyager 1: Outbound hyperbolic interstellar cruise (~35° north of ecliptic)
    const vAz = 255 * DEG_TO_RAD;
    const vEl = 35 * DEG_TO_RAD;
    // Visualized cleanly at ~34 AU so you can see its outbound escape beyond Neptune
    const vAU = 34.5 + Math.max(0, (days - 9800) / 365.25) * 0.25;
    const vPos = auVectorToScene(
      vAU * Math.cos(vEl) * Math.cos(vAz),
      vAU * Math.sin(vEl),
      -vAU * Math.cos(vEl) * Math.sin(vAz),
      scaleMode
    );
    const vScale = scaleMode === 'true' ? 0.08 : 0.38;
    this.helioPositions.set('voyager1', {
      x: vPos.x,
      y: vPos.y,
      z: vPos.z,
      radius: vScale * 1.6,
      meshScale: vScale
    });

    // 5. Active Interplanetary Transfer Probe animation (Gravity Assist, Lambert, or Hohmann)
    if (this.transferActive && this.transferPlan) {
      this.transferProgress = Math.min(1, this.transferProgress + dtSec * this.transferSpeed);
      let pt, ahead;
      if (this.transferPlan.mode === 'gravity-assist') {
        pt = sampleGravityAssistPoint(this.transferPlan, this.transferProgress, scaleMode);
        ahead = sampleGravityAssistPoint(
          this.transferPlan,
          Math.min(1, this.transferProgress + 0.004),
          scaleMode
        );
      } else if (this.transferPlan.mode === 'lambert') {
        pt = sampleLambertPoint(this.transferPlan, this.transferProgress, scaleMode);
        ahead = sampleLambertPoint(
          this.transferPlan,
          Math.min(1, this.transferProgress + 0.008),
          scaleMode
        );
      } else {
        pt = sampleTransferPoint(this.transferPlan, this.transferProgress, scaleMode);
        ahead = sampleTransferPoint(
          this.transferPlan,
          Math.min(1, this.transferProgress + 0.008),
          scaleMode
        );
      }
      const pScale = scaleMode === 'true' ? 0.08 : 0.42;
      this.transferTelemetry = {
        ...pt,
        progressPct: this.transferProgress * 100,
        arrived: this.transferProgress >= 1
      };
      this.helioPositions.set('transfer-probe', {
        x: pt.x,
        y: pt.y,
        z: pt.z,
        aheadX: ahead.x,
        aheadY: ahead.y,
        aheadZ: ahead.z,
        radius: pScale * 1.8,
        meshScale: pScale
      });
    }
  }

  getHeliocentricPos(id) {
    return this.helioPositions.get(id) || null;
  }

  applyFloatingOrigin(origin, sunWorldPos, elapsedSec, selectedId, cinemaMode = false) {
    const ox = origin.x;
    const oy = origin.y;
    const oz = origin.z;

    this.orbitGroup.position.set(-ox, -oy, -oz);

    // Hide static mission trails in pure Cinema Mode (keep active transfer/slingshot arcs visible)
    for (const sc of this.spacecraft.values()) {
      if (sc.orbitLine && sc.id !== 'iss' && sc.id !== 'hubble') {
        sc.orbitLine.visible = !cinemaMode;
      }
    }

    // ISS
    const issH = this.helioPositions.get('iss');
    const issSc = this.spacecraft.get('iss');
    if (issH && issSc) {
      issSc.group.position.set(issH.x - ox, issH.y - oy, issH.z - oz);
      issSc.group.scale.setScalar(issH.meshScale);
      // Orient ISS nadir cupola toward Earth
      const earthWorld = new THREE.Vector3(issH.parentPos.x - ox, issH.parentPos.y - oy, issH.parentPos.z - oz);
      issSc.group.lookAt(earthWorld);
      // Articulate copper solar panels slowly toward sunlight
      const sg = issSc.model.userData.solarGroup;
      if (sg) sg.rotation.x = Math.sin(elapsedSec * 0.25) * 0.35;
      if (issSc.orbitLine) {
        issSc.orbitLine.position.set(issH.parentPos.x, issH.parentPos.y, issH.parentPos.z);
        issSc.orbitLine.scale.setScalar(issH.orbitRadius);
        issSc.orbitLine.visible = !cinemaMode && (selectedId === 'earth' || selectedId === 'iss' || selectedId === 'hubble');
      }
    }

    // Hubble Space Telescope
    const hstH = this.helioPositions.get('hubble');
    const hstSc = this.spacecraft.get('hubble');
    if (hstH && hstSc) {
      hstSc.group.position.set(hstH.x - ox, hstH.y - oy, hstH.z - oz);
      hstSc.group.scale.setScalar(hstH.meshScale);
      // Aperture aims outward into deep space away from Earth
      const awayEarth = new THREE.Vector3(hstH.x - hstH.parentPos.x, hstH.y - hstH.parentPos.y, hstH.z - hstH.parentPos.z);
      hstSc.group.lookAt(
        hstSc.group.position.x + awayEarth.x,
        hstSc.group.position.y + awayEarth.y,
        hstSc.group.position.z + awayEarth.z
      );
      if (hstSc.orbitLine) {
        hstSc.orbitLine.position.set(hstH.parentPos.x, hstH.parentPos.y, hstH.parentPos.z);
        hstSc.orbitLine.scale.setScalar(hstH.orbitRadius);
        hstSc.orbitLine.visible = !cinemaMode && (selectedId === 'earth' || selectedId === 'hubble');
      }
    }

    // JWST: Sunshield permanently oriented toward Sun, gold mirror staring into deep space
    const jwstH = this.helioPositions.get('jwst');
    const jwstSc = this.spacecraft.get('jwst');
    if (jwstH && jwstSc) {
      jwstSc.group.position.set(jwstH.x - ox, jwstH.y - oy, jwstH.z - oz);
      jwstSc.group.scale.setScalar(jwstH.meshScale);
      const toSun = sunWorldPos.clone().sub(jwstSc.group.position).normalize();
      // Local -Y is sunshield bottom -> align local +Y away from Sun
      const antiSun = toSun.clone().negate();
      jwstSc.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), antiSun);
    }

    // Parker Solar Probe: Carbon TPS heat shield (+Z) always aimed straight at Sun!
    const pkH = this.helioPositions.get('parker');
    const pkSc = this.spacecraft.get('parker');
    if (pkH && pkSc) {
      pkSc.group.position.set(pkH.x - ox, pkH.y - oy, pkH.z - oz);
      pkSc.group.scale.setScalar(pkH.meshScale);
      pkSc.group.lookAt(sunWorldPos);
    }

    // Voyager 1: High-gain dish (+Z) aimed straight back at Sun/Earth!
    const vH = this.helioPositions.get('voyager1');
    const vSc = this.spacecraft.get('voyager1');
    if (vH && vSc) {
      vSc.group.position.set(vH.x - ox, vH.y - oy, vH.z - oz);
      vSc.group.scale.setScalar(vH.meshScale);
      vSc.group.lookAt(sunWorldPos);
    }

    // Active Hohmann Transfer Probe
    if (this.transferActive) {
      const th = this.helioPositions.get('transfer-probe');
      if (th) {
        this.transferProbe.position.set(th.x - ox, th.y - oy, th.z - oz);
        this.transferProbe.scale.setScalar(th.meshScale);
        this.transferProbe.lookAt(th.aheadX - ox, th.aheadY - oy, th.aheadZ - oz);

        const plume = this.transferProbeModel.userData.plume;
        if (plume) {
          plume.visible = !this.transferTelemetry?.arrived;
          const pulse = 0.85 + 0.25 * Math.sin(elapsedSec * 24.0);
          plume.scale.set(1, pulse, 1);
        }
      }
    }
  }
}
