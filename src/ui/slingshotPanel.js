import {
  GRAVITY_ASSIST_PRESETS,
  solveGravityAssistMission
} from '../astrodynamics/gravityAssist.js';
import { drawVelocityProfileChart } from './missionChart.js';

export class SlingshotPanel {
  constructor(container, { onPreview, onLaunch, onChase, onClear }) {
    this.container = container;
    this.onPreview = onPreview;
    this.onLaunch = onLaunch;
    this.onChase = onChase;
    this.onClear = onClear;

    this.selectedId = GRAVITY_ASSIST_PRESETS[0].id;
    this.currentMission = null;
    this._refs = {};

    this._renderSkeleton();
    this.selectMission(this.selectedId, false);
  }

  _renderSkeleton() {
    this.container.innerHTML = `
      <div class="tel-header">
        <div class="tel-class">Multi-Leg Gravity Assist Astrodynamics</div>
        <div class="tel-name">Slingshot Missions</div>
        <p class="tel-desc">Chain real J2000 3D Lambert legs across planetary encounters to harness free orbital energy and surpass Solar System escape velocity.</p>
      </div>

      <div class="slingshot-selector" id="slingshot-selector">
        ${GRAVITY_ASSIST_PRESETS.map(
          (p) => `
          <button class="slingshot-opt" data-sid="${p.id}">
            <div class="slingshot-opt-name">${p.shortName}</div>
            <div class="slingshot-opt-tag">${p.tagline}</div>
          </button>`
        ).join('')}
      </div>

      <div class="porkchop-wrap" style="margin-top:10px;">
        <div class="porkchop-header">
          <span class="porkchop-title">HELIOCENTRIC VELOCITY PROFILE</span>
          <span class="porkchop-legend" id="slingshot-badge">MULTI-LEG</span>
        </div>
        <canvas id="slingshot-chart" width="276" height="118"></canvas>
      </div>

      <div class="tel-grid" id="slingshot-summary"></div>
      <div class="sub-section-title">Planetary Gravity Assists</div>
      <div id="slingshot-flybys" class="flyby-list"></div>

      <div class="action-stack">
        <button class="primary-btn" id="btn-sling-launch">Fly Mission</button>
        <button class="secondary-btn" id="btn-sling-chase">Chase Cam</button>
        <button class="secondary-btn" id="btn-sling-clear">Clear</button>
      </div>

      <div class="flight-box" id="sling-flight-box" style="display:none;">
        <div class="porkchop-header" style="margin-bottom:4px;">
          <span class="tel-label" id="sling-leg-label">IN FLIGHT</span>
          <span class="porkchop-legend" id="sling-esc-badge">BOUND</span>
        </div>
        <div class="flight-bar-track"><div class="flight-bar-fill" id="sling-progress-bar" style="width:0%"></div></div>
        <div class="tel-grid" style="margin-top:6px;">
          <div class="tel-cell"><div class="tel-label">Helio Speed</div><div class="tel-value accent" id="sling-live-v">—</div></div>
          <div class="tel-cell"><div class="tel-label">Sun Distance</div><div class="tel-value amber" id="sling-live-r">—</div></div>
        </div>
      </div>
    `;

    this.container.querySelectorAll('[data-sid]').forEach((btn) => {
      btn.addEventListener('click', () => this.selectMission(btn.dataset.sid, true));
    });

    this.container.querySelector('#btn-sling-launch').addEventListener('click', () => {
      this.onLaunch(this.selectedId);
    });
    this.container.querySelector('#btn-sling-chase').addEventListener('click', () => {
      this.onChase();
    });
    this.container.querySelector('#btn-sling-clear').addEventListener('click', () => {
      this.onClear();
      this._refs.flightBox.style.display = 'none';
    });

    this._refs = {
      chart: this.container.querySelector('#slingshot-chart'),
      badge: this.container.querySelector('#slingshot-badge'),
      summary: this.container.querySelector('#slingshot-summary'),
      flybys: this.container.querySelector('#slingshot-flybys'),
      flightBox: this.container.querySelector('#sling-flight-box'),
      legLabel: this.container.querySelector('#sling-leg-label'),
      escBadge: this.container.querySelector('#sling-esc-badge'),
      bar: this.container.querySelector('#sling-progress-bar'),
      liveV: this.container.querySelector('#sling-live-v'),
      liveR: this.container.querySelector('#sling-live-r')
    };
  }

  selectMission(presetId, previewIn3D = false) {
    const preset =
      GRAVITY_ASSIST_PRESETS.find((p) => p.id === presetId) || GRAVITY_ASSIST_PRESETS[0];
    this.selectedId = preset.id;

    this.container.querySelectorAll('[data-sid]').forEach((b) =>
      b.classList.toggle('active', b.dataset.sid === preset.id)
    );

    const mission = solveGravityAssistMission(preset);
    this.currentMission = mission;

    const years = (mission.totalTofDays / 365.25).toFixed(1);
    this._refs.badge.textContent = `${mission.legs.length} LEGS · ${years} YR`;

    this._refs.summary.innerHTML = `
      <div class="tel-cell"><div class="tel-label">Launch C₃</div><div class="tel-value accent">${mission.launchC3Km2S2.toFixed(1)} km²/s²</div></div>
      <div class="tel-cell"><div class="tel-label">Total Assist Δv</div><div class="tel-value amber">+${mission.totalAssistKickKmS.toFixed(1)} km/s</div></div>
      <div class="tel-cell"><div class="tel-label">Launch Date</div><div class="tel-value">${preset.waypoints[0].date}</div></div>
      <div class="tel-cell"><div class="tel-label">Final Encounter</div><div class="tel-value">${preset.waypoints[preset.waypoints.length - 1].date}</div></div>
    `;

    this._refs.flybys.innerHTML = mission.flybys
      .map(
        (fb) => `
        <div class="flyby-row">
          <div class="flyby-head">
            <span class="flyby-planet">${fb.planetName} Flyby</span>
            <span class="flyby-date">${fb.date}</span>
          </div>
          <div class="flyby-metrics">
            <span>Bend δ: <b>${fb.turningAngleDeg.toFixed(1)}°</b></span>
            <span>Kick: <b class="amber">+${fb.assistKickKmS.toFixed(1)} km/s</b></span>
            <span>ΔV_sun: <b class="accent">${fb.helioSpeedGainKmS >= 0 ? '+' : ''}${fb.helioSpeedGainKmS.toFixed(1)}</b></span>
          </div>
        </div>`
      )
      .join('');

    drawVelocityProfileChart(this._refs.chart, mission, null);

    if (previewIn3D) {
      this.onPreview(preset.id);
    }
    return mission;
  }

  updateFlight(telemetry, activeMission) {
    if (!telemetry || !activeMission || activeMission.mode !== 'gravity-assist') {
      this._refs.flightBox.style.display = 'none';
      return;
    }
    if (this.currentMission?.id !== activeMission.id) {
      this.selectMission(activeMission.id, false);
    }
    this._refs.flightBox.style.display = 'block';
    this._refs.legLabel.textContent = `LEG ${telemetry.legIndex + 1}/${activeMission.legs.length} · ${telemetry.legLabel}`;
    this._refs.escBadge.textContent = telemetry.aboveEscape ? 'SOLAR ESCAPE' : 'HELIOCENTRIC';
    this._refs.escBadge.style.color = telemetry.aboveEscape ? '#3ef0a5' : '#ffbe5c';
    this._refs.bar.style.width = `${telemetry.progressPct.toFixed(1)}%`;
    this._refs.liveV.textContent = `${telemetry.speedKmS.toFixed(2)} km/s`;
    this._refs.liveR.textContent = `${telemetry.rAU.toFixed(2)} AU`;

    drawVelocityProfileChart(this._refs.chart, activeMission, telemetry.elapsedDays);
  }
}
