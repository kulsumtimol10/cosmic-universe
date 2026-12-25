import * as THREE from 'three';
import { COMET_HALLEY, MISSIONS, MOONS, PLANETS, SUN_DATA } from '../astrodynamics/constants.js';

/**
 * Projects subtle, clickable 3D aerospace target labels onto screen space.
 * Intelligently hides the currently zoomed-in hero body's label so close-up
 * planetary cinematography remains 100% clean.
 */
export class LabelOverlay {
  constructor(container, onSelect) {
    this.container = container;
    this.onSelect = onSelect;
    this.visible = true;
    this.items = new Map();
    this._projVec = new THREE.Vector3();

    this._createEntry(SUN_DATA.id, 'Sun', SUN_DATA.colorHex, 'star');
    for (const p of PLANETS) {
      this._createEntry(p.id, p.name, p.colorHex, 'planet');
    }
    this._createEntry(COMET_HALLEY.id, COMET_HALLEY.name, COMET_HALLEY.colorHex, 'planet');
    for (const m of MOONS) {
      this._createEntry(m.id, m.name, '#b5c8e8', 'moon', m.parent);
    }
    for (const ms of MISSIONS) {
      this._createEntry(ms.id, ms.name, '#4de8ff', 'spacecraft', ms.parent);
    }
    this._createEntry('transfer-probe', 'Transfer Probe', '#38e8ff', 'spacecraft', null);
  }

  _createEntry(id, label, color, kind, parent = null) {
    const el = document.createElement('button');
    el.className = `target-label ${kind}`;
    el.innerHTML = `<span class="reticle" style="background:${color}"></span><span>${label}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onSelect(id);
    });
    el.style.display = 'none';
    this.container.appendChild(el);
    this.items.set(id, { id, el, kind, parent });
  }

  setVisible(visible) {
    this.visible = visible;
    if (!visible) {
      for (const item of this.items.values()) {
        item.el.style.display = 'none';
      }
    }
  }

  update(camera, origin, solarSystem, missionManager, focusId, showMissions) {
    if (!this.visible) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const camDist = camera.position.length();

    for (const [id, item] of this.items.entries()) {
      let helio = null;

      if (item.kind === 'spacecraft') {
        if (!showMissions) {
          item.el.style.display = 'none';
          continue;
        }
        if (id === 'transfer-probe' && !missionManager.transferActive) {
          item.el.style.display = 'none';
          continue;
        }
        helio = missionManager.getHeliocentricPos(id);
      } else {
        helio = solarSystem.getHeliocentricPos(id);
      }

      if (!helio) {
        item.el.style.display = 'none';
        continue;
      }

      // Hide focused body label when zoomed close in for unobstructed cinematography
      if (id === focusId && camDist < Math.max(helio.radius * 12, 18)) {
        item.el.style.display = 'none';
        continue;
      }

      // Only show moons when focused on their parent planet, themselves, or sibling spacecraft
      if (item.kind === 'moon') {
        const focusedObj = solarSystem.bodies.get(focusId);
        const focusedMission = missionManager.spacecraft.get(focusId);
        const related =
          focusId === item.parent ||
          focusId === id ||
          focusedObj?.data?.parent === item.parent ||
          focusedMission?.data?.parent === item.parent;
        if (!related) {
          item.el.style.display = 'none';
          continue;
        }
      }

      // Keep ISS, Hubble & JWST labels scoped to Earth system views so Overview never overlaps Earth
      if (
        (id === 'iss' || id === 'hubble' || id === 'jwst') &&
        focusId !== 'earth' &&
        focusId !== 'iss' &&
        focusId !== 'hubble' &&
        focusId !== 'jwst' &&
        focusId !== 'moon'
      ) {
        item.el.style.display = 'none';
        continue;
      }

      const wx = helio.x - origin.x;
      const wy = helio.y - origin.y + helio.radius * 1.18;
      const wz = helio.z - origin.z;

      this._projVec.set(wx, wy, wz).project(camera);

      // Clip behind camera or outside viewport bounds
      if (
        this._projVec.z < -1 ||
        this._projVec.z > 1 ||
        this._projVec.x < -0.96 ||
        this._projVec.x > 0.96 ||
        this._projVec.y < -0.94 ||
        this._projVec.y > 0.94
      ) {
        item.el.style.display = 'none';
        continue;
      }

      const sx = (this._projVec.x * 0.5 + 0.5) * w;
      const sy = (-this._projVec.y * 0.5 + 0.5) * h - 10;

      item.el.style.display = 'inline-flex';
      item.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
}
