import * as THREE from 'three';
import { dateToJulianDate } from './astrodynamics/ephemeris.js';
import { CosmosRenderer } from './engine/renderer.js';
import { StarSky } from './engine/starSky.js';
import { ConstellationOverlay } from './engine/constellations.js';
import { SolarLensFlare } from './engine/lensFlare.js';
import { SolarSystem } from './engine/solarSystem.js';
import { CameraRig } from './engine/cameraRig.js';
import { MissionManager } from './missions/missionManager.js';
import { EarthSatellitesLayer } from './missions/earthSatellites.js';
import { LabelOverlay } from './ui/labels.js';
import { MissionHud, TIME_RATES } from './ui/hud.js';
import { SpaceSynth } from './audio/spaceSynth.js';

const canvas = document.getElementById('cosmos-canvas');
const labelsLayer = document.getElementById('labels-layer');
const bootOverlay = document.getElementById('boot-overlay');
const bootStatus = document.getElementById('boot-status');
const bootBar = document.getElementById('boot-bar');

// Deep-link URL parameters:
// ?view=earth|saturn|mars|jupiter|pluto|halley|sun|overview|iss|jwst|parker|voyager1
// &preset=terminator|daylight|aurora|backlit|overview
// &date=2061-07-28 &scale=explorer|true &hud=0|1 &drawer=1 &constellations=1 &lambert=earth-mars
const params = new URLSearchParams(window.location.search);
const initialView = (params.get('view') || 'earth').toLowerCase();
const initialPreset = params.get('preset') || '';
const initialDateParam = params.get('date') || '';
const initialScale = params.get('scale') === 'true' ? 'true' : 'explorer';
const initialHudHidden = params.get('hud') === '0';
const initialDrawerOpen = params.get('drawer') === '1';
const initialConstellations = params.get('constellations') === '1';
const initialSats = params.get('sats') === '1';
const initialSlingshot = params.get('slingshot') || '';
const initialLambert = params.get('lambert') || params.get('transfer') || '';

// Asset loading manager driving the telemetry boot bar
const loadingManager = new THREE.LoadingManager();
let bootDismissed = false;
const dismissBoot = () => {
  if (bootDismissed) return;
  bootDismissed = true;
  bootBar.style.width = '100%';
  bootOverlay.classList.add('hidden');
};
loadingManager.onProgress = (url, loaded, total) => {
  const pct = Math.round((loaded / Math.max(total, 1)) * 100);
  bootBar.style.width = `${Math.max(12, pct)}%`;
  const shortName = url.split('/').pop();
  bootStatus.textContent = `Streaming NASA 2K imagery · ${shortName} (${pct}%)`;
};
loadingManager.onLoad = () => {
  setTimeout(dismissBoot, 180);
};
setTimeout(dismissBoot, 4500);

const textureLoader = new THREE.TextureLoader(loadingManager);

// Core engine components
const engine = new CosmosRenderer(canvas);
const starSky = new StarSky(engine.scene, textureLoader);
const constellations = new ConstellationOverlay(engine.scene);
const lensFlare = new SolarLensFlare();
const solarSystem = new SolarSystem(engine.scene, textureLoader, engine.getMaxAnisotropy());
const missionManager = new MissionManager(engine.scene);
const earthSats = new EarthSatellitesLayer(engine.scene);
const cameraRig = new CameraRig(engine.camera, canvas);
const synth = new SpaceSynth();

// Simulation state
let simJd = initialDateParam
  ? dateToJulianDate(new Date(`${initialDateParam}T12:00:00Z`))
  : dateToJulianDate(new Date());
let paused = false;
let rateIndex = 2; // default 1 hr/s so Earth & clouds glide gently alive
let scaleMode = initialScale;
let focusId = initialView === 'overview' ? 'sun' : initialView;
let isOverview = initialView === 'overview';
let showMissions = true;
let showLabels = true;

// Guided Cinematic Aerospace Odyssey Tour
const TOUR_STOPS = [
  { id: 'earth', preset: 'terminator', caption: 'EARTH // NASA Blue Marble · Rayleigh Scattering · ISS in 51.6° LEO' },
  { id: 'earth', preset: 'aurora', caption: 'AURORA BOREALIS // Night-Side Geomagnetic Oval & Black Marble City Lights' },
  { id: 'mars', preset: 'terminator', caption: 'MARS // Valles Marineris · Thin Dusty Atmosphere · Phobos' },
  { id: 'jupiter', preset: 'terminator', caption: 'JUPITER // Oblate Cloud Bands & Analytical Io Solar Eclipse Transit' },
  { id: 'saturn', preset: 'backlit', caption: 'SATURN // Cassini Forward-Scattered Ice Rings & Hexagonal Polar Vortex' },
  { id: 'halley', preset: 'terminator', date: '2061-07-28', caption: 'COMET 1P/HALLEY // 2061 Perihelion (0.586 AU) · Anti-Solar Ion & Dust Tails' },
  { id: 'jwst', preset: 'terminator', date: 'now', caption: 'JWST // Sun–Earth L2 Halo Orbit · 18-Segment Gold Primary Mirror' }
];
let tourActive = false;
let tourIndex = 0;
let tourTimer = 0;

function stopTour() {
  if (!tourActive) return;
  tourActive = false;
  hud.setTourUI(false);
}

function advanceTour(idx) {
  tourIndex = idx % TOUR_STOPS.length;
  tourTimer = 0;
  const stop = TOUR_STOPS[tourIndex];
  if (stop.date === 'now') {
    simJd = dateToJulianDate(new Date());
  } else if (stop.date) {
    simJd = dateToJulianDate(new Date(`${stop.date}T12:00:00Z`));
  }
  solarSystem.computeHeliocentricPositions(simJd);
  missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);
  focusOnBody(stop.id, stop.preset, false, true);
  hud.setTourUI(true, `ODYSSEY ${tourIndex + 1}/${TOUR_STOPS.length} · ${stop.caption}`);
}

function getFocusHelioPos(id) {
  return missionManager.getHeliocentricPos(id) || solarSystem.getHeliocentricPos(id);
}

function focusOnBody(id, preset = 'terminator', openInspector = false, fromTour = false) {
  if (!fromTour) stopTour();
  focusId = id;
  isOverview = false;
  solarSystem.setSelectedId(id);
  const pos = getFocusHelioPos(id);
  cameraRig.focusOn(id, pos, preset, 1.45);
  hud.setActiveFocus(id, preset, false);
  if (openInspector) {
    hud.setDrawerOpen(true);
    hud.setActiveTab('telemetry');
  }
  synth.playWarpChime();
}

function goToOverview(preset = 'overview') {
  stopTour();
  focusId = 'sun';
  isOverview = true;
  solarSystem.setSelectedId('sun');
  const pos = solarSystem.getHeliocentricPos('sun');
  cameraRig.focusOn('sun', pos, preset, 1.45);
  hud.setActiveFocus('sun', preset, true);
  synth.playWarpChime();
}

function triggerCelestialEvent(eventId) {
  stopTour();
  if (eventId === 'voyager2-grand-tour') {
    const mission = missionManager.launchGravityAssist('voyager2-grand-tour', scaleMode);
    simJd = mission.startJd;
    paused = false;
    if (!showMissions) {
      showMissions = true;
      missionManager.setVisible(true);
      document.getElementById('btn-missions').classList.add('active');
    }
    hud.slingshotPanel.selectMission('voyager2-grand-tour', false);
    goToOverview('grandtour');
    hud.setDrawerOpen(true);
    hud.setActiveTab('slingshots');
  } else if (eventId === 'earth-sat-regimes') {
    missionManager.clearTransfer();
    earthSats.setEnabled(true);
    document.getElementById('btn-sats').classList.add('active');
    focusOnBody('earth', 'terminator', true);
    // Pull back slightly to showcase LEO + GPS MEO + GEO ring clearly
    const earthPos = solarSystem.getHeliocentricPos('earth');
    cameraRig.focusOn('earth', { ...earthPos, radius: earthPos.radius * 1.9 }, 'terminator', 1.25);
  } else if (eventId === 'earth-aurora') {
    missionManager.clearTransfer();
    simJd = dateToJulianDate(new Date());
    solarSystem.computeHeliocentricPositions(simJd);
    missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);
    focusOnBody('earth', 'aurora', false);
  } else if (eventId === 'halley-2061') {
    missionManager.clearTransfer();
    simJd = dateToJulianDate(new Date('2061-07-28T12:00:00Z'));
    solarSystem.computeHeliocentricPositions(simJd);
    missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);
    focusOnBody('halley', 'terminator', true);
  } else if (eventId === 'saturn-backlit') {
    missionManager.clearTransfer();
    focusOnBody('saturn', 'backlit', false);
  } else if (eventId === 'jupiter-eclipse') {
    missionManager.clearTransfer();
    focusOnBody('jupiter', 'terminator', true);
  } else if (eventId === 'mars-lambert-window') {
    hud.setDrawerOpen(true);
    hud.setActiveTab('transfers');
    hud.transferPanel.setPair('earth', 'mars', true);
    if (hud.transferPanel.grid?.best) {
      const b = hud.transferPanel.grid.best;
      missionManager.launchLambertIntercept('earth', 'mars', b.launchJd, b.tofDays, scaleMode);
      goToOverview();
      hud.setDrawerOpen(true);
      hud.setActiveTab('transfers');
    }
  }
}

const labels = new LabelOverlay(labelsLayer, (id) => focusOnBody(id, 'terminator', true));

const hud = new MissionHud({
  getJd: () => simJd,
  onFocus: (id) => focusOnBody(id, 'terminator', true),
  onOverview: () => goToOverview(),
  onCameraPreset: (preset) => {
    stopTour();
    const pos = getFocusHelioPos(focusId);
    cameraRig.focusOn(focusId, pos, preset, 0.95);
  },
  onScaleMode: (mode) => {
    scaleMode = mode;
    solarSystem.setScaleMode(mode, simJd);
    missionManager.onScaleModeChanged(mode);
    solarSystem.computeHeliocentricPositions(simJd);
    missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);
    cameraRig.snapTo(focusId, getFocusHelioPos(focusId), isOverview ? 'overview' : cameraRig.cameraPreset);
  },
  onToggleOrbits: () => {
    const next = !solarSystem.showOrbits;
    solarSystem.setShowOrbits(next);
    return next;
  },
  onToggleLabels: () => {
    showLabels = !showLabels;
    labels.setVisible(showLabels);
    return showLabels;
  },
  onToggleMissions: () => {
    showMissions = !showMissions;
    missionManager.setVisible(showMissions);
    return showMissions;
  },
  onToggleSats: () => {
    const next = !earthSats.enabled;
    earthSats.setEnabled(next);
    if (next && focusId !== 'earth' && focusId !== 'iss' && focusId !== 'hubble') {
      focusOnBody('earth', 'terminator', false);
    }
    return next;
  },
  onPreviewSlingshot: (sid) => {
    stopTour();
    const m = missionManager.planGravityAssist(sid, scaleMode);
    simJd = m.startJd;
    if (!showMissions) {
      showMissions = true;
      missionManager.setVisible(true);
      document.getElementById('btn-missions').classList.add('active');
    }
    goToOverview(sid === 'voyager2-grand-tour' ? 'grandtour' : 'overview');
    hud.setDrawerOpen(true);
    hud.setActiveTab('slingshots');
  },
  onLaunchSlingshot: (sid) => {
    stopTour();
    const m = missionManager.launchGravityAssist(sid, scaleMode);
    simJd = m.startJd;
    paused = false;
    if (!showMissions) {
      showMissions = true;
      missionManager.setVisible(true);
      document.getElementById('btn-missions').classList.add('active');
    }
    goToOverview(sid === 'voyager2-grand-tour' ? 'grandtour' : 'overview');
    hud.setDrawerOpen(true);
    hud.setActiveTab('slingshots');
  },
  onToggleConstellations: () => {
    const next = !constellations.visible;
    constellations.setVisible(next);
    return next;
  },
  onToggleTour: () => {
    if (tourActive) {
      stopTour();
      return false;
    }
    tourActive = true;
    advanceTour(0);
    return true;
  },
  onTriggerEvent: (eventId) => triggerCelestialEvent(eventId),
  onToggleAudio: () => synth.toggle(),
  onStepTimeRate: (delta) => {
    paused = false;
    rateIndex = Math.max(0, Math.min(TIME_RATES.length - 1, rateIndex + delta));
    hud.updateTimeControls(simJd, paused, rateIndex);
  },
  onTogglePlay: () => {
    paused = !paused;
    hud.updateTimeControls(simJd, paused, rateIndex);
  },
  onResetLiveNow: () => {
    missionManager.clearTransfer();
    simJd = dateToJulianDate(new Date());
    paused = false;
    rateIndex = 0; // 1x real time
    hud.updateTimeControls(simJd, paused, rateIndex);
    hud.transferPanel.recomputePorkchop(false);
  },
  onSetDate: (date) => {
    missionManager.clearTransfer();
    simJd = dateToJulianDate(date);
    hud.updateTimeControls(simJd, paused, rateIndex);
    hud.transferPanel.recomputePorkchop(false);
  },
  onPreviewLambert: (originId, targetId, launchJd, tofDays) => {
    stopTour();
    simJd = launchJd;
    missionManager.transferActive = false;
    missionManager.transferProbe.visible = false;
    missionManager.planLambertTransfer(originId, targetId, launchJd, tofDays, scaleMode);
    if (!showMissions) {
      showMissions = true;
      missionManager.setVisible(true);
      document.getElementById('btn-missions').classList.add('active');
    }
    goToOverview();
    hud.setDrawerOpen(true);
    hud.setActiveTab('transfers');
  },
  onLaunchLambert: (originId, targetId, launchJd, tofDays) => {
    stopTour();
    simJd = launchJd;
    paused = false;
    missionManager.launchLambertIntercept(originId, targetId, launchJd, tofDays, scaleMode);
    if (!showMissions) {
      showMissions = true;
      missionManager.setVisible(true);
      document.getElementById('btn-missions').classList.add('active');
    }
    goToOverview();
    hud.setDrawerOpen(true);
    hud.setActiveTab('transfers');
  },
  onChaseTransfer: () => {
    if (!missionManager.transferActive) return;
    focusOnBody('transfer-probe', 'chase', true);
  },
  onClearTransfer: () => {
    missionManager.clearTransfer();
    if (focusId === 'transfer-probe') {
      goToOverview();
    }
  }
});

// Raycast click-to-focus on planets, moons, comet, and spacecraft
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

canvas.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
  if (tourActive) stopTour();
});
canvas.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (dist > 6) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, engine.camera);

  const targets = showMissions
    ? [...solarSystem.pickableMeshes, ...missionManager.pickableMeshes]
    : solarSystem.pickableMeshes;
  const hits = raycaster.intersectObjects(targets, false);
  if (hits.length > 0 && hits[0].object.userData.bodyId) {
    focusOnBody(hits[0].object.userData.bodyId, 'terminator', true);
  }
});

// Apply initial scale, constellations, deep-link Lambert intercept, and HUD state
if (scaleMode === 'true') {
  solarSystem.setScaleMode('true', simJd);
  missionManager.onScaleModeChanged('true');
  hud.setScaleModeUI('true');
}
if (initialConstellations) {
  constellations.setVisible(true);
  document.getElementById('btn-constellations').classList.add('active');
}
if (initialSats) {
  earthSats.setEnabled(true);
  document.getElementById('btn-sats').classList.add('active');
}

solarSystem.computeHeliocentricPositions(simJd);
missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);

if (initialSlingshot) {
  try {
    hud.slingshotPanel.selectMission(initialSlingshot, false);
    missionManager.launchGravityAssist(initialSlingshot, scaleMode);
    missionManager.transferProgress = 0.52;
    simJd = missionManager.getSynchronizedInterceptJd();
    solarSystem.computeHeliocentricPositions(simJd);
    missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);
  } catch {
    // ignore invalid query
  }
} else if (initialLambert.includes('-')) {
  const [orig, tgt] = initialLambert.split('-');
  try {
    hud.transferPanel.setPair(orig, tgt, false);
    const best = hud.transferPanel.grid?.best;
    if (best) {
      missionManager.launchLambertIntercept(orig, tgt, best.launchJd, best.tofDays, scaleMode);
      missionManager.transferProgress = 0.45;
      simJd = missionManager.getSynchronizedInterceptJd();
      solarSystem.computeHeliocentricPositions(simJd);
      missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);
    }
  } catch {
    // ignore invalid query pair
  }
}

const initPreset =
  initialPreset ||
  (initialSlingshot === 'voyager2-grand-tour' && isOverview
    ? 'grandtour'
    : isOverview
      ? 'overview'
      : 'terminator');
solarSystem.setSelectedId(focusId);
const initTargetPos = getFocusHelioPos(focusId);
cameraRig.snapTo(
  focusId,
  initialSats && focusId === 'earth'
    ? { ...initTargetPos, radius: initTargetPos.radius * 1.9 }
    : initTargetPos,
  initPreset
);
hud.setActiveFocus(focusId, initPreset, isOverview);
hud.updateTimeControls(simJd, paused, rateIndex);

if (initialDrawerOpen) {
  hud.setDrawerOpen(true);
  if (initialSlingshot) hud.setActiveTab('slingshots');
  else if (initialLambert) hud.setActiveTab('transfers');
}
if (initialHudHidden) {
  hud.setCinemaMode(true);
  const exitBtn = document.getElementById('cinema-exit');
  if (exitBtn) exitBtn.style.display = 'none';
}

// Main simulation & rendering loop
let lastTs = null;
let elapsedSec = 0;
let uiTickAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  if (lastTs === null) lastTs = now;
  const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
  lastTs = now;
  elapsedSec += dt;

  // Guided Tour timer
  if (tourActive) {
    tourTimer += dt;
    if (tourTimer >= 8.5) {
      advanceTour(tourIndex + 1);
    }
  }

  // Synchronize J2000 clock in exact Keplerian lockstep during active 3D Lambert intercept!
  const syncedJd = missionManager.getSynchronizedInterceptJd();
  if (syncedJd !== null && !paused) {
    simJd = syncedJd;
  } else if (!paused) {
    simJd += dt * TIME_RATES[rateIndex].daysPerSec;
  }

  // 1. Float64 heliocentric ephemeris & missions
  solarSystem.computeHeliocentricPositions(simJd);
  missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, paused ? 0 : dt);

  // 2. Floating-origin camera update
  const targetHelio = getFocusHelioPos(focusId);
  const origin = cameraRig.update(targetHelio, dt);

  // 3. Apply floating-origin world shifts & shader uniforms
  const sunWorldPos = solarSystem.applyFloatingOrigin(origin, simJd, elapsedSec);
  solarSystem.updateOrbitFade(engine.camera.position, focusId, hud.cinemaMode);
  missionManager.applyFloatingOrigin(origin, sunWorldPos, elapsedSec, focusId, hud.cinemaMode);
  earthSats.update(
    solarSystem.getHeliocentricPos('earth'),
    missionManager.getHeliocentricPos('iss'),
    origin,
    simJd,
    scaleMode,
    focusId,
    hud.cinemaMode
  );
  starSky.update(engine.camera, sunWorldPos);
  constellations.update(engine.camera);
  lensFlare.update(engine.camera, sunWorldPos, targetHelio.radius, focusId, dt);

  // 4. HDR Render + selective UnrealBloom + ACES Filmic tone mapping
  engine.render();

  // 5. Projected 3D target reticles & throttled telemetry DOM updates
  labels.update(engine.camera, origin, solarSystem, missionManager, focusId, showMissions);

  uiTickAccum += dt;
  if (uiTickAccum >= 0.12) {
    uiTickAccum = 0;
    hud.updateTimeControls(simJd, paused, rateIndex);
    hud.updateLiveReadouts(solarSystem, missionManager);
  }
}

requestAnimationFrame(animate);
