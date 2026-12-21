# COSMOS — Photorealistic 3D Solar System & Astrodynamics Simulator

> A real-time **Three.js & Custom GLSL** Solar System & Astrodynamics engine powered by **real NASA / JPL 2K planetary imagery**, **NASA JPL J2000 Keplerian ephemerides**, **physically based Rayleigh + Mie atmospheric scattering**, **live spacecraft missions**, and an **interactive Hohmann Transfer Orbit planner**.

![Photorealistic Earth — NASA Blue Marble, Rayleigh Atmosphere, Cloud Shadows & Night Lights](./assets/preview-earth.png)

<p align="center">
  <img src="./assets/preview-saturn.png" width="49%" alt="Saturn — Oblate Gas Giant, Cassini Rings & Bidirectional Shadows" />
  <img src="./assets/preview-overview.png" width="49%" alt="J2000 Solar System Overview & Interactive Earth-to-Mars Hohmann Transfer" />
</p>
<p align="center">
  <img src="./assets/preview-mars.png" width="49%" alt="Mars — Real Topography & Martian Dusty Twilight Haze" />
  <img src="./assets/preview-jupiter.png" width="49%" alt="Jupiter — Oblate Cloud Bands & Galilean Moon Shadow Transits" />
</p>
<p align="center">
  <img src="./assets/preview-jwst.png" width="99%" alt="James Webb Space Telescope at Sun-Earth L2" />
</p>

---

## Aerospace & Astrophysics Highlights

- **Real NASA / JPL 2K Planetary Imagery & Real Sky**:
  - **Earth**: NASA Blue Marble continents, topographic normal map mountain relief along the terminator, ocean-only GGX specular solar glint, drifting 3D cloud deck casting real-time shadows onto the surface beneath, and NASA Black Marble night-side city lights veiled under clouds.
  - **All 8 Planets & 11 Major Moons**: Mercury, Venus (super-rotating cloud deck), Earth & Moon, Mars (+ Phobos & Deimos), an instanced **3,500-body Main Asteroid Belt**, oblate Jupiter (+ Io, Europa, Ganymede, Callisto), oblate Saturn (+ Cassini rings, Titan & Enceladus), 97.8°-tilted Uranus (+ rings & Titania), and Neptune (+ retrograde Triton).
  - **Real Starfield & Galactic Tilt**: **8,777 real naked-eye stars** from the **Yale Bright Star Catalog (BSC5)** transformed from Equatorial J2000 → Ecliptic J2000 with Planck B-V colors, layered over the ESO Milky Way skybox tilted to its true **60.2°** galactic-to-ecliptic inclination.
- **NASA JPL J2000 Keplerian Ephemeris (`1800–2050 AD`)**:
  - Implements E. M. Standish’s NASA JPL Table 1 orbital elements and Newton–Raphson Kepler solver ($M = E - e \sin E$ to $< 10^{-10}\text{ rad}$), placing every planet at its **true astronomical position** for today’s UTC date — with a live **Time Machine** scrubber and date picker.
  - Switch live between **Explorer Scale** and **1:1 True Astronomical Scale** using `Float64` floating-origin rendering and logarithmic depth precision.
- **Live Aerospace Missions & Hohmann Transfer Planner**:
  - **4 Iconic Spacecraft**: **ISS** (51.6° LEO around Earth), **JWST** (Sun–Earth L2 halo orbit with gold hexagonal primary mirror & 5-layer Kapton sunshield), **Parker Solar Probe** (high-eccentricity coronal perihelion dive), and **Voyager 1** (hyperbolic interstellar escape).
  - **Interactive Hohmann Transfer Planner**: Select any origin and destination planet (e.g., **Earth → Mars**) to compute departure $\Delta v_1$, capture $\Delta v_2$, total $\Delta v$, Time of Flight, required phase angle, and next synodic launch window — then preview the 3D transfer ellipse and **launch an ion-thruster probe** with **Chase Cam**.

---

## Rendering & Simulation Architecture

| Subsystem | Implementation |
| --- | --- |
| **Floating-Origin Precision** | `Float64` heliocentric J2000 positions transformed relative to the focused body (`pos - origin`) every frame + Three.js `logarithmicDepthBuffer` |
| **Atmospheric Scattering** | 8-step spherical-shell single-scattering **Rayleigh + Mie** raymarch (`BackSide` shell) producing cobalt ISS horizons & fiery orange sunset terminators |
| **Planetary BRDFs** | Lommel-Seeliger regolith reflectance (Moon, Mercury), Oren-Nayar dusty matte (Mars), and Minnaert limb-darkened scattering (gas & ice giants) |
| **Bidirectional Ring & Eclipse Shadows** | Real-time ray-plane Cassini ring shadow projection onto Saturn’s clouds, planet shadow across rings, Galilean moon shadow transits across Jupiter, and Earth/Moon mutual eclipses |
| **HDR Post-Processing** | Half-Float 4× MSAA `EffectComposer`, high-threshold selective `UnrealBloomPass` (Sun corona, ocean glints, ion plumes), and `ACESFilmicToneMapping` |

---

## Project Structure

```text
cosmic-universe/
├── index.html                        # Minimalist Mission-Control HUD shell
├── styles/main.css                   # NASA Eyes / SpaceX inspired glassmorphic UI
├── scripts/
│   ├── build.mjs                     # Fast esbuild bundler + GLSL ?raw loader
│   ├── dev.mjs                       # Local watch dev server & production preview
│   └── fetch-assets.mjs              # Reproducible NASA 2K texture & BSC5 fetcher
├── public/
│   ├── textures/                     # 17 verified 2K NASA/SSS planetary textures
│   └── data/stars.json               # 8,777 real Yale Bright Star Catalog stars
├── tests/
│   └── astrodynamics.test.js         # Native Node unit tests for J2000 & Hohmann math
└── src/
    ├── main.js                       # Simulation loop, raycasting & URL deep-links
    ├── astrodynamics/                # JPL J2000 ephemeris, Kepler solver & Hohmann transfers
    ├── engine/                       # HDR Renderer, StarSky, SolarSystem & Floating-Origin CameraRig
    ├── missions/                     # PBR spacecraft assemblies (ISS, JWST, Parker, Voyager) & probe flight
    ├── shaders/                      # 16 custom GLSL vertex/fragment shaders
    ├── audio/spaceSynth.js           # Procedural Web Audio ambient drone
    └── ui/                           # HUD, Telemetry Inspector, Transfer Planner & 3D Target Reticles
```

---

## Run Locally & Test

Requires Node.js v20+:

```bash
git clone https://github.com/kulsumtimol10/cosmic-universe.git
cd cosmic-universe
npm install
npm test          # Run J2000 Keplerian & Hohmann transfer unit tests
npm run dev       # Start local dev server at http://127.0.0.1:4173
```

---

## Controls & Deep-Links

| Action | Control |
| --- | --- |
| Orbit / Zoom | Left-drag / Mouse wheel or trackpad pinch |
| Select body or spacecraft | Click any planet, moon, spacecraft, target reticle, or bottom pill |
| Play / Pause Time Machine | `Space` |
| Toggle Keplerian Orbits / Labels / Missions | `O` / `L` / `M` |
| Open Hohmann Transfer Planner | `T` |
| Cinema Mode (Hide HUD) | `H` |
| Quick-Jump | `0` Overview · `1`–`8` Mercury → Neptune |
| Shareable URLs | `?view=earth`, `?view=saturn`, `?view=mars`, `?view=jupiter`, `?view=jwst`, `?view=overview&transfer=earth-mars&drawer=1`, `&scale=true`, `&hud=0` |

---

## Credits & License

- Code licensed under [MIT](./LICENSE).
- Planetary textures & astronomical catalogs credited in [CREDITS.md](./CREDITS.md) (Solar System Scope CC BY 4.0, NASA/JPL, ESO, Yale BSC5).
- The original zero-dependency raw WebGL 2 prototype is preserved on tag `v1-raw-webgl-universe`.
