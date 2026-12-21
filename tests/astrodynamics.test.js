import test from 'node:test';
import assert from 'node:assert/strict';

import {
  dateToJulianDate,
  getPlanetState,
  julianDateToDate,
  solveKepler
} from '../src/astrodynamics/ephemeris.js';
import { computeHohmannTransfer, sampleTransferPoint } from '../src/astrodynamics/transfers.js';
import { J2000_JD } from '../src/astrodynamics/constants.js';

test('dateToJulianDate matches exact J2000.0 epoch and round-trips cleanly', () => {
  const j2000Date = new Date('2000-01-01T12:00:00.000Z');
  const jd = dateToJulianDate(j2000Date);
  assert.equal(jd, J2000_JD);

  const roundTrip = julianDateToDate(jd);
  assert.equal(roundTrip.toISOString(), '2000-01-01T12:00:00.000Z');
});

test('solveKepler achieves < 1e-9 rad residual across circular to high-eccentricity orbits', () => {
  const eccentricities = [0, 0.0167, 0.0934, 0.2056, 0.65, 0.92];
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

  const neptune = getPlanetState('neptune', jdNow);
  assert.ok(neptune.rAU > 29.7 && neptune.rAU < 30.5, `Neptune rAU=${neptune.rAU}`);
  assert.ok(neptune.speedKmS > 5.3 && neptune.speedKmS < 5.6, `Neptune v=${neptune.speedKmS}`);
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
