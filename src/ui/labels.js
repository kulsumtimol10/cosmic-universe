// 3D-to-2D screen projection, scale-aware floating labels & click picking
import { ALL_DESTINATIONS, LABEL_IDS, SOL_ORIGIN } from '../catalog/index.js';

export class LabelsController {
  constructor(labelsLayer, onPick) {
    this.labelsLayer = labelsLayer;
    this.onPick = onPick;
    this.labelElements = new Map();
    this.projectedScreen = new Map();

    for (const id of LABEL_IDS) {
      const d = ALL_DESTINATIONS.get(id);
      if (!d) continue;
      const el = document.createElement('div');
      el.className = 'space-label';
      el.style.display = 'none';
      el.innerHTML = `<span class="dot" style="background:${d.color};color:${d.color};"></span><span>${d.name}</span>`;
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.onPick(id);
      });
      labelsLayer.appendChild(el);
      this.labelElements.set(id, el);
    }
  }

  _project(worldPos, eyePos, vpMat) {
    const rx = worldPos[0] - eyePos[0];
    const ry = worldPos[1] - eyePos[1];
    const rz = worldPos[2] - eyePos[2];
    const cx = vpMat[0]*rx + vpMat[4]*ry + vpMat[8]*rz + vpMat[12];
    const cy = vpMat[1]*rx + vpMat[5]*ry + vpMat[9]*rz + vpMat[13];
    const cw = vpMat[3]*rx + vpMat[7]*ry + vpMat[11]*rz + vpMat[15];
    if (cw <= 0.05) return null;
    const ndcX = cx / cw;
    const ndcY = cy / cw;
    if (Math.abs(ndcX) > 1.05 || Math.abs(ndcY) > 1.05) return null;
    return {
      x: (ndcX * 0.5 + 0.5) * window.innerWidth,
      y: (0.5 - ndcY * 0.5) * window.innerHeight,
      dist: Math.hypot(rx, ry, rz)
    };
  }

  update(cam, bodyPositions, vpSolar, vpDeep, showLabels, hudHidden) {
    this.projectedScreen.clear();
    const distToSol = Math.hypot(
      cam.eyePos[0] - SOL_ORIGIN[0],
      cam.eyePos[1] - SOL_ORIGIN[1],
      cam.eyePos[2] - SOL_ORIGIN[2]
    );

    for (const id of LABEL_IDS) {
      const el = this.labelElements.get(id);
      const d = ALL_DESTINATIONS.get(id);
      const pos = bodyPositions.get(id);
      if (!el || !d || !pos) continue;

      let visible = false;
      if (d.parent) {
        visible = (cam.targetId === d.parent || cam.targetId === id) && cam.dist < 28;
      } else if (d.category === 'solar' && id !== 'solar-system') {
        visible = distToSol < 440;
      } else if (id === 'solar-system') {
        visible = distToSol > 360 && distToSol < 8800;
      } else if (d.category === 'nebulae') {
        visible = (cam.targetId === id) || (cam.dist > 340 && cam.dist < 4200 && distToSol < 3600);
      } else if (id === 'sgr-a') {
        visible = cam.dist < 6000 && distToSol > 320;
      } else if (d.category === 'milkyway' || d.category === 'universe') {
        visible = cam.dist > 650 || cam.targetId === id;
      }

      if (!visible) {
        el.style.display = 'none';
        continue;
      }

      const vp = (d.category === 'solar' && id !== 'solar-system') ? vpSolar : vpDeep;
      const pt = this._project(pos, cam.eyePos, vp);
      if (!pt) {
        el.style.display = 'none';
        continue;
      }

      this.projectedScreen.set(id, pt);
      if (showLabels && !hudHidden) {
        el.style.display = 'flex';
        el.style.left = pt.x.toFixed(1) + 'px';
        el.style.top = (pt.y - 16).toFixed(1) + 'px';
        el.classList.toggle('is-focused', cam.targetId === id);
      } else {
        el.style.display = 'none';
      }
    }
  }

  pickAt(mx, my) {
    let bestId = null;
    let bestD = 42;
    for (const [id, pt] of this.projectedScreen.entries()) {
      const d = Math.hypot(pt.x - mx, pt.y - my);
      if (d < bestD) { bestD = d; bestId = id; }
    }
    if (bestId) this.onPick(bestId);
  }
}
