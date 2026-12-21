import { PLANETS } from '../astrodynamics/constants.js';
import { computeHohmannTransfer } from '../astrodynamics/transfers.js';

export class TransferPanel {
  constructor(container, { getJd, onPreview, onLaunch, onChase, onClear }) {
    this.container = container;
    this.getJd = getJd;
    this.onPreview = onPreview;
    this.onLaunch = onLaunch;
    this.onChase = onChase;
    this.onClear = onClear;

    this.originId = 'earth';
    this.targetId = 'mars';
    this._refs = {};

    this._renderSkeleton();
    this.refreshMetrics();
  }

  _renderSkeleton() {
    const opts = PLANETS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
    this.container.innerHTML = `
      <div class="tel-header">
        <div class="tel-class">Astrodynamics Mission Planner</div>
        <div class="tel-name">Hohmann Transfer</div>
        <p class="tel-desc">Compute minimum-energy heliocentric transfer ellipses, burn Δv budgets, synodic launch windows, and launch an interactive probe.</p>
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

      <div class="tel-grid">
        <div class="tel-cell"><div class="tel-label">Departure Δv₁</div><div class="tel-value accent" id="trf-dv1">—</div></div>
        <div class="tel-cell"><div class="tel-label">Capture Δv₂</div><div class="tel-value accent" id="trf-dv2">—</div></div>
        <div class="tel-cell"><div class="tel-label">Total Δv</div><div class="tel-value amber" id="trf-dvtot">—</div></div>
        <div class="tel-cell"><div class="tel-label">Time of Flight</div><div class="tel-value" id="trf-tof">—</div></div>
        <div class="tel-cell"><div class="tel-label">Req. Phase Angle</div><div class="tel-value" id="trf-phase">—</div></div>
        <div class="tel-cell"><div class="tel-label">Next Launch Window</div><div class="tel-value" id="trf-win">—</div></div>
      </div>

      <div class="action-stack">
        <button class="secondary-btn" id="btn-trf-preview">Preview Orbit</button>
        <button class="primary-btn" id="btn-trf-launch">Launch Probe</button>
      </div>
      <div class="action-stack" style="margin-top:7px;">
        <button class="secondary-btn" id="btn-trf-chase">Chase Cam</button>
        <button class="secondary-btn" id="btn-trf-clear">Clear</button>
      </div>

      <div class="flight-box" id="trf-flight-box" style="display:none;">
        <div class="tel-label">In-Flight Probe Telemetry</div>
        <div class="flight-bar-track"><div class="flight-bar-fill" id="trf-progress-bar" style="width:0%"></div></div>
        <div class="tel-grid" style="margin-top:6px;">
          <div class="tel-cell"><div class="tel-label">Elapsed</div><div class="tel-value" id="trf-live-day">T+0 d</div></div>
          <div class="tel-cell"><div class="tel-label">Velocity</div><div class="tel-value amber" id="trf-live-v">0 km/s</div></div>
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
      this.refreshMetrics();
    };
    selOrigin.addEventListener('change', handlePairChange);
    selTarget.addEventListener('change', handlePairChange);

    this.container.querySelector('#btn-trf-preview').addEventListener('click', () => {
      this.onPreview(this.originId, this.targetId);
    });
    this.container.querySelector('#btn-trf-launch').addEventListener('click', () => {
      this.onLaunch(this.originId, this.targetId);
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
      dv1: this.container.querySelector('#trf-dv1'),
      dv2: this.container.querySelector('#trf-dv2'),
      dvtot: this.container.querySelector('#trf-dvtot'),
      tof: this.container.querySelector('#trf-tof'),
      phase: this.container.querySelector('#trf-phase'),
      win: this.container.querySelector('#trf-win'),
      flightBox: this.container.querySelector('#trf-flight-box'),
      bar: this.container.querySelector('#trf-progress-bar'),
      liveDay: this.container.querySelector('#trf-live-day'),
      liveV: this.container.querySelector('#trf-live-v')
    };
  }

  setPair(originId, targetId) {
    this.originId = originId;
    this.targetId = targetId;
    this._refs.selOrigin.value = originId;
    this._refs.selTarget.value = targetId;
    this.refreshMetrics();
  }

  refreshMetrics() {
    try {
      const t = computeHohmannTransfer(this.originId, this.targetId, this.getJd());
      this._refs.dv1.textContent = `${t.dv1KmS.toFixed(2)} km/s`;
      this._refs.dv2.textContent = `${t.dv2KmS.toFixed(2)} km/s`;
      this._refs.dvtot.textContent = `${t.totalDvKmS.toFixed(2)} km/s`;
      this._refs.tof.textContent =
        t.tofDays >= 500
          ? `${(t.tofDays / 365.25).toFixed(2)} yr`
          : `${Math.round(t.tofDays)} days`;
      this._refs.phase.textContent = `${t.requiredPhaseDeg.toFixed(1)}°`;
      this._refs.win.textContent = t.nextWindowDate.toISOString().slice(0, 10);
    } catch {
      // ignore invalid pair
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
      ? 'ARRIVED'
      : `T+${telemetry.elapsedDays.toFixed(0)} d`;
    this._refs.liveV.textContent = `${telemetry.speedKmS.toFixed(2)} km/s`;
  }
}
