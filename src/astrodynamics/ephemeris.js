import {
  AU_KM,
  COMET_HALLEY,
  DEG_TO_RAD,
  J2000_JD,
  MU_SUN_KM3_S2,
  PLANETS,
  RAD_TO_DEG,
  SCALE_CONFIG
} from './constants.js';

const PLANET_MAP = new Map(PLANETS.map((p) => [p.id, p]));

/**
 * Convert a JS Date (UTC) to Julian Ephemeris Date.
 * J2000.0 (2000-01-01T12:00:00Z) === 2451545.0.
 */
export function dateToJulianDate(date) {
  const ms = date instanceof Date ? date.getTime() : Number(date);
  return ms / 86_400_000 + 2440587.5;
}

export function julianDateToDate(jd) {
  return new Date((jd - 2440587.5) * 86_400_000);
}

export function formatUtcEpoch(jd) {
  const d = julianDateToDate(jd);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`;
}

/**
 * Solve Kepler's equation M = E - e * sin(E) for eccentric anomaly E (radians)
 * using Newton-Raphson iteration.
 */
export function solveKepler(meanAnomalyRad, eccentricity) {
  const twoPi = Math.PI * 2;
  let M = ((meanAnomalyRad + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  let E = eccentricity < 0.8 ? M + eccentricity * Math.sin(M) : Math.PI * Math.sign(M || 1);

  for (let i = 0; i < 20; i++) {
    const f = E - eccentricity * Math.sin(E) - M;
    const fp = 1 - eccentricity * Math.cos(E);
    const delta = f / fp;
    E -= delta;
    if (Math.abs(delta) < 1e-11) break;
  }
  return E;
}

/**
 * Compute NASA JPL J2000 heliocentric ecliptic state for a planet at Julian Date `jd`.
 * Three.js world convention:
 *   x = +x_ecl (Vernal Equinox)
 *   y = +z_ecl (North Ecliptic Pole)
 *   z = -y_ecl (right-handed counter-clockwise orbits viewed from +Y)
 */
export function getPlanetState(planetId, jd) {
  const planet = PLANET_MAP.get(planetId);
  if (!planet) {
    throw new Error(`Unknown planet id: ${planetId}`);
  }
  const el = planet.j2000;
  const T = (jd - J2000_JD) / 36525.0;

  const a = el.a + el.aDot * T;
  const e = el.e + el.eDot * T;
  const I = (el.I + el.IDot * T) * DEG_TO_RAD;
  const L = (el.L + el.LDot * T) * DEG_TO_RAD;
  const wBar = (el.wBar + el.wBarDot * T) * DEG_TO_RAD;
  const O = (el.O + el.ODot * T) * DEG_TO_RAD;

  const omega = wBar - O; // argument of perihelion
  const M = L - wBar; // mean anomaly
  const E = solveKepler(M, e);

  // Orbital plane coordinates (AU)
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const xOrb = a * (cosE - e);
  const yOrb = a * Math.sqrt(Math.max(0, 1 - e * e)) * sinE;

  // Rotate from perifocal to J2000 ecliptic Cartesian coordinates
  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosW = Math.cos(omega);
  const sinW = Math.sin(omega);
  const cosI = Math.cos(I);
  const sinI = Math.sin(I);

  const xEcl =
    (cosW * cosO - sinW * sinO * cosI) * xOrb +
    (-sinW * cosO - cosW * sinO * cosI) * yOrb;
  const yEcl =
    (cosW * sinO + sinW * cosO * cosI) * xOrb +
    (-sinW * sinO + cosW * cosO * cosI) * yOrb;
  const zEcl = sinW * sinI * xOrb + cosW * sinI * yOrb;

  const rAU = Math.hypot(xEcl, yEcl, zEcl);
  const rKm = rAU * AU_KM;
  const aKm = a * AU_KM;
  // Vis-viva equation: v = sqrt(mu * (2/r - 1/a))
  const speedKmS = Math.sqrt(Math.max(0, MU_SUN_KM3_S2 * (2 / rKm - 1 / aKm)));

  const trueAnomalyRad = Math.atan2(yOrb, xOrb);
  const eclipticLonDeg = ((Math.atan2(yEcl, xEcl) * RAD_TO_DEG) % 360 + 360) % 360;

  return {
    id: planetId,
    // Astronomical ecliptic AU
    xEcl,
    yEcl,
    zEcl,
    // Three.js scene axes in AU (counter-clockwise in XZ plane from +Y)
    xAU: xEcl,
    yAU: zEcl,
    zAU: -yEcl,
    rAU,
    aAU: a,
    e,
    inclinationDeg: I * RAD_TO_DEG,
    speedKmS,
    trueAnomalyDeg: ((trueAnomalyRad * RAD_TO_DEG) % 360 + 360) % 360,
    eclipticLonDeg,
    lightTimeMinutes: (rKm / 299_792.458) / 60
  };
}

/**
 * Map a heliocentric AU vector into scene render coordinates
 * according to the active scale mode ('explorer' | 'true').
 */
export function auVectorToScene(xAU, yAU, zAU, scaleMode = 'explorer') {
  const r = Math.hypot(xAU, yAU, zAU);
  if (r < 1e-12) return { x: 0, y: 0, z: 0 };

  if (scaleMode === 'true') {
    const unitsPerAU = AU_KM / SCALE_CONFIG.trueScale.kmPerUnit;
    return {
      x: xAU * unitsPerAU,
      y: yAU * unitsPerAU,
      z: zAU * unitsPerAU
    };
  }

  const { orbitOffset, orbitScale, orbitExponent } = SCALE_CONFIG.explorer;
  const mappedR = orbitOffset + orbitScale * Math.pow(r, orbitExponent);
  const ratio = mappedR / r;
  return {
    x: xAU * ratio,
    y: yAU * ratio,
    z: zAU * ratio
  };
}

export function getPlanetRenderRadius(planetId, scaleMode = 'explorer') {
  if (scaleMode === 'true') {
    const p = PLANET_MAP.get(planetId);
    return p ? p.radiusKm / SCALE_CONFIG.trueScale.kmPerUnit : 0.5;
  }
  return SCALE_CONFIG.explorer.planetRadii[planetId] ?? 1.2;
}

export function getSunRenderRadius(scaleMode = 'explorer') {
  if (scaleMode === 'true') {
    return 695_700 / SCALE_CONFIG.trueScale.kmPerUnit;
  }
  return SCALE_CONFIG.explorer.sunRadius;
}

/**
 * Sample an entire closed Keplerian orbit in scene coordinates for rendering orbit paths.
 */
export function samplePlanetOrbitPoints(planetId, jd, scaleMode = 'explorer', segments = 256) {
  const planet = PLANET_MAP.get(planetId);
  if (!planet) return [];
  const el = planet.j2000;
  const T = (jd - J2000_JD) / 36525.0;

  const a = el.a + el.aDot * T;
  const e = el.e + el.eDot * T;
  const I = (el.I + el.IDot * T) * DEG_TO_RAD;
  const wBar = (el.wBar + el.wBarDot * T) * DEG_TO_RAD;
  const O = (el.O + el.ODot * T) * DEG_TO_RAD;
  const omega = wBar - O;

  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosW = Math.cos(omega);
  const sinW = Math.sin(omega);
  const cosI = Math.cos(I);
  const sinI = Math.sin(I);
  const bFactor = Math.sqrt(Math.max(0, 1 - e * e));

  const points = [];
  for (let i = 0; i <= segments; i++) {
    const E = (i / segments) * Math.PI * 2;
    const xOrb = a * (Math.cos(E) - e);
    const yOrb = a * bFactor * Math.sin(E);

    const xEcl =
      (cosW * cosO - sinW * sinO * cosI) * xOrb +
      (-sinW * cosO - cosW * sinO * cosI) * yOrb;
    const yEcl =
      (cosW * sinO + sinW * cosO * cosI) * xOrb +
      (-sinW * sinO + cosW * cosO * cosI) * yOrb;
    const zEcl = sinW * sinI * xOrb + cosW * sinI * yOrb;

    points.push(auVectorToScene(xEcl, zEcl, -yEcl, scaleMode));
  }
  return points;
}

/**
 * Compute real heliocentric Keplerian state for Comet 1P/Halley at Julian Date `jd`.
 */
export function getCometHalleyState(jd) {
  const { a, e, I: iDeg, omega: wDeg, O: oDeg, tpJd, periodDays } = COMET_HALLEY.elements;
  const I = iDeg * DEG_TO_RAD;
  const omega = wDeg * DEG_TO_RAD;
  const O = oDeg * DEG_TO_RAD;

  const M = ((jd - tpJd) / periodDays) * Math.PI * 2;
  const E = solveKepler(M, e);

  const xOrb = a * (Math.cos(E) - e);
  const yOrb = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E);

  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosW = Math.cos(omega);
  const sinW = Math.sin(omega);
  const cosI = Math.cos(I);
  const sinI = Math.sin(I);

  const xEcl =
    (cosW * cosO - sinW * sinO * cosI) * xOrb +
    (-sinW * cosO - cosW * sinO * cosI) * yOrb;
  const yEcl =
    (cosW * sinO + sinW * cosO * cosI) * xOrb +
    (-sinW * sinO + cosW * cosO * cosI) * yOrb;
  const zEcl = sinW * sinI * xOrb + cosW * sinI * yOrb;

  const rAU = Math.hypot(xEcl, yEcl, zEcl);
  const speedKmS = Math.sqrt(Math.max(0, MU_SUN_KM3_S2 * (2 / (rAU * AU_KM) - 1 / (a * AU_KM))));

  return {
    id: 'halley',
    xEcl,
    yEcl,
    zEcl,
    xAU: xEcl,
    yAU: zEcl,
    zAU: -yEcl,
    rAU,
    aAU: a,
    e,
    inclinationDeg: iDeg,
    speedKmS,
    lightTimeMinutes: ((rAU * AU_KM) / 299_792.458) / 60
  };
}

export function sampleCometHalleyOrbitPoints(scaleMode = 'explorer', segments = 320) {
  const { a, e, I: iDeg, omega: wDeg, O: oDeg } = COMET_HALLEY.elements;
  const I = iDeg * DEG_TO_RAD;
  const omega = wDeg * DEG_TO_RAD;
  const O = oDeg * DEG_TO_RAD;
  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosW = Math.cos(omega);
  const sinW = Math.sin(omega);
  const cosI = Math.cos(I);
  const sinI = Math.sin(I);
  const bFactor = Math.sqrt(Math.max(0, 1 - e * e));

  const points = [];
  for (let i = 0; i <= segments; i++) {
    const E = (i / segments) * Math.PI * 2;
    const xOrb = a * (Math.cos(E) - e);
    const yOrb = a * bFactor * Math.sin(E);
    const xEcl =
      (cosW * cosO - sinW * sinO * cosI) * xOrb +
      (-sinW * cosO - cosW * sinO * cosI) * yOrb;
    const yEcl =
      (cosW * sinO + sinW * cosO * cosI) * xOrb +
      (-sinW * sinO + cosW * cosO * cosI) * yOrb;
    const zEcl = sinW * sinI * xOrb + cosW * sinI * yOrb;
    points.push(auVectorToScene(xEcl, zEcl, -yEcl, scaleMode));
  }
  return points;
}

/**
 * Compute moon relative position around its parent planet in scene coordinates.
 */
export function getMoonRelativeScenePos(moon, jd, scaleMode = 'explorer') {
  const daysSinceJ2000 = jd - J2000_JD;
  const angle =
    moon.phase0Deg * DEG_TO_RAD +
    (daysSinceJ2000 / moon.periodDays) * Math.PI * 2;
  const inc = moon.inclinationDeg * DEG_TO_RAD;

  const radius =
    scaleMode === 'true'
      ? moon.orbitKm / SCALE_CONFIG.trueScale.kmPerUnit
      : moon.explorerOrbitRadius;

  const x = Math.cos(angle) * radius;
  const zRaw = -Math.sin(angle) * radius;
  const y = -zRaw * Math.sin(inc);
  const z = zRaw * Math.cos(inc);

  return { x, y, z, radius };
}
