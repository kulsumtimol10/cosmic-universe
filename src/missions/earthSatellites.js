import * as THREE from 'three';
import { DEG_TO_RAD, J2000_JD, SCALE_CONFIG } from '../astrodynamics/constants.js';

/**
 * Earth Orbital Regimes Visualization:
 *  - GPS 24-satellite MEO constellation across 6 classic 55°-inclined planes (20,200 km)
 *  - Geostationary Belt (GEO · 35,786 km equatorial) with GOES-19 locked to Earth's rotation
 *  - ISS Nadir Ground-Track beam & surface radio visibility footprint ring
 */
export class EarthSatellitesLayer {
  constructor(scene) {
    this.scene = scene;
    this.enabled = false;

    this.root = new THREE.Group();
    this.root.name = 'EarthOrbitalRegimes';
    this.root.visible = false;
    this.scene.add(this.root);

    // 24 GPS satellites across 6 planes (4 sats per plane, 55° inclination)
    this.gpsSpecs = [];
    for (let p = 0; p < 6; p++) {
      const raan = (p / 6) * Math.PI * 2;
      for (let s = 0; s < 4; s++) {
        this.gpsSpecs.push({
          plane: p,
          raan,
          phase0: (s / 4) * Math.PI * 2 + p * 0.42,
          inc: 55.0 * DEG_TO_RAD
        });
      }
    }

    this._buildGpsConstellation();
    this._buildGeoBelt();
    this._buildIssGroundTrack();
  }

  _buildGpsConstellation() {
    // 6 delicate MEO plane rings
    this.gpsRingsGroup = new THREE.Group();
    const inc = 55.0 * DEG_TO_RAD;
    for (let p = 0; p < 6; p++) {
      const raan = (p / 6) * Math.PI * 2;
      const pts = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const x0 = Math.cos(a);
        const y0 = Math.sin(a) * Math.sin(inc);
        const z0 = -Math.sin(a) * Math.cos(inc);
        const x = x0 * Math.cos(raan) - z0 * Math.sin(raan);
        const z = x0 * Math.sin(raan) + z0 * Math.cos(raan);
        pts.push(new THREE.Vector3(x, y0, z));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: 0x3ec8ff,
          transparent: true,
          opacity: 0.16
        })
      );
      this.gpsRingsGroup.add(line);
    }
    this.root.add(this.gpsRingsGroup);

    // 24 instanced GPS satellites
    const satGeom = new THREE.OctahedronGeometry(1, 0);
    const satMat = new THREE.MeshBasicMaterial({ color: 0x7ef2ff });
    this.gpsMesh = new THREE.InstancedMesh(satGeom, satMat, this.gpsSpecs.length);
    this.gpsMesh.frustumCulled = false;
    this.root.add(this.gpsMesh);
  }

  _buildGeoBelt() {
    // Equatorial GEO ring (35,786 km altitude -> 42,164 km orbital radius)
    const pts = [];
    for (let i = 0; i <= 144; i++) {
      const a = (i / 144) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)));
    }
    this.geoRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: 0xffc65c,
        transparent: true,
        opacity: 0.42
      })
    );
    this.root.add(this.geoRing);

    // 4 equidistant Geostationary satellites (GOES-East, GOES-West, Meteosat, Himawari)
    // locked strictly to Earth's sidereal rotation inside Earth's tilted equatorial plane!
    this.geoSats = new THREE.Group();
    this.geoSats.rotation.order = 'ZYX';
    const geom = new THREE.OctahedronGeometry(1, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd86b });
    this.geoLongitudesDeg = [-75.2, -137.2, 0.0, 140.7];
    for (const lon of this.geoLongitudesDeg) {
      const mesh = new THREE.Mesh(geom, mat);
      mesh.userData.lonRad = lon * DEG_TO_RAD;
      this.geoSats.add(mesh);
    }
    this.root.add(this.geoSats);
  }

  _buildIssGroundTrack() {
    // Cyan nadir beam from ISS to Earth surface
    const beamGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1, 0)
    ]);
    this.nadirLine = new THREE.Line(
      beamGeom,
      new THREE.LineBasicMaterial({
        color: 0x4de8ff,
        transparent: true,
        opacity: 0.72
      })
    );
    this.root.add(this.nadirLine);

    // Surface radio visibility horizon ring (~2,200 km radius footprint on Earth's surface)
    const ringPts = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
    }
    this.footprintRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({
        color: 0x4de8ff,
        transparent: true,
        opacity: 0.68
      })
    );
    this.root.add(this.footprintRing);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  update(earthHelio, issHelio, origin, jd, scaleMode, focusId, cinemaMode) {
    const nearEarth =
      focusId === 'earth' || focusId === 'iss' || focusId === 'hubble' || focusId === 'moon';
    const shouldShow = this.enabled && nearEarth && !cinemaMode;
    this.root.visible = shouldShow;
    if (!shouldShow || !earthHelio) return;

    const ex = earthHelio.x - origin.x;
    const ey = earthHelio.y - origin.y;
    const ez = earthHelio.z - origin.z;
    const earthR = earthHelio.radius;

    this.root.position.set(ex, ey, ez);

    // Match Earth's 23.44° axial obliquity so equatorial GEO & GPS planes align with Earth's poles!
    const tiltRad = 23.4393 * DEG_TO_RAD;
    const days = jd - J2000_JD;

    // 1. GPS MEO (20,200 km alt -> r = 26,571 km = 4.17 R_earth in true scale; 1.65 R_earth in explorer)
    const gpsR =
      scaleMode === 'true' ? 26_571 / SCALE_CONFIG.trueScale.kmPerUnit : earthR * 1.68;
    const gpsPeriodDays = 11.967 / 24; // half sidereal day
    this.gpsRingsGroup.scale.setScalar(gpsR);
    this.gpsRingsGroup.rotation.z = tiltRad;

    const dummy = new THREE.Object3D();
    const tiltQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tiltRad));
    const tmpPos = new THREE.Vector3();
    const satScale = scaleMode === 'true' ? earthR * 0.022 : earthR * 0.024;

    for (let i = 0; i < this.gpsSpecs.length; i++) {
      const sp = this.gpsSpecs[i];
      const a = sp.phase0 + (days / gpsPeriodDays) * Math.PI * 2;
      const x0 = Math.cos(a) * gpsR;
      const y0 = Math.sin(a) * Math.sin(sp.inc) * gpsR;
      const z0 = -Math.sin(a) * Math.cos(sp.inc) * gpsR;
      const x = x0 * Math.cos(sp.raan) - z0 * Math.sin(sp.raan);
      const z = x0 * Math.sin(sp.raan) + z0 * Math.cos(sp.raan);
      tmpPos.set(x, y0, z).applyQuaternion(tiltQuat);

      dummy.position.copy(tmpPos);
      dummy.scale.setScalar(satScale);
      dummy.updateMatrix();
      this.gpsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.gpsMesh.instanceMatrix.needsUpdate = true;

    // 2. Geostationary Belt (42,164 km = 6.618 R_earth in true scale; 2.22 R_earth in explorer)
    const geoR =
      scaleMode === 'true' ? 42_164.17 / SCALE_CONFIG.trueScale.kmPerUnit : earthR * 2.22;
    const earthSpinRad = (days / (23.9345 / 24.0)) * Math.PI * 2;

    this.geoRing.scale.setScalar(geoR);
    this.geoRing.rotation.z = tiltRad;
    this.geoSats.rotation.z = tiltRad;
    this.geoSats.rotation.y = earthSpinRad;
    const geoSatScale = scaleMode === 'true' ? earthR * 0.032 : earthR * 0.028;
    for (const sat of this.geoSats.children) {
      const lon = sat.userData.lonRad;
      sat.position.set(Math.cos(lon) * geoR, 0, -Math.sin(lon) * geoR);
      sat.scale.setScalar(geoSatScale);
    }

    // 3. ISS Live Nadir Ground-Track Beam & Surface Radio Footprint
    if (issHelio) {
      const rx = issHelio.x - earthHelio.x;
      const ry = issHelio.y - earthHelio.y;
      const rz = issHelio.z - earthHelio.z;
      const dir = new THREE.Vector3(rx, ry, rz).normalize();
      const surfacePt = dir.clone().multiplyScalar(earthR * 1.006);
      const issPt = new THREE.Vector3(rx, ry, rz);

      const posAttr = this.nadirLine.geometry.attributes.position;
      posAttr.setXYZ(0, surfacePt.x, surfacePt.y, surfacePt.z);
      posAttr.setXYZ(1, issPt.x, issPt.y, issPt.z);
      posAttr.needsUpdate = true;

      this.footprintRing.position.copy(dir).multiplyScalar(earthR * 1.012);
      this.footprintRing.lookAt(
        this.root.position.x + dir.x * earthR * 3,
        this.root.position.y + dir.y * earthR * 3,
        this.root.position.z + dir.z * earthR * 3
      );
      this.footprintRing.scale.setScalar(earthR * 0.24);
    }
  }
}
