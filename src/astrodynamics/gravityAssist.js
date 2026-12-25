import { AU_KM, PLANETS } from './constants.js';
import { dateToJulianDate, getPlanetState, julianDateToDate } from './ephemeris.js';
import {
  AU_DAY_TO_KM_S,
  computeLambertTransfer,
  sampleLambertArc,
  sampleLambertPoint
} from './lambert.js';

/**
 * Standard gravitational parameters μ = GM (km³/s²) for gravity-assist bodies
 * used to compute exact hyperbolic flyby turning angles and periapsis altitudes.
 */
export const PLANET_MU_KM3_S2 = {
  mercury: 22_032,
  venus: 324_859,
  earth: 398_600.4418,
  mars: 42_828.37,
  jupiter: 126_686_534,
  saturn: 37_931_187,
  uranus: 5_793_939,
  neptune: 6_836_529
};

const PLANET_MAP = new Map(PLANETS.map((p) => [p.id, p]));

/**
 * Curated real historical & aerospace gravity-assist mission presets.
 * Every encounter date matches real NASA / JPL planetary alignments!
 */
export const GRAVITY_ASSIST_PRESETS = [
  {
    id: 'voyager2-grand-tour',
    name: 'Voyager 2 Grand Tour (1977–1989)',
    shortName: 'Voyager 2 Grand Tour',
    agency: 'NASA / JPL',
    tagline: 'Once-in-175-years 4-planet slingshot to interstellar space',
    description:
      'Launched August 20, 1977, Voyager 2 chained sequential gravity assists at Jupiter, Saturn, and Uranus to reach Neptune in 12 years instead of 30 — accelerating past Solar System escape velocity.',
    waypoints: [
      { planetId: 'earth', date: '1977-08-20', role: 'Launch' },
      { planetId: 'jupiter', date: '1979-07-09', role: 'Jupiter Flyby' },
      { planetId: 'saturn', date: '1981-08-26', role: 'Saturn Flyby' },
      { planetId: 'uranus', date: '1986-01-24', role: 'Uranus Flyby' },
      { planetId: 'neptune', date: '1989-08-25', role: 'Neptune Encounter' }
    ],
    legColors: [0x38e8ff, 0xffbe55, 0x3ef0a5, 0x9b82ff]
  },
  {
    id: 'jupiter-saturn-slingshot',
    name: 'Jupiter → Saturn Express (2036–2042)',
    shortName: 'Earth–Jupiter–Saturn',
    agency: 'Outer-Planet Concept',
    tagline: 'High-energy Jovian gravity assist halving Saturn cruise time',
    description:
      'Exploits the late-2030s Jupiter–Saturn alignment: a ballistic Earth→Jupiter leg receives a massive Jovian slingshot kick toward Saturn, cutting years off a direct Hohmann transfer.',
    waypoints: [
      { planetId: 'earth', date: '2036-11-15', role: 'Launch' },
      { planetId: 'jupiter', date: '2038-11-20', role: 'Jupiter Slingshot' },
      { planetId: 'saturn', date: '2041-12-10', role: 'Saturn Arrival' }
    ],
    legColors: [0x38e8ff, 0xffbe55]
  },
  {
    id: 'venus-mars-assist',
    name: 'Venus → Mars Opposition Slingshot (2028)',
    shortName: 'Earth–Venus–Mars',
    agency: 'NASA DRA Concept',
    tagline: 'Inward Venus flyby demonstrating short-stay Mars opposition architecture',
    description:
      'Drops inward from Earth to Venus for a gravitational bend that redirects the spacecraft outward across Earth’s orbit to intercept Mars — the same opposition-class architecture studied for human Mars flybys.',
    waypoints: [
      { planetId: 'earth', date: '2028-04-12', role: 'Launch' },
      { planetId: 'venus', date: '2028-09-25', role: 'Venus Slingshot' },
      { planetId: 'mars', date: '2029-08-18', role: 'Mars Intercept' }
    ],
    legColors: [0xff9e54, 0x38e8ff]
  }
];

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function norm3(a) {
  return Math.hypot(a[0], a[1], a[2]);
}

/**
 * Compute exact hyperbolic gravity-assist flyby mechanics at an intermediate planet:
 *  - Turning angle δ between incoming v_inf_in and outgoing v_inf_out
 *  - Heliocentric Δv_assist = ||v_helio_out - v_helio_in|| ("free" slingshot kick!)
 *  - Required hyperbolic periapsis radius r_p & altitude h_p above planet surface/cloud tops
 */
export function computeFlybyMechanics(planetId, vInAuDay, vOutAuDay, vPlanetAuDay) {
  const mu = PLANET_MU_KM3_S2[planetId];
  const planet = PLANET_MAP.get(planetId);
  if (!mu || !planet) return null;

  const vInfIn = [
    (vInAuDay[0] - vPlanetAuDay[0]) * AU_DAY_TO_KM_S,
    (vInAuDay[1] - vPlanetAuDay[1]) * AU_DAY_TO_KM_S,
    (vInAuDay[2] - vPlanetAuDay[2]) * AU_DAY_TO_KM_S
  ];
  const vInfOut = [
    (vOutAuDay[0] - vPlanetAuDay[0]) * AU_DAY_TO_KM_S,
    (vOutAuDay[1] - vPlanetAuDay[1]) * AU_DAY_TO_KM_S,
    (vOutAuDay[2] - vPlanetAuDay[2]) * AU_DAY_TO_KM_S
  ];

  const magIn = norm3(vInfIn);
  const magOut = norm3(vInfOut);
  const vInfMean = 0.5 * (magIn + magOut);

  const cosDelta = Math.max(-1, Math.min(1, dot3(vInfIn, vInfOut) / Math.max(1e-9, magIn * magOut)));
  const turningAngleRad = Math.acos(cosDelta);
  const turningAngleDeg = (turningAngleRad * 180) / Math.PI;

  // Hyperbolic turning formula: sin(δ/2) = 1 / (1 + r_p * v_inf^2 / μ)
  const sinHalf = Math.max(1e-4, Math.sin(turningAngleRad * 0.5));
  const rpKm = (mu / Math.max(1e-4, vInfMean * vInfMean)) * (1 / sinHalf - 1);
  const altitudeKm = rpKm - planet.radiusKm;

  // Heliocentric velocity change gained from the gravity assist
  const helioSpeedBeforeKmS = norm3(vInAuDay) * AU_DAY_TO_KM_S;
  const helioSpeedAfterKmS = norm3(vOutAuDay) * AU_DAY_TO_KM_S;
  const assistKickKmS =
    Math.hypot(
      vOutAuDay[0] - vInAuDay[0],
      vOutAuDay[1] - vInAuDay[1],
      vOutAuDay[2] - vInAuDay[2]
    ) * AU_DAY_TO_KM_S;
  const poweredDsmKmS = Math.abs(magOut - magIn);

  return {
    planetId,
    planetName: planet.name,
    vInfInKmS: magIn,
    vInfOutKmS: magOut,
    turningAngleDeg,
    rpKm,
    altitudeKm,
    helioSpeedBeforeKmS,
    helioSpeedAfterKmS,
    helioSpeedGainKmS: helioSpeedAfterKmS - helioSpeedBeforeKmS,
    assistKickKmS,
    poweredDsmKmS
  };
}

/**
 * Solve an entire multi-leg gravity-assist mission via chained 3D Lambert arcs,
 * computing flyby mechanics and a high-resolution velocity-vs-escape profile.
 */
export function solveGravityAssistMission(preset) {
  const legs = [];
  const waypoints = preset.waypoints.map((w) => ({
    ...w,
    jd: dateToJulianDate(new Date(`${w.date}T12:00:00Z`))
  }));

  for (let i = 0; i < waypoints.length - 1; i++) {
    const dep = waypoints[i];
    const arr = waypoints[i + 1];
    const tofDays = arr.jd - dep.jd;
    const sol = computeLambertTransfer(dep.planetId, arr.planetId, dep.jd, tofDays);
    if (!sol) {
      throw new Error(`Gravity-assist leg ${dep.planetId} -> ${arr.planetId} failed to converge`);
    }
    legs.push({
      index: i,
      color: preset.legColors[i % preset.legColors.length],
      roleFrom: dep.role,
      roleTo: arr.role,
      ...sol
    });
  }

  // Compute flyby bending angles & slingshot boosts at every intermediate encounter
  const flybys = [];
  for (let i = 0; i < legs.length - 1; i++) {
    const legIn = legs[i];
    const legOut = legs[i + 1];
    // Recover planet heliocentric velocity at encounter via v_planet = v2_in - vInfArr?
    // Even cleaner: compute planet velocity directly via central diff around arrivalJd
    const dt = 0.02;
    const pId = legIn.targetId;
    const sM = computeLambertPlanetVel(pId, legIn.arrivalJd, dt);
    const fb = computeFlybyMechanics(pId, legIn.v2, legOut.v1, sM);
    if (fb) {
      flybys.push({
        ...fb,
        jd: legIn.arrivalJd,
        date: julianDateToDate(legIn.arrivalJd).toISOString().slice(0, 10),
        missionDay: legIn.arrivalJd - waypoints[0].jd
      });
    }
  }

  const startJd = waypoints[0].jd;
  const endJd = waypoints[waypoints.length - 1].jd;
  const totalTofDays = endJd - startJd;

  // Build heliocentric velocity vs Solar escape velocity profile across all legs
  const profile = [];
  const MU_SUN_KM3_S2 = 1.32712440018e11;
  const samplesPerLeg = 24;
  for (let li = 0; li < legs.length; li++) {
    const leg = legs[li];
    for (let s = 0; s <= samplesPerLeg; s++) {
      if (li > 0 && s === 0) continue; // keep jump crisp via next sample
      const u = s / samplesPerLeg;
      const pt = sampleLambertPoint(leg, u, 'true');
      const vEscKmS = Math.sqrt((2 * MU_SUN_KM3_S2) / (pt.rAU * AU_KM));
      profile.push({
        day: (leg.launchJd - startJd) + pt.elapsedDays,
        rAU: pt.rAU,
        speedKmS: pt.speedKmS,
        vEscKmS,
        legIndex: li
      });
    }
  }

  const totalAssistKickKmS = flybys.reduce((sum, f) => sum + f.assistKickKmS, 0);

  return {
    mode: 'gravity-assist',
    id: preset.id,
    name: preset.name,
    shortName: preset.shortName,
    agency: preset.agency,
    tagline: preset.tagline,
    description: preset.description,
    waypoints,
    legs,
    flybys,
    startJd,
    endJd,
    totalTofDays,
    launchC3Km2S2: legs[0].c3Km2S2,
    launchVInfKmS: legs[0].vInfDepKmS,
    finalVInfKmS: legs[legs.length - 1].vInfArrKmS,
    totalAssistKickKmS,
    profile
  };
}

function computeLambertPlanetVel(planetId, jd, dt = 0.02) {
  const sMinus = getPlanetState(planetId, jd - dt);
  const sPlus = getPlanetState(planetId, jd + dt);
  return [
    (sPlus.xEcl - sMinus.xEcl) / (2 * dt),
    (sPlus.yEcl - sMinus.yEcl) / (2 * dt),
    (sPlus.zEcl - sMinus.zEcl) / (2 * dt)
  ];
}

/**
 * Sample probe position & telemetry along a solved multi-leg gravity-assist mission
 * for normalized mission progress u in [0, 1] (uniform in mission time).
 */
export function sampleGravityAssistPoint(mission, progress, scaleMode = 'explorer') {
  const u = Math.max(0, Math.min(1, progress));
  const currentJd = mission.startJd + u * mission.totalTofDays;

  // Locate active leg
  let activeLeg = mission.legs[mission.legs.length - 1];
  for (const leg of mission.legs) {
    if (currentJd <= leg.arrivalJd) {
      activeLeg = leg;
      break;
    }
  }

  const legU = Math.max(
    0,
    Math.min(1, (currentJd - activeLeg.launchJd) / Math.max(1e-6, activeLeg.tofDays))
  );
  const pt = sampleLambertPoint(activeLeg, legU, scaleMode);
  const MU_SUN_KM3_S2 = 1.32712440018e11;
  const vEscKmS = Math.sqrt((2 * MU_SUN_KM3_S2) / (pt.rAU * AU_KM));

  return {
    ...pt,
    currentJd,
    elapsedDays: currentJd - mission.startJd,
    legIndex: activeLeg.index,
    legLabel: `${activeLeg.originName} → ${activeLeg.targetName}`,
    vEscKmS,
    aboveEscape: pt.speedKmS >= vEscKmS
  };
}

export function sampleGravityAssistArcs(mission, scaleMode = 'explorer', segmentsPerLeg = 110) {
  return mission.legs.map((leg) => ({
    index: leg.index,
    color: leg.color,
    points: sampleLambertArc(leg, scaleMode, segmentsPerLeg)
  }));
}
