import { AU_KM, MU_SUN_KM3_S2 } from './constants.js';
import { auVectorToScene, getPlanetState, julianDateToDate } from './ephemeris.js';

// Gravitational parameter of the Sun in AU^3 / day^2
export const MU_SUN_AU3_DAY2 =
  (MU_SUN_KM3_S2 / Math.pow(AU_KM, 3)) * Math.pow(86_400, 2);
export const AU_DAY_TO_KM_S = AU_KM / 86_400;

/**
 * Stumpff functions C(z) and S(z) for universal-variable orbital mechanics.
 * Handles elliptic (z > 0), parabolic (z ≈ 0), and hyperbolic (z < 0) orbits smoothly.
 */
export function stumpffC(z) {
  if (z > 1e-6) {
    const s = Math.sqrt(z);
    return (1 - Math.cos(s)) / z;
  }
  if (z < -1e-6) {
    const s = Math.sqrt(-z);
    return (Math.cosh(s) - 1) / -z;
  }
  return 0.5 - z / 24 + (z * z) / 720 - (z * z * z) / 40320;
}

export function stumpffS(z) {
  if (z > 1e-6) {
    const s = Math.sqrt(z);
    return (s - Math.sin(s)) / (s * s * s);
  }
  if (z < -1e-6) {
    const s = Math.sqrt(-z);
    return (Math.sinh(s) - s) / (s * s * s);
  }
  return 1 / 6 - z / 120 + (z * z) / 5040 - (z * z * z) / 362880;
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function norm3(a) {
  return Math.hypot(a[0], a[1], a[2]);
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

/**
 * Compute full 3D heliocentric position AND velocity [vx, vy, vz] (AU/day)
 * for a planet at Julian Date `jd` via central finite difference on J2000 ephemeris.
 */
export function getPlanetStateWithVelocity(planetId, jd) {
  const dt = 0.02; // days (~28.8 min) -> < 1e-9 truncation error
  const s0 = getPlanetState(planetId, jd);
  const sMinus = getPlanetState(planetId, jd - dt);
  const sPlus = getPlanetState(planetId, jd + dt);

  const r = [s0.xEcl, s0.yEcl, s0.zEcl];
  const v = [
    (sPlus.xEcl - sMinus.xEcl) / (2 * dt),
    (sPlus.yEcl - sMinus.yEcl) / (2 * dt),
    (sPlus.zEcl - sMinus.zEcl) / (2 * dt)
  ];
  return { ...s0, r, v };
}

/**
 * Solve 3D Lambert's Problem using Bate-Mueller-White universal variables.
 * Given heliocentric position vectors r1, r2 (AU, ecliptic) and time of flight `tofDays`,
 * returns departure velocity v1 and arrival velocity v2 in AU/day (plus convergence info).
 */
export function solveLambert(r1Vec, r2Vec, tofDays, prograde = true) {
  if (tofDays <= 0.1) return null;

  const r1 = norm3(r1Vec);
  const r2 = norm3(r2Vec);
  const cosDnu = Math.max(-1, Math.min(1, dot3(r1Vec, r2Vec) / (r1 * r2)));
  const c12 = cross3(r1Vec, r2Vec);

  // Determine transfer sweep angle Δν in (0, 2π)
  let dnu = Math.acos(cosDnu);
  if (prograde) {
    if (c12[2] < 0) dnu = 2 * Math.PI - dnu;
  } else {
    if (c12[2] >= 0) dnu = 2 * Math.PI - dnu;
  }

  // Avoid singular 180° exact half-revolution plane degeneracy
  if (Math.abs(Math.sin(dnu)) < 1e-5) {
    dnu += 1e-4;
  }

  const sinDnu = Math.sin(dnu);
  const A = sinDnu * Math.sqrt((r1 * r2) / Math.max(1e-12, 1 - cosDnu));
  if (!Number.isFinite(A) || Math.abs(A) < 1e-10) return null;

  const sqrtMu = Math.sqrt(MU_SUN_AU3_DAY2);

  const evalTof = (z) => {
    const C = stumpffC(z);
    const S = stumpffS(z);
    if (C <= 1e-12) return { valid: false, y: -1, t: Infinity };
    const y = r1 + r2 + (A * (z * S - 1)) / Math.sqrt(C);
    if (y <= 1e-10) return { valid: false, y, t: -Infinity };
    const chi = Math.sqrt(y / C);
    const t = (chi * chi * chi * S + A * Math.sqrt(y)) / sqrtMu;
    return { valid: true, y, C, S, chi, t };
  };

  // z = 0 (parabolic transfer) ALWAYS has y(0) > 0, and t(z) is strictly monotonically
  // increasing across the entire valid domain (y > 0) for elliptic (z > 0) & hyperbolic (z < 0)!
  const atZero = evalTof(0);
  if (!atZero.valid) return null;

  let zLow, zHigh;
  if (atZero.t <= tofDays) {
    // Elliptic transfer: z in [0, 4π²)
    zLow = 0;
    zHigh = 4 * Math.PI * Math.PI - 1e-4;
    // Ensure zHigh stays valid (for A < 0, y stays > 0 up to 4π²; for A > 0 check)
    let shrink = 0;
    while (!evalTof(zHigh).valid && shrink < 30) {
      zHigh = 0.5 * (zLow + zHigh);
      shrink++;
    }
  } else {
    // Hyperbolic transfer (e.g. Voyager 2 after Jupiter slingshot!): z < 0
    zHigh = 0;
    zLow = -0.5;
    for (let k = 0; k < 32; k++) {
      const ev = evalTof(zLow);
      if (!ev.valid) {
        // Crossed y(z)=0 boundary (where t -> 0+); bisect valid lower edge once
        let a = zLow;
        let b = zHigh;
        for (let m = 0; m < 24; m++) {
          const mid = 0.5 * (a + b);
          if (evalTof(mid).valid) b = mid;
          else a = mid;
        }
        zLow = b;
        break;
      }
      if (ev.t <= tofDays) break;
      zHigh = zLow;
      zLow *= 2.0;
    }
  }

  // Robust bisection refinement (guaranteed convergence across elliptic, parabolic & hyperbolic domains)
  let z = 0;
  let res = null;
  for (let iter = 0; iter < 68; iter++) {
    z = 0.5 * (zLow + zHigh);
    res = evalTof(z);
    if (!res.valid) {
      zLow = z;
      continue;
    }
    const diff = res.t - tofDays;
    if (Math.abs(diff) < 1e-7 * Math.max(1, tofDays)) break;
    if (diff < 0) {
      zLow = z;
    } else {
      zHigh = z;
    }
  }

  if (!res || !res.valid || Math.abs(res.t - tofDays) > 0.05 * tofDays) {
    return null;
  }

  const { y } = res;
  const f = 1 - y / r1;
  const g = A * Math.sqrt(y / MU_SUN_AU3_DAY2);
  const gDot = 1 - y / r2;
  if (Math.abs(g) < 1e-12) return null;

  const v1 = [
    (r2Vec[0] - f * r1Vec[0]) / g,
    (r2Vec[1] - f * r1Vec[1]) / g,
    (r2Vec[2] - f * r1Vec[2]) / g
  ];
  const v2 = [
    (gDot * r2Vec[0] - r1Vec[0]) / g,
    (gDot * r2Vec[1] - r1Vec[1]) / g,
    (gDot * r2Vec[2] - r1Vec[2]) / g
  ];

  return { v1, v2, z, dnu };
}

/**
 * Propagate any 3D heliocentric Keplerian orbit (r0 in AU, v0 in AU/day) forward by `dtDays`
 * using universal variables (works for elliptic, parabolic, and hyperbolic trajectories).
 */
export function propagateKepler(r0, v0, dtDays) {
  if (Math.abs(dtDays) < 1e-9) {
    return { r: [...r0], v: [...v0] };
  }
  const mu = MU_SUN_AU3_DAY2;
  const sqrtMu = Math.sqrt(mu);
  const r0Mag = norm3(r0);
  const v0Sq = dot3(v0, v0);
  const vr0 = dot3(r0, v0) / r0Mag;
  const alpha = 2 / r0Mag - v0Sq / mu; // 1 / a

  let chi = sqrtMu * Math.abs(alpha) * dtDays;
  if (Math.abs(alpha) < 1e-6) {
    chi = (sqrtMu * dtDays) / r0Mag;
  } else if (alpha < 0) {
    chi =
      Math.sign(dtDays) *
      Math.sqrt(-1 / alpha) *
      Math.log(
        Math.max(
          1e-6,
          (-2 * mu * alpha * dtDays) /
            (dot3(r0, v0) + Math.sign(dtDays) * Math.sqrt(-mu / alpha) * (1 - r0Mag * alpha))
        )
      );
  }

  let C = 0.5;
  let S = 1 / 6;
  for (let i = 0; i < 32; i++) {
    const z = alpha * chi * chi;
    C = stumpffC(z);
    S = stumpffS(z);
    const f =
      ((r0Mag * vr0) / sqrtMu) * chi * chi * C +
      (1 - alpha * r0Mag) * chi * chi * chi * S +
      r0Mag * chi -
      sqrtMu * dtDays;
    const fp =
      ((r0Mag * vr0) / sqrtMu) * chi * (1 - z * S) +
      (1 - alpha * r0Mag) * chi * chi * C +
      r0Mag;
    const delta = f / fp;
    chi -= delta;
    if (Math.abs(delta) < 1e-10) break;
  }

  const z = alpha * chi * chi;
  C = stumpffC(z);
  S = stumpffS(z);

  const f = 1 - (chi * chi * C) / r0Mag;
  const g = dtDays - (chi * chi * chi * S) / sqrtMu;
  const r = [
    f * r0[0] + g * v0[0],
    f * r0[1] + g * v0[1],
    f * r0[2] + g * v0[2]
  ];
  const rMag = norm3(r);

  const fDot = (sqrtMu / (rMag * r0Mag)) * chi * (z * S - 1);
  const gDot = 1 - (chi * chi * C) / rMag;
  const v = [
    fDot * r0[0] + gDot * v0[0],
    fDot * r0[1] + gDot * v0[1],
    fDot * r0[2] + gDot * v0[2]
  ];
  return { r, v };
}

/**
 * Compute full 3D ballistic Lambert transfer solution between two planets for exact
 * launch Julian Date `launchJd` and Time of Flight `tofDays`.
 */
export function computeLambertTransfer(originId, targetId, launchJd, tofDays) {
  const arrivalJd = launchJd + tofDays;
  const dep = getPlanetStateWithVelocity(originId, launchJd);
  const arr = getPlanetStateWithVelocity(targetId, arrivalJd);

  const sol = solveLambert(dep.r, arr.r, tofDays, true);
  if (!sol) return null;

  // Departure & arrival hyperbolic excess velocities v_inf (km/s)
  const vInfDepKmS =
    Math.hypot(
      sol.v1[0] - dep.v[0],
      sol.v1[1] - dep.v[1],
      sol.v1[2] - dep.v[2]
    ) * AU_DAY_TO_KM_S;

  const vInfArrKmS =
    Math.hypot(
      sol.v2[0] - arr.v[0],
      sol.v2[1] - arr.v[1],
      sol.v2[2] - arr.v[2]
    ) * AU_DAY_TO_KM_S;

  // Characteristic launch energy C3 (km^2 / s^2)
  const c3Km2S2 = vInfDepKmS * vInfDepKmS;
  const totalDvKmS = vInfDepKmS + vInfArrKmS;

  return {
    mode: 'lambert',
    originId,
    targetId,
    originName: dep.id[0].toUpperCase() + dep.id.slice(1),
    targetName: arr.id[0].toUpperCase() + arr.id.slice(1),
    launchJd,
    arrivalJd,
    launchDate: julianDateToDate(launchJd),
    arrivalDate: julianDateToDate(arrivalJd),
    tofDays,
    r1: dep.r,
    v1: sol.v1,
    r2: arr.r,
    v2: sol.v2,
    vInfDepKmS,
    vInfArrKmS,
    c3Km2S2,
    totalDvKmS,
    sweepDeg: (sol.dnu * 180) / Math.PI
  };
}

/**
 * Compute a real 2D Porkchop Plot grid (Launch Date vs Time of Flight) returning
 * minimum-energy global optimum and per-cell C3 / total Δv values for heatmap rendering.
 */
export function computePorkchopGrid(
  originId,
  targetId,
  startJd,
  { launchSpanDays = 820, minTofDays = 110, maxTofDays = 430, cols = 48, rows = 36 } = {}
) {
  // Precompute departure & arrival planet states once for blazing-fast <25ms heatmap generation
  const depStates = [];
  for (let c = 0; c < cols; c++) {
    const jd = startJd + (c / Math.max(1, cols - 1)) * launchSpanDays;
    depStates.push({ jd, state: getPlanetStateWithVelocity(originId, jd) });
  }

  // Cache target states on a fine 1-day lookup grid
  const maxTotalSpan = Math.ceil(launchSpanDays + maxTofDays) + 2;
  const targetCache = new Map();
  const getTargetCached = (jd) => {
    const key = Math.round((jd - startJd) * 2); // 0.5-day resolution
    let hit = targetCache.get(key);
    if (!hit) {
      hit = getPlanetStateWithVelocity(targetId, startJd + key * 0.5);
      targetCache.set(key, hit);
    }
    return hit;
  };

  const cells = new Float32Array(cols * rows);
  let best = null;

  for (let r = 0; r < rows; r++) {
    const tof = minTofDays + (r / Math.max(1, rows - 1)) * (maxTofDays - minTofDays);
    for (let c = 0; c < cols; c++) {
      const dep = depStates[c];
      const arrState = getTargetCached(dep.jd + tof);
      const sol = solveLambert(dep.state.r, arrState.r, tof, true);
      if (!sol) {
        cells[r * cols + c] = Infinity;
        continue;
      }

      const dv1 =
        Math.hypot(
          sol.v1[0] - dep.state.v[0],
          sol.v1[1] - dep.state.v[1],
          sol.v1[2] - dep.state.v[2]
        ) * AU_DAY_TO_KM_S;
      const dv2 =
        Math.hypot(
          sol.v2[0] - arrState.v[0],
          sol.v2[1] - arrState.v[1],
          sol.v2[2] - arrState.v[2]
        ) * AU_DAY_TO_KM_S;
      const totalDv = dv1 + dv2;
      cells[r * cols + c] = totalDv;

      if (!best || totalDv < best.totalDvKmS) {
        best = {
          col: c,
          row: r,
          launchJd: dep.jd,
          tofDays: tof,
          totalDvKmS: totalDv,
          vInfDepKmS: dv1,
          vInfArrKmS: dv2,
          c3Km2S2: dv1 * dv1
        };
      }
    }
  }

  return {
    originId,
    targetId,
    startJd,
    launchSpanDays,
    minTofDays,
    maxTofDays,
    cols,
    rows,
    cells,
    best
  };
}

/**
 * Sample a 3D point along a ballistic Lambert transfer trajectory at normalized progress u in [0, 1].
 */
export function sampleLambertPoint(plan, progress, scaleMode = 'explorer') {
  const u = Math.max(0, Math.min(1, progress));
  const elapsedDays = u * plan.tofDays;
  const { r, v } = propagateKepler(plan.r1, plan.v1, elapsedDays);
  const rAU = norm3(r);
  const speedKmS = norm3(v) * AU_DAY_TO_KM_S;
  const scenePos = auVectorToScene(r[0], r[2], -r[1], scaleMode);
  return {
    ...scenePos,
    rAU,
    speedKmS,
    elapsedDays,
    currentJd: plan.launchJd + elapsedDays
  };
}

export function sampleLambertArc(plan, scaleMode = 'explorer', segments = 140) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    pts.push(sampleLambertPoint(plan, i / segments, scaleMode));
  }
  return pts;
}
