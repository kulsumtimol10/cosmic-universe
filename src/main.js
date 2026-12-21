// COSMOS Application Entrypoint
import { createWebGL2Context } from './engine/webgl.js';
import { UniverseRenderer } from './engine/renderer.js';
import { CosmicCamera } from './engine/camera.js';
import { updateOrbitalPositions } from './engine/orbits.js';
import { SpaceSynth } from './audio/spaceSynth.js';
import { LabelsController } from './ui/labels.js';
import { HudController } from './ui/hud.js';
import { ALL_DESTINATIONS, TOUR_STOPS } from './catalog/index.js';

async function bootstrap() {
  const canvas = document.getElementById('gl-canvas');
  const statusEl = document.getElementById('load-status');

  let glCtx;
  try {
    glCtx = createWebGL2Context(canvas);
  } catch (err) {
    statusEl.textContent = err.message;
    return;
  }

  const renderer = new UniverseRenderer(glCtx.gl, canvas, glCtx.useHDR, glCtx.extFloatLinear);
  try {
    await renderer.init();
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Failed to initialize shaders. Make sure you opened COSMOS via a local server (npm run dev).';
    return;
  }

  window.addEventListener('resize', () => renderer.resize());

  const bodyPositions = new Map();
  updateOrbitalPositions(bodyPositions, 0);

  const cam = new CosmicCamera();
  const synth = new SpaceSynth();
  const state = {
    playing: true,
    speedIdx: 1,
    speeds: [0.2, 1.0, 5.0, 25.0, 100.0],
    simTime: 0.0,
    realTime: 0.0,
    showOrbits: true,
    showLabels: true,
    hudHidden: false,
    tourActive: false,
    tourIdx: 0,
    tourTimer: 0,
    activeCat: 'solar'
  };

  let hud;
  const warpTo = (id, customDist, customYaw, customPitch) => {
    const dest = cam.warpTo(id, bodyPositions, customDist, customYaw, customPitch);
    if (!dest) return;
    hud.updateInfoPanel(dest);
    hud.highlightAtlasActive(id);
    synth.playWarpChime();
  };

  const labels = new LabelsController(document.getElementById('labels-layer'), (id) => {
    if (state.tourActive) hud.setTourActive(false);
    warpTo(id);
  });

  hud = new HudController({ canvas, cam, state, synth, labels, onWarp: warpTo });

  // Optional deep links: ?view=earth&hud=0
  const params = new URLSearchParams(window.location.search);
  const initView = params.get('view');
  if (initView && ALL_DESTINATIONS.has(initView)) {
    cam.snapTo(initView, bodyPositions);
    hud.updateInfoPanel(ALL_DESTINATIONS.get(initView));
    hud.highlightAtlasActive(initView);
  } else {
    hud.updateInfoPanel(ALL_DESTINATIONS.get('solar-system'));
  }
  if (params.get('hud') === '0') {
    state.hudHidden = true;
    document.body.classList.add('hud-hidden');
  }

  // Reveal rendered cosmos
  requestAnimationFrame(() => {
    const loader = document.getElementById('loading-overlay');
    loader.classList.add('done');
    setTimeout(() => loader.remove(), 650);
  });

  let lastFrameTs = null;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = lastFrameTs === null ? 0.016 : Math.max(0.0, Math.min(0.05, (now - lastFrameTs) * 0.001));
    lastFrameTs = now;
    state.realTime += dt;
    if (state.playing) {
      state.simTime += dt * state.speeds[state.speedIdx] * 0.16;
    }

    if (state.tourActive) {
      state.tourTimer += dt;
      cam.targetYaw += dt * 0.11;
      const stop = TOUR_STOPS[state.tourIdx % TOUR_STOPS.length];
      if (state.tourTimer >= stop.dur) {
        state.tourTimer = 0;
        state.tourIdx = (state.tourIdx + 1) % TOUR_STOPS.length;
        hud.triggerTourStop(state.tourIdx);
      }
    } else if (!hud.isDragging) {
      cam.targetYaw += dt * 0.012;
    }

    updateOrbitalPositions(bodyPositions, state.simTime);
    cam.update(dt, bodyPositions);
    hud.syncScaleReadout();
    renderer.render(cam, bodyPositions, state);
    labels.update(cam, bodyPositions, renderer.vpSolar, renderer.vpDeep, state.showLabels, state.hudHidden);
  }

  requestAnimationFrame(frame);
}

bootstrap();
