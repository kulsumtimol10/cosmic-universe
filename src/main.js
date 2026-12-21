import * as THREE from 'three';
import { dateToJulianDate } from './astrodynamics/ephemeris.js';
import { CosmosRenderer } from './engine/renderer.js';
import { StarSky } from './engine/starSky.js';
import { SolarSystem } from './engine/solarSystem.js';
import { CameraRig } from './engine/cameraRig.js';
import { MissionManager } from './missions/missionManager.js';
import { LabelOverlay } from './ui/labels.js';
import { MissionHud, TIME_RATES } from './ui/hud.js';
import { SpaceSynth } from './audio/spaceSynth.js';

const canvas = document.getElementById('cosmos-canvas');
const labelsLayer = document.getElementById('labels-layer');
const bootOverlay = document.getElementById('boot-overlay');
const bootStatus = document.getElementById('boot-status');
const bootBar = document.getElementById('boot-bar');

// Deep-link URL parameters: ?view=earth|saturn|mars|jupiter|sun|overview|iss|jwst|parker|voyager1
// &scale=explorer|true &hud=0|1 &drawer=1 &transfer=earth-mars
const params = new URLSearchParams(window.location.search);
const initialView = (params.get('view') || 'earth').toLowerCase();
const initialScale = params.get('scale') === 'true' ? 'true' : 'explorer';
const initialHudHidden = params.get('hud') === '0';
const initialDrawerOpen = params.get('drawer') === '1';
const initialTransfer = params.get('transfer') || '';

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
// Safety fallback in case browser caches textures synchronously
setTimeout(dismissBoot, 4500);

const textureLoader = new THREE.TextureLoader(loadingManager);

// Core engine components
const engine = new CosmosRenderer(canvas);
const starSky = new StarSky(engine.scene, textureLoader);
const solarSystem = new SolarSystem(engine.scene, textureLoader, engine.getMaxAnisotropy());
const missionManager = new MissionManager(engine.scene);
const cameraRig = new CameraRig(engine.camera, canvas);
const synth = new SpaceSynth();

// Simulation state
let simJd = dateToJulianDate(new Date());
let paused = false;
let rateIndex = 2; // default 1 hr/s so Earth & clouds glide gently alive
let scaleMode = initialScale;
let focusId = initialView === 'overview' ? 'sun' : initialView;
let isOverview = initialView === 'overview';
let showMissions = true;
let showLabels = true;

function getFocusHelioPos(id) {
  return missionManager.getHeliocentricPos(id) || solarSystem.getHeliocentricPos(id);
}

function focusOnBody(id, preset = 'terminator', openInspector = false) {
  focusId = id;
  isOverview = false;
  solarSystem.setSelectedId(id);
  const pos = getFocusHelioPos(id);
  cameraRig.focusOn(id, pos, preset, 1.35);
  hud.setActiveFocus(id, preset, false);
  if (openInspector) {
    hud.setDrawerOpen(true);
    hud.setActiveTab('telemetry');
  }
  synth.playWarpChime();
}

function goToOverview() {
  focusId = 'sun';
  isOverview = true;
  solarSystem.setSelectedId('sun');
  const pos = solarSystem.getHeliocentricPos('sun');
  cameraRig.focusOn('sun', pos, 'overview', 1.45);
  hud.setActiveFocus('sun', 'overview', true);
  synth.playWarpChime();
}

const labels = new LabelOverlay(labelsLayer, (id) => focusOnBody(id, 'terminator', true));

const hud = new MissionHud({
  getJd: () => simJd,
  onFocus: (id) => focusOnBody(id, 'terminator', true),
  onOverview: () => goToOverview(),
  onCameraPreset: (preset) => {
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
    simJd = dateToJulianDate(new Date());
    paused = false;
    rateIndex = 0; // 1x real time
    hud.updateTimeControls(simJd, paused, rateIndex);
    hud.transferPanel.refreshMetrics();
  },
  onSetDate: (date) => {
    simJd = dateToJulianDate(date);
    hud.updateTimeControls(simJd, paused, rateIndex);
    hud.transferPanel.refreshMetrics();
  },
  onPreviewTransfer: (originId, targetId) => {
    missionManager.planTransfer(originId, targetId, simJd, scaleMode);
    if (!showMissions) {
      showMissions = true;
      missionManager.setVisible(true);
      document.getElementById('btn-missions').classList.add('active');
    }
    goToOverview();
  },
  onLaunchTransfer: (originId, targetId) => {
    missionManager.launchTransferProbe(originId, targetId, simJd, scaleMode);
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

// Raycast click-to-focus on planets, moons, and spacecraft
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

canvas.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (dist > 6) return; // drag orbit, not a click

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

// Apply initial scale, deep-link view, transfer preview, and HUD visibility
if (scaleMode === 'true') {
  solarSystem.setScaleMode('true', simJd);
  missionManager.onScaleModeChanged('true');
  hud.setScaleModeUI('true');
}

solarSystem.computeHeliocentricPositions(simJd);
missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, 0);

if (initialTransfer.includes('-')) {
  const [orig, tgt] = initialTransfer.split('-');
  try {
    missionManager.launchTransferProbe(orig, tgt, simJd, scaleMode);
    missionManager.transferProgress = 0.42;
    hud.transferPanel.setPair(orig, tgt);
  } catch {
    // ignore invalid query pair
  }
}

const initPreset = isOverview ? 'overview' : 'terminator';
solarSystem.setSelectedId(focusId);
cameraRig.snapTo(focusId, getFocusHelioPos(focusId), initPreset);
hud.setActiveFocus(focusId, initPreset, isOverview);
hud.updateTimeControls(simJd, paused, rateIndex);

if (initialDrawerOpen) {
  hud.setDrawerOpen(true);
  if (initialTransfer) hud.setActiveTab('transfers');
}
if (initialHudHidden) {
  hud.setCinemaMode(true);
  const exitBtn = document.getElementById('cinema-exit');
  if (exitBtn) exitBtn.style.display = 'none';
}

// Main simulation & rendering loop (strictly clamped dt for zero frame-1 spikes)
let lastTs = null;
let elapsedSec = 0;
let uiTickAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  if (lastTs === null) lastTs = now;
  const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
  lastTs = now;
  elapsedSec += dt;

  if (!paused) {
    simJd += dt * TIME_RATES[rateIndex].daysPerSec;
  }

  // 1. Float64 heliocentric ephemeris & missions
  solarSystem.computeHeliocentricPositions(simJd);
  missionManager.computeHeliocentricPositions(simJd, scaleMode, solarSystem, dt);

  // 2. Floating-origin camera update
  const targetHelio = getFocusHelioPos(focusId);
  const origin = cameraRig.update(targetHelio, dt);

  // 3. Apply floating-origin world shifts & shader uniforms
  const sunWorldPos = solarSystem.applyFloatingOrigin(origin, simJd, elapsedSec);
  solarSystem.updateOrbitFade(engine.camera.position, focusId, hud.cinemaMode);
  missionManager.applyFloatingOrigin(origin, sunWorldPos, elapsedSec, focusId, hud.cinemaMode);
  starSky.update(engine.camera, sunWorldPos);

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
