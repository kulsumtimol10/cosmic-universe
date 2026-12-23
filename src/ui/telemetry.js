import { COMET_HALLEY, MISSIONS, MOONS, PLANETS, SUN_DATA } from '../astrodynamics/constants.js';

const ALL_BODIES = new Map([
  [SUN_DATA.id, { ...SUN_DATA, kind: 'star' }],
  ...PLANETS.map((p) => [p.id, { ...p, kind: 'planet' }]),
  [COMET_HALLEY.id, { ...COMET_HALLEY, kind: 'comet' }],
  ...MOONS.map((m) => [m.id, { ...m, kind: 'moon' }]),
  ...MISSIONS.map((ms) => [ms.id, { ...ms, kind: 'spacecraft' }])
]);

export class TelemetryPane {
  constructor(container, { onFocus, onCameraPreset }) {
    this.container = container;
    this.onFocus = onFocus;
    this.onCameraPreset = onCameraPreset;
    this.currentId = null;
    this.currentPreset = 'terminator';
    this._liveRefs = {};
  }

  renderFor(id, preset = 'terminator') {
    this.currentId = id;
    this.currentPreset = preset;

    if (id === 'transfer-probe') {
      this.container.innerHTML = `
        <div class="tel-header">
          <div class="tel-class">Active Interplanetary Mission</div>
          <div class="tel-name">Hohmann Transfer Probe</div>
          <p class="tel-desc">Riding a heliocentric elliptical transfer trajectory with continuous Hall-effect ion cruise telemetry.</p>
        </div>
        <div class="camera-presets">
          <button class="preset-btn ${preset === 'chase' ? 'active' : ''}" data-preset="chase">Chase Cam</button>
          <button class="preset-btn ${preset === 'terminator' ? 'active' : ''}" data-preset="terminator">Orbit Cam</button>
          <button class="preset-btn" data-preset="overview">Overview</button>
        </div>
        <div class="tel-grid">
          <div class="tel-cell"><div class="tel-label">Heliocentric Dist</div><div class="tel-value accent" data-live="rAU">—</div></div>
          <div class="tel-cell"><div class="tel-label">Orbital Speed</div><div class="tel-value amber" data-live="speed">—</div></div>
          <div class="tel-cell"><div class="tel-label">Mission Elapsed</div><div class="tel-value" data-live="met">—</div></div>
          <div class="tel-cell"><div class="tel-label">Transfer Progress</div><div class="tel-value accent" data-live="pct">—</div></div>
        </div>
      `;
      this._bindLocalEvents();
      return;
    }

    const body = ALL_BODIES.get(id) || ALL_BODIES.get('earth');
    const isPlanet = body.kind === 'planet';
    const isComet = body.kind === 'comet';
    const isSpacecraft = body.kind === 'spacecraft';
    const isMoon = body.kind === 'moon';

    // Related moons & spacecraft chips
    const childMoons = isPlanet ? MOONS.filter((m) => m.parent === body.id) : [];
    const childMissions = isPlanet ? MISSIONS.filter((m) => m.parent === body.id) : [];
    const parentBody = body.parent ? ALL_BODIES.get(body.parent) : null;

    let metricsHtml = '';
    if (isSpacecraft) {
      metricsHtml = `
        <div class="tel-cell"><div class="tel-label">Agency</div><div class="tel-value">${body.agency.split('/')[0].trim()}</div></div>
        <div class="tel-cell"><div class="tel-label">Launch Year</div><div class="tel-value accent">${body.launchYear}</div></div>
        <div class="tel-cell"><div class="tel-label">Nominal Velocity</div><div class="tel-value amber">${body.orbitalVelocityKmS} km/s</div></div>
        <div class="tel-cell"><div class="tel-label">Flight Regime</div><div class="tel-value">${body.regime.split('(')[0].trim()}</div></div>
      `;
    } else if (body.kind === 'star') {
      metricsHtml = `
        <div class="tel-cell"><div class="tel-label">Radius</div><div class="tel-value">${body.radiusKm.toLocaleString()} km</div></div>
        <div class="tel-cell"><div class="tel-label">Photosphere</div><div class="tel-value amber">${body.meanTempK} K</div></div>
        <div class="tel-cell"><div class="tel-label">Surface Gravity</div><div class="tel-value">${body.surfaceGravityMs2} m/s²</div></div>
        <div class="tel-cell"><div class="tel-label">Escape Velocity</div><div class="tel-value accent">${body.escapeVelocityKmS} km/s</div></div>
        <div class="tel-cell"><div class="tel-label">Mass</div><div class="tel-value">${body.massKg} kg</div></div>
        <div class="tel-cell"><div class="tel-label">Axial Tilt</div><div class="tel-value">${body.axialTiltDeg}°</div></div>
      `;
    } else if (isPlanet) {
      metricsHtml = `
        <div class="tel-cell"><div class="tel-label">Sun Distance</div><div class="tel-value accent" data-live="rAU">—</div></div>
        <div class="tel-cell"><div class="tel-label">Orbital Speed</div><div class="tel-value amber" data-live="speed">—</div></div>
        <div class="tel-cell"><div class="tel-label">Light Time</div><div class="tel-value" data-live="light">—</div></div>
        <div class="tel-cell"><div class="tel-label">Eccentricity</div><div class="tel-value">${body.j2000.e.toFixed(4)}</div></div>
        <div class="tel-cell"><div class="tel-label">Inclination</div><div class="tel-value">${body.j2000.I.toFixed(2)}°</div></div>
        <div class="tel-cell"><div class="tel-label">Axial Tilt</div><div class="tel-value">${body.axialTiltDeg.toFixed(2)}°</div></div>
        <div class="tel-cell"><div class="tel-label">Surface Gravity</div><div class="tel-value">${body.surfaceGravityMs2} m/s²</div></div>
        <div class="tel-cell"><div class="tel-label">Escape Velocity</div><div class="tel-value">${body.escapeVelocityKmS} km/s</div></div>
        <div class="tel-cell"><div class="tel-label">Mean Radius</div><div class="tel-value">${body.radiusKm.toLocaleString()} km</div></div>
        <div class="tel-cell"><div class="tel-label">Orbital Period</div><div class="tel-value">${body.orbitalPeriodDays.toFixed(1)} d</div></div>
      `;
    } else if (isComet) {
      metricsHtml = `
        <div class="tel-cell"><div class="tel-label">Sun Distance</div><div class="tel-value accent" data-live="rAU">—</div></div>
        <div class="tel-cell"><div class="tel-label">Helio Velocity</div><div class="tel-value amber" data-live="speed">—</div></div>
        <div class="tel-cell"><div class="tel-label">Eccentricity</div><div class="tel-value">${body.elements.e.toFixed(4)}</div></div>
        <div class="tel-cell"><div class="tel-label">Inclination</div><div class="tel-value">${body.elements.I.toFixed(2)}° (R)</div></div>
        <div class="tel-cell"><div class="tel-label">Orbital Period</div><div class="tel-value">75.3 yr</div></div>
        <div class="tel-cell"><div class="tel-label">Next Perihelion</div><div class="tel-value accent">2061-07-28</div></div>
      `;
    } else if (isMoon) {
      metricsHtml = `
        <div class="tel-cell"><div class="tel-label">Mean Radius</div><div class="tel-value">${body.radiusKm.toLocaleString()} km</div></div>
        <div class="tel-cell"><div class="tel-label">Orbit Radius</div><div class="tel-value accent">${body.orbitKm.toLocaleString()} km</div></div>
        <div class="tel-cell"><div class="tel-label">Orbital Period</div><div class="tel-value">${Math.abs(body.periodDays).toFixed(2)} d${body.periodDays < 0 ? ' (R)' : ''}</div></div>
        <div class="tel-cell"><div class="tel-label">Inclination</div><div class="tel-value">${body.inclinationDeg}°</div></div>
        <div class="tel-cell"><div class="tel-label">Surface Gravity</div><div class="tel-value">${body.surfaceGravityMs2} m/s²</div></div>
        <div class="tel-cell"><div class="tel-label">Escape Velocity</div><div class="tel-value">${body.escapeVelocityKmS} km/s</div></div>
      `;
    }

    const chips = [];
    if (parentBody) {
      chips.push(`<button class="chip-btn" data-jump="${parentBody.id}">↑ ${parentBody.name}</button>`);
    }
    for (const m of childMoons) {
      chips.push(`<button class="chip-btn" data-jump="${m.id}">${m.name}</button>`);
    }
    for (const ms of childMissions) {
      chips.push(`<button class="chip-btn" data-jump="${ms.id}">✦ ${ms.name}</button>`);
    }

    const chipsSection = chips.length
      ? `<div class="sub-section-title">${parentBody ? 'System Navigation' : 'Moons & Local Missions'}</div>
         <div class="chip-list">${chips.join('')}</div>`
      : '';

    const extraPresetBtn =
      body.id === 'earth'
        ? `<button class="preset-btn ${preset === 'aurora' ? 'active' : ''}" data-preset="aurora">Aurora Pass</button>`
        : body.id === 'saturn'
          ? `<button class="preset-btn ${preset === 'backlit' ? 'active' : ''}" data-preset="backlit">Backlit</button>`
          : `<button class="preset-btn ${preset === 'overview' ? 'active' : ''}" data-preset="overview">Top View</button>`;

    this.container.innerHTML = `
      <div class="tel-header">
        <div class="tel-class">${body.classification || body.regime}</div>
        <div class="tel-name">${body.fullName || body.name}</div>
        <p class="tel-desc">${body.description}</p>
      </div>
      <div class="camera-presets">
        <button class="preset-btn ${preset === 'terminator' ? 'active' : ''}" data-preset="terminator">Hero 3/4</button>
        <button class="preset-btn ${preset === 'daylight' ? 'active' : ''}" data-preset="daylight">Daylight</button>
        ${extraPresetBtn}
      </div>
      <div class="tel-grid">${metricsHtml}</div>
      ${chipsSection}
    `;

    this._bindLocalEvents();
  }

  _bindLocalEvents() {
    this._liveRefs = {};
    this.container.querySelectorAll('[data-live]').forEach((el) => {
      this._liveRefs[el.dataset.live] = el;
    });
    this.container.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.currentPreset = btn.dataset.preset;
        this.container.querySelectorAll('[data-preset]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        this.onCameraPreset(btn.dataset.preset);
      });
    });
    this.container.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => this.onFocus(btn.dataset.jump));
    });
  }

  updateLive(solarSystem, missionManager) {
    if (!this.currentId) return;
    if (this.currentId === 'transfer-probe') {
      const t = missionManager.transferTelemetry;
      if (!t) return;
      if (this._liveRefs.rAU) this._liveRefs.rAU.textContent = `${t.rAU.toFixed(3)} AU`;
      if (this._liveRefs.speed) this._liveRefs.speed.textContent = `${t.speedKmS.toFixed(2)} km/s`;
      if (this._liveRefs.met) this._liveRefs.met.textContent = `T+${t.elapsedDays.toFixed(1)} d`;
      if (this._liveRefs.pct) this._liveRefs.pct.textContent = `${t.progressPct.toFixed(1)}%`;
      return;
    }

    const helio = solarSystem.getHeliocentricPos(this.currentId);
    const st = helio?.state;
    if (!st) return;
    if (this._liveRefs.rAU && st.rAU > 0) {
      this._liveRefs.rAU.textContent = `${st.rAU.toFixed(4)} AU`;
    }
    if (this._liveRefs.speed && st.speedKmS > 0) {
      this._liveRefs.speed.textContent = `${st.speedKmS.toFixed(2)} km/s`;
    }
    if (this._liveRefs.light && st.lightTimeMinutes > 0) {
      this._liveRefs.light.textContent = `${st.lightTimeMinutes.toFixed(1)} min`;
    }
  }
}
