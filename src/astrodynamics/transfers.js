import {
  AU_KM,
  DEG_TO_RAD,
  MU_SUN_KM3_S2,
  PLANETS,
  RAD_TO_DEG
} from './constants.js';
import { auVectorToScene, getPlanetState, julianDateToDate } from './ephemeris.js';

const PLANET_MAP = new Map(PLANETS.map((p) => [p.id, p]));

/**
 * Compute classical heliocentric Hohmann transfer parameters between two planets.
 * Uses mean semi-major axes for canonical Δv & TOF, and real J2000 positions at `jd`
 * to orient the 3D transfer ellipse and estimate the next optimal launch window.
 */
export function computeHohmannTransfer(originId, targetId, jd) {
  const origin = PLANET_MAP.get(originId);
  const target = PLANET_MAP.get(targetId);
  if (!origin || !target || originId === targetId) {
    throw new Error(`Invalid transfer pair: ${originId} -> ${targetId}`);
  }

  const r1AU = origin.j2000.a;
  const r2AU = target.j2000.a;
  const r1Km = r1AU * AU_KM;
  const r2Km = r2AU * AU_KM;

  const aTransAU = 0.5 * (r1AU + r2AU);
  const aTransKm = aTransAU * AU_KM;
  const eTrans = Math.abs(r2AU - r1AU) / (r2AU + r1AU);

  // Circular orbital velocities & transfer periapsis/apoapsis velocities
  const v1Circ = Math.sqrt(MU_SUN_KM3_S2 / r1Km);
  const v2Circ = Math.sqrt(MU_SUN_KM3_S2 / r2Km);
  const vTransDep = Math.sqrt(MU_SUN_KM3_S2 * (2 / r1Km - 1 / aTransKm));
  const vTransArr = Math.sqrt(MU_SUN_KM3_S2 * (2 / r2Km - 1 / aTransKm));

  const dv1KmS = Math.abs(vTransDep - v1Circ);
  const dv2KmS = Math.abs(v2Circ - vTransArr);
  const totalDvKmS = dv1KmS + dv2KmS;

  // Half-period of the transfer ellipse
  const tofSeconds = Math.PI * Math.sqrt(Math.pow(aTransKm, 3) / MU_SUN_KM3_S2);
  const tofDays = tofSeconds / 86_400;

  // Angular motion of target during transfer -> required launch phase angle
  const n1DegPerDay = 360 / origin.orbitalPeriodDays;
  const n2DegPerDay = 360 / target.orbitalPeriodDays;
  const targetSweepDeg = n2DegPerDay * tofDays;
  let requiredPhaseDeg = 180 - targetSweepDeg;
  // Normalize to [-180, 180]
  requiredPhaseDeg = ((((requiredPhaseDeg + 180) % 360) + 360) % 360) - 180;

  // Real current planet longitudes at jd
  const originState = getPlanetState(originId, jd);
  const targetState = getPlanetState(targetId, jd);
  let currentPhaseDeg = targetState.eclipticLonDeg - originState.eclipticLonDeg;
  currentPhaseDeg = ((((currentPhaseDeg + 180) % 360) + 360) % 360) - 180;

  // Relative angular drift (target - origin) in deg/day
  const relRateDegPerDay = n2DegPerDay - n1DegPerDay;
  let deltaPhase = requiredPhaseDeg - currentPhaseDeg;
  if (relRateDegPerDay < 0) {
    while (deltaPhase > 0) deltaPhase -= 360;
  } else {
    while (deltaPhase < 0) deltaPhase += 360;
  }
  const daysToNextWindow = Math.abs(deltaPhase / relRateDegPerDay);
  const nextWindowDate = julianDateToDate(jd + daysToNextWindow);

  // Synodic period
  const synodicDays = Math.abs(360 / relRateDegPerDay);

  return {
    originId,
    targetId,
    originName: origin.name,
    targetName: target.name,
    outbound: r2AU > r1AU,
    r1AU,
    r2AU,
    aTransAU,
    eTrans,
    dv1KmS,
    dv2KmS,
    totalDvKmS,
    tofDays,
    requiredPhaseDeg,
    currentPhaseDeg,
    daysToNextWindow,
    nextWindowDate,
    synodicDays,
    departureLonRad: originState.eclipticLonDeg * DEG_TO_RAD,
    departureR1AU: originState.rAU,
    arrivalR2AU: targetState.rAU,
    originInclinationRad: origin.j2000.I * DEG_TO_RAD,
    targetInclinationRad: target.j2000.I * DEG_TO_RAD,
    launchJd: jd
  };
}

/**
 * Sample a point along the 3D Hohmann transfer ellipse for progress u in [0, 1]
 * (true anomaly from 0 to π for outbound, or π to 2π for inbound).
 */
export function sampleTransferPoint(transfer, progress, scaleMode = 'explorer') {
  const u = Math.max(0, Math.min(1, progress));
  const r1 = transfer.r1AU;
  const r2 = transfer.r2AU;
  const a = transfer.aTransAU;
  const e = transfer.eTrans;

  // Semi-latus rectum p = a * (1 - e^2)
  const p = a * (1 - e * e);

  // True anomaly nu sweeps 0 -> PI (outbound, perihelion->aphelion)
  // or PI -> 2*PI (inbound, aphelion->perihelion)
  const nu = transfer.outbound ? u * Math.PI : Math.PI + u * Math.PI;
  const rAU = p / (1 + e * Math.cos(nu));

  // Heliocentric ecliptic longitude starts at departure planet longitude
  const lon = transfer.departureLonRad + u * Math.PI;

  // Gentle inclination plane-change blend across transfer
  const xEcl = rAU * Math.cos(lon);
  const yEcl = rAU * Math.sin(lon);
  const zEcl =
    Math.sin(u * Math.PI) *
    0.5 *
    (transfer.targetInclinationRad - transfer.originInclinationRad) *
    rAU;

  // Instantaneous heliocentric speed along transfer via vis-viva
  const speedKmS = Math.sqrt(
    Math.max(0, MU_SUN_KM3_S2 * (2 / (rAU * AU_KM) - 1 / (a * AU_KM)))
  );

  const scenePos = auVectorToScene(xEcl, zEcl, -yEcl, scaleMode);
  return {
    ...scenePos,
    rAU,
    speedKmS,
    elapsedDays: u * transfer.tofDays,
    lonDeg: ((lon * RAD_TO_DEG) % 360 + 360) % 360
  };
}

export function sampleTransferArc(transfer, scaleMode = 'explorer', segments = 128) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    pts.push(sampleTransferPoint(transfer, i / segments, scaleMode));
  }
  return pts;
}
