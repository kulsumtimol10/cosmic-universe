// Float64 orbital mechanics solver & dynamic comet tail generator
import { SOLAR_BODIES, SOL_ORIGIN, OVERVIEW_TARGETS, NEBULA_CATALOG, GALAXY_CATALOG } from '../catalog/index.js';

export function updateOrbitalPositions(bodyPositions, simTime) {
  for (const b of SOLAR_BODIES) {
    if (b.parent) continue;
    if (b.orbitR === 0) {
      bodyPositions.set(b.id, [SOL_ORIGIN[0], SOL_ORIGIN[1], SOL_ORIGIN[2]]);
      continue;
    }
    const ang = b.phase + simTime * b.speed;
    const ecc = b.ecc || 0;
    const incl = b.incl || 0;
    const rx = (Math.cos(ang) - ecc) * b.orbitR;
    const rz = Math.sin(ang) * b.orbitR * Math.sqrt(1 - ecc * ecc);
    bodyPositions.set(b.id, [
      SOL_ORIGIN[0] + rx,
      SOL_ORIGIN[1] + rz * Math.sin(incl),
      SOL_ORIGIN[2] + rz * Math.cos(incl)
    ]);
  }

  for (const b of SOLAR_BODIES) {
    if (!b.parent) continue;
    const pPos = bodyPositions.get(b.parent);
    const ang = b.phase + simTime * b.speed;
    const incl = b.incl || 0;
    const rx = Math.cos(ang) * b.orbitR;
    const rz = Math.sin(ang) * b.orbitR;
    bodyPositions.set(b.id, [
      pPos[0] + rx,
      pPos[1] + rz * Math.sin(incl),
      pPos[2] + rz * Math.cos(incl)
    ]);
  }

  for (const o of OVERVIEW_TARGETS) bodyPositions.set(o.id, o.pos);
  for (const n of NEBULA_CATALOG) bodyPositions.set(n.id, n.pos);
  for (const g of GALAXY_CATALOG) bodyPositions.set(g.id, g.pos);
}

export function updateCometTailBuffer(gl, cometTail, cometPos, eyePos) {
  let ax = cometPos[0] - SOL_ORIGIN[0];
  let ay = cometPos[1] - SOL_ORIGIN[1];
  let az = cometPos[2] - SOL_ORIGIN[2];
  const distSun = Math.hypot(ax, ay, az) || 1;
  ax /= distSun; ay /= distSun; az /= distSun;

  const tailLen = Math.max(8.0, Math.min(28.0, 420.0 / (distSun + 8.0)));
  const bright = Math.max(0.25, Math.min(1.6, 55.0 / (distSun + 15.0)));
  const crx = cometPos[0] - eyePos[0];
  const cry = cometPos[1] - eyePos[1];
  const crz = cometPos[2] - eyePos[2];
  const tx = -az, ty = 0.08, tz = ax;
  const data = cometTail.data;

  for (let i = 0; i < 60; i++) {
    const f = i / 59;
    // Electric-blue ion plasma tail aligned directly anti-solar
    const o1 = i * 8;
    data[o1]     = crx + ax * f * tailLen;
    data[o1 + 1] = cry + ay * f * tailLen;
    data[o1 + 2] = crz + az * f * tailLen;
    const e1 = Math.pow(1.0 - f, 1.55) * 0.24 * bright;
    data[o1 + 3] = 0.25 * e1;
    data[o1 + 4] = 0.72 * e1;
    data[o1 + 5] = 1.45 * e1;
    data[o1 + 6] = 0.45 + f * 3.2;
    data[o1 + 7] = 1.0;

    // Warm golden dust tail gently curving along orbital trail
    const o2 = (60 + i) * 8;
    const curve = f * f * tailLen * 0.26;
    data[o2]     = crx + ax * f * tailLen * 0.78 + tx * curve;
    data[o2 + 1] = cry + ay * f * tailLen * 0.78 + ty * curve;
    data[o2 + 2] = crz + az * f * tailLen * 0.78 + tz * curve;
    const e2 = Math.pow(1.0 - f, 1.7) * 0.18 * bright;
    data[o2 + 3] = 1.25 * e2;
    data[o2 + 4] = 0.96 * e2;
    data[o2 + 5] = 0.62 * e2;
    data[o2 + 6] = 0.55 + f * 4.5;
    data[o2 + 7] = 1.0;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, cometTail.vbo);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
}
