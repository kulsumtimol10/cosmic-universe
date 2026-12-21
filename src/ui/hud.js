// Cosmic Atlas sidebar, telemetry inspector, scale dock, tour UI & pointer/keyboard controls
import { ALL_DESTINATIONS, ATLAS_GROUPS, TOUR_STOPS } from '../catalog/index.js';
import { distToSlider, sliderToDist, getScaleLabel } from '../engine/camera.js';

export class HudController {
  constructor({ canvas, cam, state, synth, labels, onWarp }) {
    this.canvas = canvas;
    this.cam = cam;
    this.state = state;
    this.synth = synth;
    this.labels = labels;
    this.onWarp = onWarp;
    this.isDragging = false;
    this.sliderDragging = false;

    this.atlasListEl = document.getElementById('dest-list');
    this.scaleSlider = document.getElementById('scale-slider');
    this.scaleReadout = document.getElementById('scale-readout');

    this._bindPanels();
    this._bindDock();
    this._bindCanvasControls();
    this._bindKeyboard();
    this.renderAtlas('solar');
  }

  renderAtlas(cat) {
    this.state.activeCat = cat;
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
    this.atlasListEl.innerHTML = '';
    for (const id of ATLAS_GROUPS[cat]) {
      const d = ALL_DESTINATIONS.get(id);
      if (!d) continue;
      const btn = document.createElement('button');
      btn.className = 'dest-item' + (this.cam.targetId === id ? ' active' : '');
      btn.dataset.id = id;
      btn.innerHTML = `
        <span class="dest-dot" style="background:${d.color};box-shadow:0 0 10px ${d.color};"></span>
        <span class="dest-meta">
          <span class="dest-name">${d.name}</span>
          <span class="dest-type">${d.type}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        if (this.state.tourActive) this.setTourActive(false);
        this.onWarp(id);
      });
      this.atlasListEl.appendChild(btn);
    }
  }

  highlightAtlasActive(id) {
    this.atlasListEl.querySelectorAll('.dest-item').forEach(el => {
      el.classList.toggle('active', el.dataset.id === id);
    });
  }

  updateInfoPanel(d) {
    document.getElementById('info-realm').textContent = d.realm || 'Cosmos';
    document.getElementById('info-name').textContent = d.name;
    document.getElementById('info-type').textContent = d.type;
    document.getElementById('info-desc').textContent = d.desc;

    document.getElementById('info-stats').innerHTML = (d.stats || []).map(([k, v]) => `
      <div class="stat-card">
        <div class="stat-key">${k}</div>
        <div class="stat-val">${v}</div>
      </div>
    `).join('');

    const childWrap = document.getElementById('info-children-wrap');
    const childEl = document.getElementById('info-children');
    const list = d.children && d.children.length ? d.children : (d.parent ? [d.parent] : []);
    if (list.length) {
      childWrap.style.display = 'block';
      childEl.innerHTML = '';
      for (const cid of list) {
        const cd = ALL_DESTINATIONS.get(cid);
        if (!cd) continue;
        const b = document.createElement('button');
        b.className = 'dock-btn child-btn';
        b.innerHTML = `<span class="child-dot" style="background:${cd.color};"></span><span>${cd.name}</span>`;
        b.addEventListener('click', () => {
          if (this.state.tourActive) this.setTourActive(false);
          this.onWarp(cid);
        });
        childEl.appendChild(b);
      }
    } else {
      childWrap.style.display = 'none';
    }
  }

  setTourActive(on) {
    this.state.tourActive = on;
    document.getElementById('btn-tour').classList.toggle('active', on);
    const banner = document.getElementById('tour-banner');
    if (on) {
      this.state.tourIdx = 0;
      this.state.tourTimer = 0;
      this.triggerTourStop(0);
      banner.classList.add('visible');
    } else {
      banner.classList.remove('visible');
    }
  }

  triggerTourStop(idx) {
    const stop = TOUR_STOPS[idx % TOUR_STOPS.length];
    this.onWarp(stop.id, stop.dist, stop.yaw, stop.pitch);
    document.getElementById('tour-title').textContent = `Auto Tour (${idx + 1}/${TOUR_STOPS.length}) · ${stop.title}`;
    document.getElementById('tour-subtitle').textContent = stop.sub;
  }

  toggleHUD() {
    this.state.hudHidden = !this.state.hudHidden;
    document.body.classList.toggle('hud-hidden', this.state.hudHidden);
  }

  syncScaleReadout() {
    if (!this.sliderDragging) {
      this.scaleSlider.value = distToSlider(this.cam.dist);
    }
    this.scaleReadout.textContent = getScaleLabel(this.cam.dist, this.cam.targetId);
  }

  _bindPanels() {
    document.querySelectorAll('.cat-btn').forEach(btn => {
      btn.addEventListener('click', () => this.renderAtlas(btn.dataset.cat));
    });
    document.getElementById('collapse-atlas-btn').addEventListener('click', () => {
      document.getElementById('atlas-panel').style.display = 'none';
      document.getElementById('open-atlas-btn').style.display = 'inline-flex';
    });
    document.getElementById('open-atlas-btn').addEventListener('click', () => {
      document.getElementById('atlas-panel').style.display = 'flex';
      document.getElementById('open-atlas-btn').style.display = 'none';
    });
    document.getElementById('toggle-info-btn').addEventListener('click', () => {
      document.getElementById('info-panel').style.display = 'none';
      document.getElementById('open-info-btn').style.display = 'inline-flex';
    });
    document.getElementById('open-info-btn').addEventListener('click', () => {
      document.getElementById('info-panel').style.display = 'flex';
      document.getElementById('open-info-btn').style.display = 'none';
    });
  }

  _bindDock() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.state.playing = !this.state.playing;
      const b = document.getElementById('btn-play');
      b.textContent = this.state.playing ? '⏸' : '▶';
      b.classList.toggle('active', this.state.playing);
    });
    document.getElementById('btn-speed').addEventListener('click', () => {
      this.state.speedIdx = (this.state.speedIdx + 1) % this.state.speeds.length;
      const s = this.state.speeds[this.state.speedIdx];
      document.getElementById('btn-speed').textContent = (s < 1 ? s.toFixed(1) : s) + '×';
    });
    document.getElementById('btn-tour').addEventListener('click', () => this.setTourActive(!this.state.tourActive));
    document.getElementById('btn-orbits').addEventListener('click', (e) => {
      this.state.showOrbits = !this.state.showOrbits;
      e.currentTarget.classList.toggle('active', this.state.showOrbits);
    });
    document.getElementById('btn-labels').addEventListener('click', (e) => {
      this.state.showLabels = !this.state.showLabels;
      e.currentTarget.classList.toggle('active', this.state.showLabels);
      document.getElementById('labels-layer').style.display = this.state.showLabels ? 'block' : 'none';
    });
    document.getElementById('btn-audio').addEventListener('click', () => {
      const active = this.synth.toggle();
      document.getElementById('btn-audio').classList.toggle('active', active);
    });
    document.getElementById('btn-shot').addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = `cosmos-${this.cam.targetId}.png`;
      link.href = this.canvas.toDataURL('image/png');
      link.click();
    });
    document.getElementById('btn-hide-hud').addEventListener('click', () => this.toggleHUD());
    document.getElementById('hud-restore-btn').addEventListener('click', () => this.toggleHUD());

    this.scaleSlider.addEventListener('input', () => {
      this.sliderDragging = true;
      if (this.state.tourActive) this.setTourActive(false);
      const d = sliderToDist(Number(this.scaleSlider.value));
      const dest = ALL_DESTINATIONS.get(this.cam.targetId);
      this.cam.targetDist = Math.max(dest ? (dest.minDist || 1.2) : 1.2, d);
    });
    this.scaleSlider.addEventListener('change', () => { this.sliderDragging = false; });
  }

  _bindCanvasControls() {
    let lastX = 0, lastY = 0, downX = 0, downY = 0, lastPinch = 0;

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      lastX = downX = e.clientX;
      lastY = downY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (Math.hypot(dx, dy) > 0.5 && this.state.tourActive) this.setTourActive(false);
      this.cam.targetYaw -= dx * 0.0052;
      this.cam.targetPitch = Math.max(-1.46, Math.min(1.46, this.cam.targetPitch + dy * 0.0052));
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvas.releasePointerCapture(e.pointerId);
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
        this.labels.pickAt(e.clientX, e.clientY);
      }
    });
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.state.tourActive) this.setTourActive(false);
      const dest = ALL_DESTINATIONS.get(this.cam.targetId);
      const minD = dest ? (dest.minDist || 1.2) : 1.2;
      const factor = Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0014);
      this.cam.targetDist = Math.max(minD, Math.min(40000, this.cam.targetDist * factor));
    }, { passive: false });

    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        lastPinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    }, { passive: true });
    this.canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (lastPinch > 0) {
          const dest = ALL_DESTINATIONS.get(this.cam.targetId);
          this.cam.targetDist = Math.max(dest ? dest.minDist : 1.2, Math.min(40000, this.cam.targetDist * (lastPinch / d)));
        }
        lastPinch = d;
      }
    }, { passive: true });
  }

  _bindKeyboard() {
    const keyMap = {
      '0': 'sun', '1': 'mercury', '2': 'venus', '3': 'earth', '4': 'mars',
      '5': 'jupiter', '6': 'saturn', '7': 'uranus', '8': 'neptune', '9': 'pluto',
      'm': 'milky-way', 'a': 'andromeda', 'b': 'sgr-a', 'u': 'cosmic-web'
    };
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); document.getElementById('btn-play').click(); }
      else if (k === 'h') this.toggleHUD();
      else if (k === 't') this.setTourActive(!this.state.tourActive);
      else if (k === 'o') document.getElementById('btn-orbits').click();
      else if (k === 'l') document.getElementById('btn-labels').click();
      else if (keyMap[k]) {
        if (this.state.tourActive) this.setTourActive(false);
        this.onWarp(keyMap[k]);
      }
    });
  }
}
