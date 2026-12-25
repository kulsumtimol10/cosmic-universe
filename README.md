# COSMOS — Photorealistic 3D Solar System & Astrodynamics Simulator

> A real-time **Three.js & Custom GLSL** Solar System & Astrodynamics engine featuring **real NASA / JPL 2K planetary imagery**, **NASA JPL J2000 Keplerian ephemerides**, a **Universal-Variable 3D Lambert Solver with an Interactive Δv Porkchop Plot**, **Multi-Leg Gravity-Assist Slingshot Missions (Voyager 2 Grand Tour)**, **Earth LEO / GPS MEO / GEO Orbital Regimes**, **Polar Auroras**, and **Comet 1P/Halley**.

![Photorealistic Earth — NASA Blue Marble, Rayleigh Atmosphere, Cloud Shadows, Black Marble City Lights & ISS](./assets/preview-earth.png)

<p align="center">
  <img src="./assets/preview-grandtour.png" width="49%" alt="Voyager 2 Grand Tour (1977–1989) Multi-Leg Gravity Assist & Heliocentric Velocity vs Solar Escape Profile" />
  <img src="./assets/preview-earth-sats.png" width="49%" alt="Earth LEO / MEO / GEO Orbital Regimes — ISS Ground Track, Hubble, 24-Sat GPS Constellation & Geostationary Belt" />
</p>
<p align="center">
  <img src="./assets/preview-overview.png" width="49%" alt="3D Lambert Solver, Interactive Δv Porkchop Plot & Live Earth-to-Mars Ballistic Intercept" />
  <img src="./assets/preview-saturn-backlit.png" width="49%" alt="Saturn Backlit Cassini Eclipse View with Titan" />
</p>
<p align="center">
  <img src="./assets/preview-aurora.png" width="49%" alt="Earth Night Pass — Animated Emerald Aurora Borealis & Black Marble City Lights" />
  <img src="./assets/preview-halley.png" width="49%" alt="Comet 1P/Halley 2061 Perihelion — Coma, Anti-Solar Blue Ion Tail & Golden Dust Tail" />
</p>

---

## Aerospace & Astrodynamics Highlights

- **Multi-Leg Gravity-Assist Slingshot Engine (`src/astrodynamics/gravityAssist.js`)**:
  - Chains real J2000 3D Lambert trajectories (elliptic + hyperbolic solar-escape legs!) to reproduce the iconic **Voyager 2 Grand Tour (1977–1989: Earth → Jupiter → Saturn → Uranus → Neptune)**, **Jupiter → Saturn Express (2036–2042)**, and **Venus → Mars Opposition Slingshot (2028)**.
  - Computes real hyperbolic flyby turning angles ($\delta$), free gravity-assist velocity boosts ($\Delta v_{\text{assist}}$), and plots a live **Heliocentric Velocity vs. Solar Escape Velocity ($v_{\text{esc}}$)** staircase profile while synchronizing the entire Solar System clock in Keplerian lockstep.
- **Universal-Variable 3D Lambert Solver & Interactive Porkchop Plot (`src/astrodynamics/lambert.js`)**:
  - Solves full 3D ballistic boundary-value trajectories using Stumpff universal variables $C(z), S(z)$ across elliptic, parabolic, and hyperbolic regimes — verified to `< 1e-4 AU` 3D rendezvous precision via `npm test`.
  - Renders a live interactive **Δv / $C_3$ Porkchop Contour Plot** (Launch Date vs. Time of Flight): click anywhere on the heatmap to re-solve the 3D trajectory live and **Launch Intercept** with Chase Cam.
- **Earth Orbital Regimes & Active Spacecraft (`src/missions/`)**:
  - Toggle **Earth Orbital Regimes (`S`)** to visualize the **ISS** (51.6° LEO with live nadir ground-track laser & radio visibility footprint), **Hubble Space Telescope** (28.5° LEO), **24-satellite GPS 6-plane MEO constellation** (20,200 km · 55°), and **Geostationary Belt (GEO · 35,786 km equatorial)** with satellites rotating locked to Earth’s sidereal spin.
  - Deep-space fleet includes **JWST** (Sun–Earth L2 halo orbit with 18-segment gold mirror & 5-layer Kapton sunshield), **Parker Solar Probe** (`e = 0.84` coronal dive), and **Voyager 1**.
- **Photorealistic Custom GLSL Worlds & Real Sky (`src/shaders/`)**:
  - **Real NASA / JPL 2K Imagery** across all 8 planets + **Pluto & Charon** + **11 major moons** + **Comet 1P/Halley** (75.3-year retrograde `e = 0.967` orbit with dynamic anti-solar ion & dust tails) + **3,500-body Asteroid Belt** + **1,800-body Kuiper Belt**.
  - Physically based **8-step Rayleigh + Mie atmospheres** in tilted planet-local ellipsoid coordinates, **Earth Polar Auroras**, ocean-only GGX sun glint, cloud shadows, bidirectional Cassini Saturn ring shadows, live Galilean moon solar eclipse transits on Jupiter, analytically occluded **Solar Optical Lens Flare**, **8,777 real Yale Bright Star Catalog (BSC5) stars**, and **12 authentic J2000 IAU Constellations (`C`)**.

---

## Run Locally & Test

Requires Node.js v20+:

```bash
git clone https://github.com/kulsumtimol10/cosmic-universe.git
cd cosmic-universe
npm install
npm test          # 11/11 astrodynamics unit tests (Kepler, JPL, Lambert, Porkchop, Voyager 2 Grand Tour, GEO)
npm run dev       # Local dev server at http://127.0.0.1:4173
```

---

## Controls & Deep-Links

| Action | Control |
| --- | --- |
| Orbit / Zoom | Left-drag / Mouse wheel or trackpad pinch |
| Select body or spacecraft | Click any planet, moon, comet, spacecraft, reticle, or bottom pill |
| Play / Pause Time Machine | `Space` |
| Toggle Orbits / Labels / Missions / Earth Sats / Constellations | `O` / `L` / `M` / `S` / `C` |
| Open 3D Lambert Porkchop Planner | `T` |
| Guided Aerospace Odyssey Tour | `G` |
| Cinema Mode (Hide HUD) | `H` |
| Quick-Jump | `0` Overview · `1`–`9` Mercury → Pluto |
| Shareable URLs | `?view=overview&slingshot=voyager2-grand-tour&drawer=1`, `?view=earth&sats=1`, `?view=earth&preset=aurora`, `?view=saturn&preset=backlit`, `?view=halley&date=2061-07-28`, `?view=overview&lambert=earth-mars&drawer=1`, `&scale=true`, `&hud=0` |

---

## Credits & License

- Code licensed under [MIT](./LICENSE).
- Planetary textures & astronomical catalogs credited in [CREDITS.md](./CREDITS.md) (Solar System Scope CC BY 4.0, NASA/JPL, ESO, Yale BSC5).
- The original zero-dependency raw WebGL 2 prototype is preserved on tag `v1-raw-webgl-universe`.
