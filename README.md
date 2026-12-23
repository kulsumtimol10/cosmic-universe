# COSMOS — Photorealistic 3D Solar System & Astrodynamics Simulator

> A real-time **Three.js & Custom GLSL** Solar System & Astrodynamics engine featuring **real NASA / JPL 2K planetary imagery**, **NASA JPL J2000 Keplerian ephemerides**, a **Universal-Variable 3D Lambert Solver with an Interactive Δv Porkchop Plot**, **physically based Rayleigh + Mie atmospheres & Polar Auroras**, **Comet 1P/Halley**, and **live aerospace missions**.

![Photorealistic Earth — NASA Blue Marble, Rayleigh Atmosphere, Cloud Shadows, Black Marble City Lights & ISS](./assets/preview-earth.png)

<p align="center">
  <img src="./assets/preview-overview.png" width="49%" alt="3D Lambert Solver, Interactive Δv Porkchop Plot & Live Earth-to-Mars Ballistic Intercept" />
  <img src="./assets/preview-saturn-backlit.png" width="49%" alt="Saturn Backlit Cassini Eclipse View with Titan" />
</p>
<p align="center">
  <img src="./assets/preview-aurora.png" width="49%" alt="Earth Night Pass — Animated Emerald Aurora Borealis & Black Marble City Lights" />
  <img src="./assets/preview-halley.png" width="49%" alt="Comet 1P/Halley 2061 Perihelion — Coma, Anti-Solar Blue Ion Tail & Golden Dust Tail" />
</p>
<p align="center">
  <img src="./assets/preview-jupiter.png" width="49%" alt="Jupiter — Oblate Cloud Bands & Live Io Solar Eclipse Shadow Transit" />
  <img src="./assets/preview-mars.png" width="49%" alt="Mars — Real Valles Marineris Topography, Martian Twilight Haze & Phobos" />
</p>

---

## Aerospace & Astrodynamics Highlights

- **Universal-Variable 3D Lambert Solver & Interactive Porkchop Plot (`src/astrodynamics/lambert.js`)**:
  - Solves full 3D ballistic Lambert boundary-value trajectories using Stumpff universal variables $C(z), S(z)$ across elliptic, parabolic, and hyperbolic regimes — verified to `< 1e-4 AU` 3D rendezvous precision via `npm test`.
  - Renders a live interactive **Δv / $C_3$ Porkchop Contour Plot** (Launch Date vs. Time of Flight) in the Inspector drawer: click anywhere on the heatmap to re-solve the 3D trajectory live, compute launch energy $C_3$ ($\text{km}^2/\text{s}^2$), departure/arrival $v_\infty$, and hit **Launch Intercept** to watch the probe depart Earth and **physically intercept the moving target planet in exact J2000 Keplerian lockstep**!
- **NASA JPL J2000 Keplerian Ephemeris (`1800–2050 AD`)**:
  - Implements E. M. Standish’s NASA JPL Table 1 elements and Newton–Raphson Kepler solver for **all 8 planets + Pluto & Charon + 11 major moons + Comet 1P/Halley** (75.3-year retrograde `e = 0.967` orbit), plus a **3,500-body Main Asteroid Belt** and **1,800-body Kuiper Belt**.
  - Switch live between **Explorer Scale** and **1:1 True Astronomical Scale** using `Float64` floating-origin rendering and logarithmic depth precision.
- **Photorealistic Custom GLSL Shaders (`src/shaders/`)**:
  - **Earth**: NASA Blue Marble continents, topographic normal-map relief, ocean-only GGX specular glint, drifting 3D cloud deck with projected surface shadows, Black Marble city lights veiled under clouds, **animated night-side Polar Auroras (Aurora Borealis & Australis)**, and lunar eclipse umbra/penumbra.
  - **Physically Based Rayleigh + Mie Atmospheres**: 8-step single-scattering optical-depth raymarch in exact tilted planet-local ellipsoid coordinates (`uInvTiltMat` + `uPlanetShape`) for oblate planets like Saturn (26.73° tilt) and Jupiter (3.13° tilt).
  - **Bidirectional Shadows & Comet Physics**: Real-time Cassini ring shadows on Saturn, planet shadow across forward-scattered backlit rings, live Galilean moon eclipse transits across Jupiter, and Comet Halley’s dynamic anti-solar plasma ion tail & curved dust tail.
- **Real Sky, Active Missions & Odyssey Tour**:
  - **8,777 real naked-eye stars** from the **Yale Bright Star Catalog (BSC5)** + toggleable **12 authentic IAU Constellations** (`C`) layered over the ESO Milky Way tilted to its true **60.2°** galactic-to-ecliptic inclination.
  - **4 Iconic Spacecraft**: **ISS** (51.6° LEO), **JWST** (Sun–Earth L2 halo orbit), **Parker Solar Probe**, and **Voyager 1**, plus **Celestial Event Bookmarks** and a 1-click **Odyssey Tour (`G`)**.

---

## Run Locally & Test

Requires Node.js v20+:

```bash
git clone https://github.com/kulsumtimol10/cosmic-universe.git
cd cosmic-universe
npm install
npm test          # 8/8 astrodynamics unit tests (Kepler, JPL, Lambert, Porkchop)
npm run dev       # Local dev server at http://127.0.0.1:4173
```

---

## Controls & Deep-Links

| Action | Control |
| --- | --- |
| Orbit / Zoom | Left-drag / Mouse wheel or trackpad pinch |
| Select body or spacecraft | Click any planet, moon, comet, spacecraft, reticle, or bottom pill |
| Play / Pause Time Machine | `Space` |
| Toggle Orbits / Labels / Missions / Constellations | `O` / `L` / `M` / `C` |
| Open 3D Lambert Porkchop Planner | `T` |
| Guided Aerospace Odyssey Tour | `G` |
| Cinema Mode (Hide HUD) | `H` |
| Quick-Jump | `0` Overview · `1`–`9` Mercury → Pluto |
| Shareable URLs | `?view=earth&preset=aurora`, `?view=saturn&preset=backlit`, `?view=halley&date=2061-07-28`, `?view=overview&lambert=earth-mars&drawer=1`, `&constellations=1`, `&scale=true`, `&hud=0` |

---

## Credits & License

- Code licensed under [MIT](./LICENSE).
- Planetary textures & astronomical catalogs credited in [CREDITS.md](./CREDITS.md) (Solar System Scope CC BY 4.0, NASA/JPL, ESO, Yale BSC5).
- The original zero-dependency raw WebGL 2 prototype is preserved on tag `v1-raw-webgl-universe`.
