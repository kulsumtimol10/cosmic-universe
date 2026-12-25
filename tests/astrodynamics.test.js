import test from 'node:test';
import assert from 'node:assert/strict';

import {
  dateToJulianDate,
  getCometHalleyState,
  getPlanetState,
  julianDateToDate,
  solveKepler
} from '../src/astrodynamics/ephemeris.js';
import { computeHohmannTransfer, sampleTransferPoint } from '../src/astrodynamics/transfers.js';
import {
  computeLambertTransfer,
  computePorkchopGrid,
  propagateKepler,
  stumpffC,
  stumpffS
} from '../src/astrodynamics/lambert.js';
import {
  GRAVITY_ASSIST_PRESETS,
  sampleGravityAssistPoint,
  solveGravityAssistMission
} from '../src/astrodynamics/gravityAssist.js';
import { J2000_JD, MU_EARTH_KM3_S2 } from '../src/astrodynamics/constants.js';

test('dateToJulianDate matches exact J2000.0 epoch and round-trips cleanly', () => {
  const j2000Date = new Date('2000-01-01T12:00:00.000Z');
  const jd = dateToJulianDate(j2000Date);
  assert.equal(jd, J2000_JD);

  const roundTrip = julianDateToDate(jd);
  assert.equal(roundTrip.toISOString(), '2000-01-01T12:00:00.000Z');
});

test('solveKepler achieves < 1e-9 rad residual across circular to high-eccentricity orbits', () => {
  const eccentricities = [0, 0.0167, 0.0934, 0.2056, 0.65, 0.967];
  const anomalies = [-2.9, -1.2, -0.05, 0, 0.5, 1.7, 3.05];

  for (const e of eccentricities) {
    for (const M of anomalies) {
      const E = solveKepler(M, e);
      const residual = Math.abs(E - e * Math.sin(E) - M);
      assert.ok(
        residual < 1e-9,
        `Residual ${residual} exceeded 1e-9 for e=${e}, M=${M}`
      );
    }
  }
});

test('getPlanetState produces physically accurate NASA JPL heliocentric radii and speeds', () => {
  const jdNow = dateToJulianDate(new Date('2026-12-21T18:00:00Z'));

  const earth = getPlanetState('earth', jdNow);
  assert.ok(earth.rAU > 0.98 && earth.rAU < 1.02, `Earth rAU=${earth.rAU}`);
  assert.ok(earth.speedKmS > 29.2 && earth.speedKmS < 30.4, `Earth v=${earth.speedKmS}`);

  const mercury = getPlanetState('mercury', jdNow);
  assert.ok(mercury.rAU > 0.305 && mercury.rAU < 0.47, `Mercury rAU=${mercury.rAU}`);
  assert.ok(mercury.speedKmS > 38.5 && mercury.speedKmS < 59.5, `Mercury v=${mercury.speedKmS}`);

  const jupiter = getPlanetState('jupiter', jdNow);
  assert.ok(jupiter.rAU > 4.94 && jupiter.rAU < 5.47, `Jupiter rAU=${jupiter.rAU}`);
  assert.ok(jupiter.speedKmS > 12.4 && jupiter.speedKmS < 13.8, `Jupiter v=${jupiter.speedKmS}`);

  const pluto = getPlanetState('pluto', jdNow);
  assert.ok(pluto.rAU > 29.5 && pluto.rAU < 49.5, `Pluto rAU=${pluto.rAU}`);
  assert.ok(pluto.inclinationDeg > 16.5 && pluto.inclinationDeg < 17.8);
});

test('getCometHalleyState reaches ~0.586 AU at 1986 & 2061 perihelia and ~35.1 AU at aphelion', () => {
  const peri1986 = getCometHalleyState(2446470.95);
  assert.ok(Math.abs(peri1986.rAU - 0.586) < 0.01, `Perihelion rAU=${peri1986.rAU}`);
  assert.ok(peri1986.speedKmS > 53 && peri1986.speedKmS < 56, `Perihelion speed=${peri1986.speedKmS}`);

  const aphelion = getCometHalleyState(2446470.95 + 27510 / 2);
  assert.ok(Math.abs(aphelion.rAU - 35.08) < 0.15, `Aphelion rAU=${aphelion.rAU}`);
});

test('computeHohmannTransfer Earth -> Mars matches canonical astrodynamics values', () => {
  const jd = dateToJulianDate(new Date('2026-12-21T18:00:00Z'));
  const t = computeHohmannTransfer('earth', 'mars', jd);

  assert.equal(t.outbound, true);
  assert.ok(Math.abs(t.dv1KmS - 2.94) < 0.08, `Expected dv1 ~ 2.94 km/s, got ${t.dv1KmS}`);
  assert.ok(Math.abs(t.dv2KmS - 2.65) < 0.08, `Expected dv2 ~ 2.65 km/s, got ${t.dv2KmS}`);
  assert.ok(Math.abs(t.totalDvKmS - 5.59) < 0.12, `Expected total dv ~ 5.59 km/s, got ${t.totalDvKmS}`);
  assert.ok(Math.abs(t.tofDays - 259) < 3, `Expected TOF ~ 259 days, got ${t.tofDays}`);
  assert.ok(Math.abs(t.requiredPhaseDeg - 44.3) < 1.5, `Expected phase ~ 44.3 deg, got ${t.requiredPhaseDeg}`);

  const startPt = sampleTransferPoint(t, 0, 'true');
  const endPt = sampleTransferPoint(t, 1, 'true');
  assert.ok(Math.abs(startPt.rAU - t.r1AU) < 1e-4);
  assert.ok(Math.abs(endPt.rAU - t.r2AU) < 1e-4);
});

test('Stumpff functions C(z) and S(z) are continuous across z=0, elliptic, and hyperbolic regimes', () => {
  assert.ok(Math.abs(stumpffC(0) - 0.5) < 1e-12);
  assert.ok(Math.abs(stumpffS(0) - 1 / 6) < 1e-12);
  assert.ok(Math.abs(stumpffC(1e-7) - stumpffC(-1e-7)) < 1e-7);
  assert.ok(Math.abs(stumpffS(1e-7) - stumpffS(-1e-7)) < 1e-7);
  assert.ok(Math.abs(stumpffC(Math.PI * Math.PI) - 2 / (Math.PI * Math.PI)) < 1e-10);
});

test('Universal-variable 3D Lambert solver + Kepler propagation intercepts target Mars within < 1e-4 AU', () => {
  const launchJd = dateToJulianDate(new Date('2026-10-28T00:00:00Z'));
  const tofDays = 265;
  const plan = computeLambertTransfer('earth', 'mars', launchJd, tofDays);
  assert.ok(plan, 'Lambert solution should converge for 2026 Earth -> Mars transfer');
  assert.ok(plan.vInfDepKmS > 2.2 && plan.vInfDepKmS < 6.5, `vInfDep=${plan.vInfDepKmS}`);
  assert.ok(plan.c3Km2S2 > 6 && plan.c3Km2S2 < 45, `C3=${plan.c3Km2S2}`);

  // Propagate r1, v1 forward by tofDays and verify exact 3D rendezvous with r2!
  const arrived = propagateKepler(plan.r1, plan.v1, tofDays);
  const missAU = Math.hypot(
    arrived.r[0] - plan.r2[0],
    arrived.r[1] - plan.r2[1],
    arrived.r[2] - plan.r2[2]
  );
  assert.ok(missAU < 1e-4, `Expected 3D intercept miss < 1e-4 AU, got ${missAU}`);
});

test('computePorkchopGrid locates real low-energy Earth -> Mars optimal launch window', () => {
  const startJd = dateToJulianDate(new Date('2026-06-01T00:00:00Z'));
  const grid = computePorkchopGrid('earth', 'mars', startJd, {
    launchSpanDays: 820,
    minTofDays: 140,
    maxTofDays: 380,
    cols: 36,
    rows: 24
  });
  assert.ok(grid.best, 'Porkchop grid must find an optimal window');
  assert.ok(
    grid.best.totalDvKmS > 4.5 && grid.best.totalDvKmS < 8.5,
    `Expected realistic Earth->Mars optimal Δv ~5.5-7 km/s, got ${grid.best.totalDvKmS}`
  );
  assert.ok(
    grid.best.c3Km2S2 > 7 && grid.best.c3Km2S2 < 24,
    `Expected realistic Earth->Mars optimal C3 ~9-20 km²/s², got ${grid.best.c3Km2S2}`
  );
});

test('solveGravityAssistMission reproduces Voyager 2 1977–1989 Grand Tour 4-planet slingshot past Solar escape velocity', () => {
  const voyager2Preset = GRAVITY_ASSIST_PRESETS.find((p) => p.id === 'voyager2-grand-tour');
  const mission = solveGravityAssistMission(voyager2Preset);

  assert.equal(mission.legs.length, 4);
  assert.equal(mission.flybys.length, 3);
  assert.ok(mission.totalAssistKickKmS > 12, `Total assist kick = ${mission.totalAssistKickKmS}`);

  const jupFlyby = mission.flybys[0];
  assert.equal(jupFlyby.planetId, 'jupiter');
  assert.ok(jupFlyby.turningAngleDeg > 25 && jupFlyby.turningAngleDeg < 110, `Jup delta=${jupFlyby.turningAngleDeg}`);
  assert.ok(jupFlyby.helioSpeedGainKmS > 5, `Jup helio gain=${jupFlyby.helioSpeedGainKmS}`);

  const arrivalSample = sampleGravityAssistPoint(mission, 0.99, 'true');
  assert.ok(
    arrivalSample.aboveEscape,
    `Expected Voyager 2 above solar escape (${arrivalSample.speedKmS} vs ${arrivalSample.vEscKmS})`
  );
});

test('All curated multi-leg gravity-assist presets converge with valid flyby mechanics', () => {
  for (const preset of GRAVITY_ASSIST_PRESETS) {
    const mission = solveGravityAssistMission(preset);
    assert.ok(mission.legs.length >= 2);
    assert.ok(mission.profile.length > 30);
    for (const fb of mission.flybys) {
      assert.ok(Number.isFinite(fb.turningAngleDeg) && fb.turningAngleDeg > 1);
      assert.ok(Number.isFinite(fb.assistKickKmS) && fb.assistKickKmS > 0.5);
    }
  }
});

test('Geostationary Earth Orbit (GEO) Keplerian radius matches canonical 42,164 km', () => {
  const siderealDaySec = 86_164.0905;
  const rGeoKm = Math.cbrt((MU_EARTH_KM3_S2 * siderealDaySec * siderealDaySec) / (4 * Math.PI * Math.PI));
  assert.ok(Math.abs(rGeoKm - 42_164.17) < 2.0, `Expected GEO radius ~42,164 km, got ${rGeoKm}`);
});
