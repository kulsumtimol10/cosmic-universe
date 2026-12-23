import { PLANETS } from '../astrodynamics/constants.js';
import { julianDateToDate } from '../astrodynamics/ephemeris.js';
import { computeHohmannTransfer } from '../astrodynamics/transfers.js';
import { computeLambertTransfer, computePorkchopGrid } from '../astrodynamics/lambert.js';

const TRANSFER_PLANETS = PLANETS.filter((p) => p.id !== 'pluto');

/**
 * Aerospace scientific palette for Porkchop Δv / C₃ contour heatmaps.
 * Deep sapphire (optimal minimum energy) -> cyan -> emerald -> gold -> crimson.
 */
function dvToColor(norm) {
  const t = Math.max(0, Math.min(1, norm));
  const stops = [
    [0.0, [14, 48, 138]],
    [0.18, [26, 152, 224]],
    [0.38, [46, 214, 178]],
    [0.62, [242, 194, 72]],
    [0.84, [224, 92, 58]],
    [1.0, [108, 22, 52]]
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const f = (t - t0) / (t1 - t0);
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * f),
        Math.round(c0[1] + (c1[1] - c0[1]) * f),
        Math.round(c0[2] + (c1[2] - c0[2]) * f)
      ];
    }
  }
  return [108, 22, 52];
}

export class TransferPanel {
  constructor(container, { getJd, onPreviewLambert, onLaunchLambert, onChase, onClear }) {
    this.container = container;
    this.getJd = getJd;
    this.onPreviewLambert = onPreviewLambert;
    this.onLaunchLambert = onLaunchLambert;
    this.onChase = onChase;
    this.onClear = onClear;

    this.originId = 'earth';
    this.targetId = 'mars';
    this.grid = null;
    this.selectedLaunchJd = null;
    this.selectedTofDays = null;
    this._refs = {};

    this._renderSkeleton();
    this.recomputePorkchop(false);
  }

  _renderSkeleton() {
    const opts = TRANSFER_PLANETS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
    this.container.innerHTML = `
      <div class="tel-header">
        <div class="tel-class">3D Lambert Solver &amp; Porkchop Plot</div>
        <div class="tel-name">Mission Trajectory</div>
        <p class="tel-desc">Click any point on the Δv Porkchop contour map to solve a true 3D ballistic Lambert intercept between moving J2000 planets.</p>
      </div>

      <div class="transfer-row">
        <div>
          <label class="field-label" for="trf-origin">Origin</label>
          <select id="trf-origin" class="select-input">${opts}</select>
        </div>
        <div>
          <label class="field-label" for="trf-target">Destination</label>
          <select id="trf-target" class="select-input">${opts}</select>
        </div>
      </div>

      <div class="porkchop-wrap">
        <div class="porkchop-header">
          <span class="porkchop-title">Δv PORKCHOP CONTOUR</span>
          <span class="porkchop-legend" id="porkchop-legend">Low Δv → High</span>
        </div>
        <canvas id="porkchop-canvas" width="276" height="148"></canvas>
        <div class="porkchop-axes">
          <span id="pork-x0">—</span>
          <span>Launch Window →</span>
          <span id="pork-x1">—</span>
        </div>
      </div>

      <div class="tel-grid">
        <div class="tel-cell"><div class="tel-label">Launch Energy C₃</div><div class="tel-value accent" id="trf-c3">—</div></div>
        <div class="tel-cell"><div class="tel-label">Total Δv (v∞)</div><div class="tel-value amber" id="trf-dvtot">—</div></div>
        <div class="tel-cell"><div class="tel-label">Departure v∞</div><div class="tel-value" id="trf-dv1">—</div></div>
        <div class="tel-cell"><div class="tel-label">Arrival v∞</div><div class="tel-value" id="trf-dv2">—</div></div>
        <div class="tel-cell"><div class="tel-label">Launch Date</div><div class="tel-value accent" id="trf-dep">—</div></div>
        <div class="tel-cell"><div class="tel-label">Arrival · TOF</div><div class="tel-value" id="trf-arr">—</div></div>
      </div>

      <div class="action-stack">
        <button class="secondary-btn" id="btn-trf-optimal">Optimal Window</button>
        <button class="primary-btn" id="btn-trf-launch">Launch Intercept</button>
      </div>
      <div class="action-stack" style="margin-top:7px;">
        <button class="secondary-btn" id="btn-trf-chase">Chase Cam</button>
        <button class="secondary-btn" id="btn-trf-clear">Clear</button>
      </div>

      <div class="flight-box" id="trf-flight-box" style="display:none;">
        <div class="tel-label">Live 3D Intercept Telemetry</div>
        <div class="flight-bar-track"><div class="flight-bar-fill" id="trf-progress-bar" style="width:0%"></div></div>
        <div class="tel-grid" style="margin-top:6px;">
          <div class="tel-cell"><div class="tel-label">Elapsed</div><div class="tel-value" id="trf-live-day">T+0 d</div></div>
          <div class="tel-cell"><div class="tel-label">Helio Speed</div><div class="tel-value amber" id="trf-live-v">0 km/s</div></div>
        </div>
      </div>
    `;

    const selOrigin = this.container.querySelector('#trf-origin');
    const selTarget = this.container.querySelector('#trf-target');
    selOrigin.value = this.originId;
    selTarget.value = this.targetId;

    const handlePairChange = () => {
      if (selOrigin.value === selTarget.value) {
        selTarget.value = selOrigin.value === 'earth' ? 'mars' : 'earth';
      }
      this.originId = selOrigin.value;
      this.targetId = selTarget.value;
      this.recomputePorkchop(true);
    };
    selOrigin.addEventListener('change', handlePairChange);
    selTarget.addEventListener('change', handlePairChange);

    const canvas = this.container.querySelector('#porkchop-canvas');
    let dragging = false;
    const pickFromPointer = (e, previewNow) => {
      if (!this.grid) return;
      const rect = canvas.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const v = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
      this.selectedLaunchJd = this.grid.startJd + u * this.grid.launchSpanDays;
      this.selectedTofDays =
        this.grid.minTofDays + v * (this.grid.maxTofDays - this.grid.minTofDays);
      this._drawPorkchop();
      this._updateSelectedReadout(previewNow);
    };

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      pickFromPointer(e, true);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      pickFromPointer(e, true);
    });
    canvas.addEventListener('pointerup', () => {
      dragging = false;
    });

    this.container.querySelector('#btn-trf-optimal').addEventListener('click', () => {
      this.recomputePorkchop(true);
    });
    this.container.querySelector('#btn-trf-launch').addEventListener('click', () => {
      if (this.selectedLaunchJd && this.selectedTofDays) {
        this.onLaunchLambert(
          this.originId,
          this.targetId,
          this.selectedLaunchJd,
          this.selectedTofDays
        );
      }
    });
    this.container.querySelector('#btn-trf-chase').addEventListener('click', () => {
      this.onChase();
    });
    this.container.querySelector('#btn-trf-clear').addEventListener('click', () => {
      this.onClear();
      this._refs.flightBox.style.display = 'none';
    });

    this._refs = {
      selOrigin,
      selTarget,
      canvas,
      ctx: canvas.getContext('2d'),
      x0: this.container.querySelector('#pork-x0'),
      x1: this.container.querySelector('#pork-x1'),
      legend: this.container.querySelector('#porkchop-legend'),
      c3: this.container.querySelector('#trf-c3'),
      dvtot: this.container.querySelector('#trf-dvtot'),
      dv1: this.container.querySelector('#trf-dv1'),
      dv2: this.container.querySelector('#trf-dv2'),
      dep: this.container.querySelector('#trf-dep'),
      arr: this.container.querySelector('#trf-arr'),
      flightBox: this.container.querySelector('#trf-flight-box'),
      bar: this.container.querySelector('#trf-progress-bar'),
      liveDay: this.container.querySelector('#trf-live-day'),
      liveV: this.container.querySelector('#trf-live-v')
    };
  }

  setPair(originId, targetId, previewIn3D = false) {
    this.originId = originId;
    this.targetId = targetId;
    this._refs.selOrigin.value = originId;
    this._refs.selTarget.value = targetId;
    this.recomputePorkchop(previewIn3D);
  }

  recomputePorkchop(previewIn3D = false) {
    const startJd = this.getJd();
    const hohmann = computeHohmannTransfer(this.originId, this.targetId, startJd);

    // Tailor Porkchop domain cleanly to the pair's synodic period & Hohmann TOF
    const launchSpanDays = Math.max(240, Math.min(1150, Math.round(hohmann.synodicDays * 1.12)));
    const minTofDays = Math.max(45, Math.round(hohmann.tofDays * 0.45));
    const maxTofDays = Math.round(hohmann.tofDays * 1.55);

    this.grid = computePorkchopGrid(this.originId, this.targetId, startJd, {
      launchSpanDays,
      minTofDays,
      maxTofDays,
      cols: 44,
      rows: 30
    });

    if (this.grid.best) {
      this.selectedLaunchJd = this.grid.best.launchJd;
      this.selectedTofDays = this.grid.best.tofDays;
    }

    this._refs.x0.textContent = julianDateToDate(startJd).toISOString().slice(0, 7);
    this._refs.x1.textContent = julianDateToDate(startJd + launchSpanDays)
      .toISOString()
      .slice(0, 7);

    this._drawPorkchop();
    this._updateSelectedReadout(previewIn3D);
    return this.grid.best;
  }

  _drawPorkchop() {
    if (!this.grid) return;
    const { canvas, ctx } = this._refs;
    const w = canvas.width;
    const h = canvas.height;
    const { cols, rows, cells, best } = this.grid;

    const minDv = best ? best.totalDvKmS : 5.0;
    const maxDv = minDv * 2.45;
    this._refs.legend.textContent = `${minDv.toFixed(1)}–${maxDv.toFixed(0)} km/s`;

    const img = ctx.createImageData(w, h);
    const data = img.data;

    for (let py = 0; py < h; py++) {
      const v = 1 - py / Math.max(1, h - 1);
      const rFloat = v * (rows - 1);
      const r0 = Math.floor(rFloat);
      const r1 = Math.min(rows - 1, r0 + 1);
      const rf = rFloat - r0;

      for (let px = 0; px < w; px++) {
        const u = px / Math.max(1, w - 1);
        const cFloat = u * (cols - 1);
        const c0 = Math.floor(cFloat);
        const c1 = Math.min(cols - 1, c0 + 1);
        const cf = cFloat - c0;

        // Bilinear interpolation for silky smooth aerospace contour bands
        const v00 = cells[r0 * cols + c0];
        const v10 = cells[r0 * cols + c1];
        const v01 = cells[r1 * cols + c0];
        const v11 = cells[r1 * cols + c1];
        let dv =
          (v00 * (1 - cf) + v10 * cf) * (1 - rf) +
          (v01 * (1 - cf) + v11 * cf) * rf;

        const idx = (py * w + px) * 4;
        if (!Number.isFinite(dv)) {
          data[idx] = 8;
          data[idx + 1] = 12;
          data[idx + 2] = 22;
          data[idx + 3] = 255;
          continue;
        }

        const norm = Math.max(0, Math.min(1, (dv - minDv) / Math.max(0.5, maxDv - minDv)));
        let [cr, cg, cb] = dvToColor(norm);

        // Crisp subtle iso-Δv contour lines every 8% energy step!
        const contourPhase = (norm * 10) % 1;
        if (contourPhase < 0.045) {
          cr = Math.min(255, cr + 28);
          cg = Math.min(255, cg + 32);
          cb = Math.min(255, cb + 36);
        }

        data[idx] = cr;
        data[idx + 1] = cg;
        data[idx + 2] = cb;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Draw global optimal gold diamond
    if (best) {
      const bx = ((best.launchJd - this.grid.startJd) / this.grid.launchSpanDays) * w;
      const by =
        (1 - (best.tofDays - this.grid.minTofDays) / (this.grid.maxTofDays - this.grid.minTofDays)) *
        h;
      ctx.strokeStyle = '#ffcb57';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw selected crosshair
    if (this.selectedLaunchJd && this.selectedTofDays) {
      const sx = ((this.selectedLaunchJd - this.grid.startJd) / this.grid.launchSpanDays) * w;
      const sy =
        (1 -
          (this.selectedTofDays - this.grid.minTofDays) /
            (this.grid.maxTofDays - this.grid.minTofDays)) *
        h;
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _updateSelectedReadout(previewIn3D) {
    if (!this.selectedLaunchJd || !this.selectedTofDays) return;
    const plan = computeLambertTransfer(
      this.originId,
      this.targetId,
      this.selectedLaunchJd,
      this.selectedTofDays
    );
    if (!plan) return;

    this._refs.c3.textContent = `${plan.c3Km2S2.toFixed(1)} km²/s²`;
    this._refs.dvtot.textContent = `${plan.totalDvKmS.toFixed(2)} km/s`;
    this._refs.dv1.textContent = `${plan.vInfDepKmS.toFixed(2)} km/s`;
    this._refs.dv2.textContent = `${plan.vInfArrKmS.toFixed(2)} km/s`;
    this._refs.dep.textContent = plan.launchDate.toISOString().slice(0, 10);
    this._refs.arr.textContent = `${plan.arrivalDate.toISOString().slice(0, 10)} (${Math.round(plan.tofDays)}d)`;

    if (previewIn3D) {
      this.onPreviewLambert(this.originId, this.targetId, plan.launchJd, plan.tofDays);
    }
  }

  refreshMetrics() {
    if (!this.grid) {
      this.recomputePorkchop(false);
    }
  }

  updateFlight(telemetry) {
    if (!telemetry) {
      this._refs.flightBox.style.display = 'none';
      return;
    }
    this._refs.flightBox.style.display = 'block';
    this._refs.bar.style.width = `${telemetry.progressPct.toFixed(1)}%`;
    this._refs.liveDay.textContent = telemetry.arrived
      ? 'INTERCEPT!'
      : `T+${telemetry.elapsedDays.toFixed(0)} d`;
    this._refs.liveV.textContent = `${telemetry.speedKmS.toFixed(2)} km/s`;
  }
}
