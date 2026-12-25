import { COMET_HALLEY, MISSIONS, PLANETS, SUN_DATA } from '../astrodynamics/constants.js';
import { formatUtcEpoch, julianDateToDate } from '../astrodynamics/ephemeris.js';
import { TelemetryPane } from './telemetry.js';
import { TransferPanel } from './transferPanel.js';
import { SlingshotPanel } from './slingshotPanel.js';

export const TIME_RATES = [
  { label: '1× LIVE', daysPerSec: 1 / 86400 },
  { label: '10 min/s', daysPerSec: 10 / 1440 },
  { label: '1 hr/s', daysPerSec: 1 / 24 },
  { label: '12 hr/s', daysPerSec: 0.5 },
  { label: '2 d/s', daysPerSec: 2 },
  { label: '15 d/s', daysPerSec: 15 },
  { label: '90 d/s', daysPerSec: 90 },
  { label: '1 yr/s', daysPerSec: 365.25 }
];

export const CELESTIAL_EVENTS = [
  {
    id: 'voyager2-grand-tour',
    title: 'Voyager 2 Grand Tour (1977–1989)',
    sub: 'Earth → Jupiter → Saturn → Uranus → Neptune Slingshot'
  },
  {
    id: 'earth-sat-regimes',
    title: 'Earth LEO / MEO (GPS) / GEO Belt',
    sub: 'ISS Ground Track · Hubble · 24 GPS Sats · Geostationary Ring'
  },
  {
    id: 'earth-aurora',
    title: 'ISS Polar Aurora Borealis Pass',
    sub: 'Earth Night Hemisphere · Geomagnetic Oval'
  },
  {
    id: 'halley-2061',
    title: 'Comet 1P/Halley Perihelion (2061)',
    sub: '2061-07-28 · 0.586 AU · Blazing Twin Tails'
  },
  {
    id: 'saturn-backlit',
    title: 'Saturn Cassini Backlit Rings',
    sub: 'Forward-Scattered Ice Crystals · Solar Eclipse'
  },
  {
    id: 'jupiter-eclipse',
    title: 'Jupiter + Io Solar Eclipse Transit',
    sub: 'Live Analytical Galilean Umbra Across Clouds'
  },
  {
    id: 'mars-lambert-window',
    title: 'Earth → Mars Optimal Lambert Window',
    sub: 'Solve 3D Porkchop Plot & Live Ballistic Intercept'
  }
];

export class MissionHud {
  constructor(callbacks) {
    this.cb = callbacks;
    this.drawerOpen = false;
    this.cinemaMode = false;

    this.elEpoch = document.getElementById('epoch-readout');
    this.elDrawer = document.getElementById('mission-drawer');
    this.elPlanetStrip = document.getElementById('planet-strip');
    this.elTimeRate = document.getElementById('time-rate-label');
    this.elDateInput = document.getElementById('epoch-date-input');
    this.elPlayBtn = document.getElementById('btn-play');
    this.elDrawerBtn = document.getElementById('btn-drawer');
    this.elTourBtn = document.getElementById('btn-tour');
    this.elTourToast = document.getElementById('tour-toast');

    this.telemetry = new TelemetryPane(document.getElementById('pane-telemetry'), {
      onFocus: (id) => this.cb.onFocus(id),
      onCameraPreset: (preset) => this.cb.onCameraPreset(preset)
    });

    this.transferPanel = new TransferPanel(document.getElementById('pane-transfers'), {
      getJd: () => this.cb.getJd(),
      onPreviewLambert: (o, t, lJd, tof) => this.cb.onPreviewLambert(o, t, lJd, tof),
      onLaunchLambert: (o, t, lJd, tof) => this.cb.onLaunchLambert(o, t, lJd, tof),
      onChase: () => this.cb.onChaseTransfer(),
      onClear: () => this.cb.onClearTransfer()
    });

    this.slingshotPanel = new SlingshotPanel(document.getElementById('pane-slingshots'), {
      onPreview: (sid) => this.cb.onPreviewSlingshot(sid),
      onLaunch: (sid) => this.cb.onLaunchSlingshot(sid),
      onChase: () => this.cb.onChaseTransfer(),
      onClear: () => this.cb.onClearTransfer()
    });

    this._buildPlanetStrip();
    this._buildMissionsPane();
    this._bindControls();
    this._bindKeyboard();

    // Start with drawer cleanly tucked away for maximum 95% space viewport
    this.setDrawerOpen(false);
  }

  _buildPlanetStrip() {
    const items = [
      { id: 'overview', name: 'Overview', color: '#4de8ff' },
      { id: SUN_DATA.id, name: 'Sun', color: SUN_DATA.colorHex },
      ...PLANETS.map((p) => ({ id: p.id, name: p.name, color: p.colorHex })),
      { id: COMET_HALLEY.id, name: 'Halley', color: COMET_HALLEY.colorHex }
    ];

    this.elPlanetStrip.innerHTML = items
      .map(
        (it) => `
        <button class="planet-pill" data-body="${it.id}">
          <span class="planet-dot" style="background:${it.color}"></span>
          <span>${it.name}</span>
        </button>`
      )
      .join('');

    this.elPlanetStrip.querySelectorAll('.planet-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.body;
        if (id === 'overview') {
          this.cb.onOverview();
        } else {
          this.cb.onFocus(id);
        }
      });
    });
  }

  _buildMissionsPane() {
    const pane = document.getElementById('pane-missions');
    pane.innerHTML = `
      <div class="tel-header">
        <div class="tel-class">Active Deep-Space &amp; LEO Fleet</div>
        <div class="tel-name">Aerospace Missions</div>
        <p class="tel-desc">Fly directly to active spacecraft or jump straight to curated astronomical spectacles.</p>
      </div>
      ${MISSIONS.map(
        (m) => `
        <button class="mission-card" data-mission="${m.id}">
          <div class="mission-card-top">
            <span class="mission-card-name">${m.fullName}</span>
            <span class="mission-card-year">${m.launchYear}</span>
          </div>
          <div class="mission-card-regime">${m.regime}</div>
          <div class="mission-card-desc">${m.description}</div>
        </button>`
      ).join('')}

      <div class="sub-section-title">Celestial Event Bookmarks</div>
      <div class="event-grid">
        ${CELESTIAL_EVENTS.map(
          (ev) => `
          <button class="event-btn" data-event="${ev.id}">
            <div class="event-title">${ev.title}</div>
            <div class="event-sub">${ev.sub}</div>
          </button>`
        ).join('')}
      </div>
    `;

    pane.querySelectorAll('[data-mission]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onFocus(btn.dataset.mission));
    });
    pane.querySelectorAll('[data-event]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onTriggerEvent(btn.dataset.event));
    });
  }

  _bindControls() {
    document.getElementById('btn-overview').addEventListener('click', () => this.cb.onOverview());

    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        this.cb.onScaleMode(btn.dataset.scale);
      });
    });

    const togglePill = (id, fn) => {
      const el = document.getElementById(id);
      el.addEventListener('click', () => {
        const active = fn();
        el.classList.toggle('active', active);
      });
    };

    togglePill('btn-orbits', () => this.cb.onToggleOrbits());
    togglePill('btn-labels', () => this.cb.onToggleLabels());
    togglePill('btn-missions', () => this.cb.onToggleMissions());
    togglePill('btn-sats', () => this.cb.onToggleSats());
    togglePill('btn-constellations', () => this.cb.onToggleConstellations());
    togglePill('btn-tour', () => this.cb.onToggleTour());
    togglePill('btn-audio', () => this.cb.onToggleAudio());

    document.getElementById('btn-cinema').addEventListener('click', () => this.setCinemaMode(true));
    document.getElementById('cinema-exit').addEventListener('click', () => this.setCinemaMode(false));

    this.elDrawerBtn.addEventListener('click', () => this.setDrawerOpen(!this.drawerOpen));
    document.getElementById('btn-drawer-close').addEventListener('click', () => this.setDrawerOpen(false));

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.setActiveTab(btn.dataset.tab));
    });

    document.getElementById('btn-slower').addEventListener('click', () => this.cb.onStepTimeRate(-1));
    document.getElementById('btn-faster').addEventListener('click', () => this.cb.onStepTimeRate(1));
    this.elPlayBtn.addEventListener('click', () => this.cb.onTogglePlay());
    document.getElementById('btn-live-now').addEventListener('click', () => this.cb.onResetLiveNow());

    this.elDateInput.addEventListener('change', () => {
      if (!this.elDateInput.value) return;
      const d = new Date(`${this.elDateInput.value}T12:00:00Z`);
      if (!Number.isNaN(d.getTime())) {
        this.cb.onSetDate(d);
      }
    });
  }

  _bindKeyboard() {
    const numberTargets = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      const k = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        this.cb.onTogglePlay();
      } else if (k === 'h') {
        this.setCinemaMode(!this.cinemaMode);
      } else if (k === 'o') {
        document.getElementById('btn-orbits').click();
      } else if (k === 'l') {
        document.getElementById('btn-labels').click();
      } else if (k === 'm') {
        document.getElementById('btn-missions').click();
      } else if (k === 's') {
        document.getElementById('btn-sats').click();
      } else if (k === 'c') {
        document.getElementById('btn-constellations').click();
      } else if (k === 'g') {
        document.getElementById('btn-tour').click();
      } else if (k === 't') {
        this.setDrawerOpen(true);
        this.setActiveTab('transfers');
      } else if (k === '0') {
        this.cb.onOverview();
      } else if (k >= '1' && k <= '9') {
        this.cb.onFocus(numberTargets[Number(k)]);
      }
    });
  }

  setDrawerOpen(open) {
    this.drawerOpen = open;
    this.elDrawer.classList.toggle('collapsed', !open);
  }

  setActiveTab(tab) {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === `pane-${tab}`));
    if (tab === 'transfers') {
      this.transferPanel.refreshMetrics();
    }
  }

  setCinemaMode(enabled) {
    this.cinemaMode = enabled;
    document.body.classList.toggle('cinema-mode', enabled);
  }

  setTourUI(active, caption = '') {
    this.elTourBtn.classList.toggle('active', active);
    if (active && caption) {
      this.elTourToast.textContent = caption;
      this.elTourToast.classList.add('visible');
    } else {
      this.elTourToast.classList.remove('visible');
    }
  }

  setScaleModeUI(mode) {
    document.querySelectorAll('.seg-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.scale === mode)
    );
  }

  setActiveFocus(id, preset = 'terminator', isOverview = false) {
    const pillId = isOverview ? 'overview' : id;
    this.elPlanetStrip.querySelectorAll('.planet-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.body === pillId);
    });
    this.telemetry.renderFor(id, preset);
  }

  updateTimeControls(jd, paused, rateIndex) {
    this.elEpoch.textContent = formatUtcEpoch(jd);
    this.elPlayBtn.textContent = paused ? '▶' : '❚❚';
    this.elTimeRate.textContent = paused ? 'PAUSED' : TIME_RATES[rateIndex].label;

    const isoDate = julianDateToDate(jd).toISOString().slice(0, 10);
    if (document.activeElement !== this.elDateInput && this.elDateInput.value !== isoDate) {
      this.elDateInput.value = isoDate;
    }
  }

  updateLiveReadouts(solarSystem, missionManager) {
    this.telemetry.updateLive(solarSystem, missionManager);
    if (missionManager.transferPlan?.mode === 'gravity-assist') {
      this.slingshotPanel.updateFlight(missionManager.transferTelemetry, missionManager.transferPlan);
      this.transferPanel.updateFlight(null);
    } else {
      this.transferPanel.updateFlight(missionManager.transferTelemetry);
      this.slingshotPanel.updateFlight(null, null);
    }
  }
}
