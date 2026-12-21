# COSMOS — Interactive Photorealistic 3D Universe

> A zero-dependency **WebGL 2 & GLSL 300 es** real-time 3D universe simulation spanning four continuous cosmic scales — from planetary atmospheres and shadowed ring systems out to interstellar nebulae, a 3D Milky Way with a general-relativistic raymarched **Sagittarius A\*** black hole, neighboring galaxies, and the Observable Universe's Cosmic Web.

![Solar System Overview](./assets/preview-solar.png)

<p align="center">
  <img src="./assets/preview-earth.png" width="49%" alt="Earth, Moon and Atmosphere Scattering" />
  <img src="./assets/preview-saturn.png" width="49%" alt="Saturn Rings and Bidirectional Shadows" />
</p>
<p align="center">
  <img src="./assets/preview-blackhole.png" width="49%" alt="Sagittarius A* Relativistic Black Hole" />
  <img src="./assets/preview-milkyway.png" width="49%" alt="3D Milky Way Barred Spiral Galaxy" />
</p>
<p align="center">
  <img src="./assets/preview-universe.png" width="99%" alt="Intergalactic Local Group and Cosmic Web" />
</p>

---

## Highlights & Astrophysics Features

- **Zero External Runtime Dependencies**: Written from scratch in vanilla ES Modules, WebGL 2, GLSL 300 es, and the Web Audio API — no Three.js, no bundlers, no `node_modules` bloat.
- **Complete Solar System**:
  - **The Sun**: Animated 3D solar granulation plasma, sunspots, limb darkening, and volumetric coronal streamers.
  - **All 8 Planets + Pluto & Moons**: Mercury, Venus, **Earth** (continents, bathymetric specular oceans, drifting cloud shadows, golden night-side city lights, polar auroras & The Moon), Mars (+ Phobos & Deimos), a 3,600-body GPU-animated **Asteroid Belt**, **Jupiter** (domain-warped zonal bands, Great Red Spot & 4 Galilean moons), **Saturn** (C/B/A/F rings, Cassini Division, Encke Gap & bidirectional planet/ring shadows + Titan & Enceladus), **Uranus** (97.8° sideways tilt + vertical rings & Titania), **Neptune** (+ Triton), **Pluto** (Tombaugh Regio heart + Charon), and **Comet Halley** with dynamic anti-solar blue ion and golden dust tails.
- **Interstellar Nebulae & Stars**: 3D parallax starfield colored by Planck blackbody temperatures alongside 5 volumetric nebulae (**Orion M42**, **Pillars of Creation M16**, **Carina**, **Crab Nebula & Pulsar**, and **Helix Nebula**).
- **Milky Way & Relativistic Sagittarius A\***: 58,000+ star & cloud 3D barred spiral anchored by a real-time raymarched **Schwarzschild black hole** integrating general-relativistic null geodesics (`a = -1.5 * Rs * |L|^2 * r / |r|^5`), producing authentic gravitational lensing, an Einstein photon ring, and relativistic Doppler beaming across the accretion disk.
- **Other 3D Galaxies & Cosmic Web**: Full 3D **Andromeda (M31)**, **Whirlpool (M51 + NGC 5195)**, **Sombrero (M104)**, **Triangulum (M33)**, **Hoag's Object**, **Centaurus A** (with twin relativistic plasma jets), **Large & Small Magellanic Clouds**, 2,000 deep-field galaxies, and glowing dark-matter **Cosmic Web** filaments.

---

## Rendering & Simulation Architecture

| Technique | Implementation |
| --- | --- |
| **Precision across cosmic scales** | 64-bit `Float64` floating-origin camera-relative rendering (`objPos - camEyePos` before uploading `Float32` matrices) + multi-pass depth layering |
| **Planetary surface detail** | 3D object-space procedural Simplex/FBM/Worley crater noise with analytical tangent-space relief shading (zero UV seams or polar pinching) |
| **Bidirectional Saturn ring shadows** | Real-time ray-plane shadow intersection from Saturn's clouds through the ring density profile + ray-sphere planet shadow across the rings |
| **Black hole gravitational lensing** | 84-step adaptive Schwarzschild photon geodesic raymarching with exact equatorial plane-crossing interpolation and Doppler beaming |
| **Photorealistic galactic dust** | Premultiplied alpha blending (`ONE, ONE_MINUS_SRC_ALPHA`) combining pure additive starlight (`alpha = 0`) with absorptive interstellar dust lanes (`alpha > 0`) |
| **HDR Post-Processing** | `RGBA16F` offscreen framebuffer, 3-tier separable Gaussian bloom pyramid, and ACES filmic tone mapping |

---

## Project Structure

```text
cosmic-universe/
├── index.html                  # Semantic entry page
├── styles/main.css             # Observatory glassmorphic HUD styling
├── scripts/dev-server.mjs      # Zero-dependency Node HTTP dev server
├── assets/                     # Preview screenshots
└── src/
    ├── main.js                 # Bootstrap & animation loop
    ├── math/                   # Mat4, Mulberry32 PRNG, Planck blackbody colors
    ├── catalog/                # Solar System, Nebulae, Galaxies & Tour data
    ├── audio/spaceSynth.js     # Procedural Web Audio ambient drone & warp chimes
    ├── ui/                     # Cosmic Atlas, telemetry inspector & 3D labels
    ├── engine/                 # WebGL 2 loader, HDR bloom, orbits, camera & renderer
    └── shaders/                # 23 standalone GLSL 300 es vertex/fragment shaders
        ├── common/noise.glsl
        ├── planet.*.glsl
        ├── blackhole.*.glsl
        ├── ring.*.glsl
        ├── atmosphere.*.glsl
        └── post/*.glsl
```

---

## Run Locally

Requires Node.js (v18+) — **no `npm install` needed**:

```bash
git clone https://github.com/kulsumtimol10/cosmic-universe.git
cd cosmic-universe
npm run dev
```

Then open **http://127.0.0.1:4173** in Chrome, Edge, Firefox, or Safari.

> **Deploy to GitHub Pages**: Because COSMOS uses native ES Modules with zero build step, you can publish a live interactive demo directly from **Settings → Pages → Deploy from branch (`main` / root)**.

---

## Controls & Shortcuts

| Action | Control |
| --- | --- |
| Orbit camera | Left-drag |
| Continuous cosmic zoom | Mouse wheel / pinch / Scale slider |
| Warp smoothly to object | Click any planet, nebula, galaxy, label, or Atlas entry |
| Play / Pause orbits | `Space` |
| Guided Space Odyssey Auto-Tour | `T` |
| Toggle Orbit Paths / Floating Labels | `O` / `L` |
| Cinema Mode (Hide HUD) | `H` |
| Quick-Jump Solar System | `0` Sun · `1`–`9` Mercury → Pluto |
| Quick-Jump Deep Universe | `M` Milky Way · `A` Andromeda · `B` Sagittarius A\* · `U` Cosmic Web |
| Deep-Link URLs | Append `?view=earth`, `?view=saturn`, `?view=sgr-a`, `?view=andromeda`, or `&hud=0` |

---

## License

[MIT](./LICENSE)
