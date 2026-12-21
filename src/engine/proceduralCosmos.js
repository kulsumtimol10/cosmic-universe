// Procedural GPU generators for 3D Galaxies, Volumetric Nebulae, Starfield, Deep Field, Cosmic Web, Asteroid Belt & Orbits
import { mulberry32, randGauss, starColorFromTemp } from '../math/random.js';
import { createParticleVAO } from './geometry.js';
import { SOLAR_BODIES, SOL_ORIGIN, NEBULA_CATALOG, GALAXY_CATALOG } from '../catalog/index.js';

function buildGalaxyMesh(gl, gal, seed) {
  const rng = mulberry32(seed);
  const R = gal.radius;
  const style = gal.galaxyStyle;
  const lightArr = [];
  const dustArr = [];
  const pushP = (arr, x, y, z, r, g, b, sz, type) => arr.push(x, y, z, r, g, b, sz, type);

  if (style === 'milkyway' || style === 'andromeda' || style === 'triangulum' || style === 'whirlpool') {
    const isMW = style === 'milkyway';
    const isAnd = style === 'andromeda';
    const isWhirl = style === 'whirlpool';
    const numArms = isMW ? 4 : (isWhirl ? 2 : (isAnd ? 2 : 3));
    const twist = isMW ? 4.4 : (isWhirl ? 5.2 : (isAnd ? 5.8 : 3.4));
    const armSpread = isMW ? 0.36 : (isWhirl ? 0.24 : (isAnd ? 0.32 : 0.48));
    const barStrength = isMW ? 0.24 : (isAnd ? 0.12 : 0.04);

    // Volumetric galactic gas clouds & magenta H-II star-forming nurseries
    for (let i = 0; i < gal.cloudCount; i++) {
      const inBulge = i < gal.cloudCount * 0.22;
      let x, y, z, r, g, b, sz;
      if (inBulge) {
        const rad = Math.pow(rng(), 1.8) * R * 0.28;
        const a = rng() * Math.PI * 2;
        x = Math.cos(a) * rad * (1.0 + barStrength * 1.4);
        z = Math.sin(a) * rad / (1.0 + barStrength * 0.4);
        y = randGauss(rng) * R * 0.052 * (1.0 - rad / (R * 0.32));
        const br = 0.055 * (1.0 - rad / (R * 0.35)) + 0.015;
        r = 1.0 * br; g = 0.78 * br; b = 0.52 * br;
        sz = R * (0.06 + rng() * 0.09);
      } else {
        const arm = i % numArms;
        const t = Math.pow(rng(), 0.78);
        const rad = R * (0.10 + 0.90 * t);
        const baseA = (arm / numArms) * Math.PI * 2 + Math.log(rad / (R * 0.12) + 1.0) * twist;
        const a = baseA + randGauss(rng) * armSpread * (0.5 + 0.65 * t);
        x = Math.cos(a) * rad;
        z = Math.sin(a) * rad;
        y = randGauss(rng) * R * 0.022 * (1.0 - 0.55 * t);

        const isHII = rng() < (isWhirl ? 0.22 : 0.13);
        const fall = Math.pow(1.0 - t * 0.85, 1.3);
        if (isHII) {
          const br = 0.085 * fall;
          r = 1.15 * br; g = 0.28 * br; b = 0.62 * br;
          sz = R * (0.028 + rng() * 0.036);
        } else {
          const br = (isAnd ? 0.036 : 0.044) * fall;
          const warm = Math.exp(-t * 3.8);
          r = (0.36 + 0.64 * warm) * br;
          g = (0.58 + 0.24 * warm) * br;
          b = (1.05 - 0.45 * warm) * br;
          sz = R * (0.05 + rng() * 0.085);
        }
      }
      pushP(lightArr, x, y, z, r, g, b, sz, 1.0);
    }

    // Dark interstellar dust lanes hugging inner spiral arm shock fronts
    for (let i = 0; i < gal.dustCount; i++) {
      const arm = i % numArms;
      const t = 0.08 + Math.pow(rng(), 0.85) * 0.78;
      const rad = R * t;
      const baseA = (arm / numArms) * Math.PI * 2 + Math.log(rad / (R * 0.12) + 1.0) * twist - 0.16;
      const a = baseA + randGauss(rng) * 0.14;
      pushP(dustArr, Math.cos(a) * rad, randGauss(rng) * R * 0.010, Math.sin(a) * rad, 0.008, 0.005, 0.004, R * (0.026 + rng() * 0.038), 2.0);
    }

    // Individual stars (bulge, bar, spiral arms, Orion Spur & globular halo)
    for (let i = 0; i < gal.starCount; i++) {
      const u = rng();
      let x, y, z, temp, lum, sz;
      if (u < 0.26) {
        const rad = Math.pow(rng(), 2.2) * R * 0.30;
        const a = rng() * Math.PI * 2;
        x = Math.cos(a) * rad * (1.0 + barStrength * 1.65);
        z = Math.sin(a) * rad * (1.0 - barStrength * 0.35);
        y = randGauss(rng) * R * 0.058 * Math.exp(-rad / (R * 0.24));
        temp = 0.22 + rng() * 0.38;
        lum = 0.42 + Math.pow(rng(), 2.5) * 1.2;
        sz = R * (0.0022 + Math.pow(rng(), 3.0) * 0.005);
      } else if (u < 0.92) {
        const arm = i % numArms;
        const t = Math.pow(rng(), 0.72);
        const rad = R * (0.08 + 0.94 * t);
        const baseA = (arm / numArms) * Math.PI * 2 + Math.log(rad / (R * 0.12) + 1.0) * twist;
        if (isMW && rng() < 0.08) {
          const st = rng();
          const sRad = R * (0.42 + 0.22 * st);
          const sAng = 0.32 + st * 0.52;
          x = Math.cos(sAng) * sRad + randGauss(rng) * 75;
          z = Math.sin(sAng) * sRad + randGauss(rng) * 75;
          y = randGauss(rng) * 26;
        } else {
          const a = baseA + randGauss(rng) * armSpread * (0.42 + 0.68 * t);
          x = Math.cos(a) * rad;
          z = Math.sin(a) * rad;
          y = randGauss(rng) * R * (0.022 * Math.exp(-t * 0.7) + 0.006);
        }
        temp = Math.min(1.0, 0.30 + t * 0.55 + rng() * 0.35);
        lum = (0.32 + Math.pow(rng(), 3.2) * 1.45) * (1.0 - t * 0.35);
        sz = R * (0.0018 + Math.pow(rng(), 3.4) * 0.0065);
      } else {
        const rad = Math.pow(rng(), 1.4) * R * 1.15;
        const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
        x = rad * sinP * Math.cos(th);
        y = rad * cosP * 0.62;
        z = rad * sinP * Math.sin(th);
        temp = 0.18 + rng() * 0.38;
        lum = 0.24 + rng() * 0.45;
        sz = R * 0.0022;
      }
      const c = starColorFromTemp(temp);
      pushP(lightArr, x, y, z, c[0] * lum, c[1] * lum, c[2] * lum, sz, 0.0);
    }

    // Companion Galaxy NGC 5195 on Whirlpool M51
    if (isWhirl) {
      const cx = R * 1.08, cy = R * 0.06, cz = -R * 0.34;
      for (let i = 0; i < 3200; i++) {
        const rad = Math.pow(rng(), 1.9) * R * 0.38;
        const a = rng() * Math.PI * 2;
        const c = starColorFromTemp(0.25 + rng() * 0.32);
        const lum = 0.45 + Math.pow(rng(), 2.5) * 1.25;
        pushP(lightArr, cx + Math.cos(a) * rad, cy + randGauss(rng) * R * 0.06, cz + Math.sin(a) * rad, c[0] * lum, c[1] * lum, c[2] * lum, R * 0.0032, 0.0);
      }
      for (let i = 0; i < 240; i++) {
        const rad = Math.pow(rng(), 1.6) * R * 0.32;
        const a = rng() * Math.PI * 2;
        pushP(lightArr, cx + Math.cos(a) * rad, cy + randGauss(rng) * R * 0.04, cz + Math.sin(a) * rad, 0.06, 0.046, 0.03, R * 0.075, 1.0);
      }
    }
  } else if (style === 'sombrero') {
    for (let i = 0; i < gal.cloudCount; i++) {
      const rad = Math.pow(rng(), 1.9) * R * 0.85;
      const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
      const br = 0.052 * Math.exp(-rad / (R * 0.42));
      pushP(lightArr, rad * sinP * Math.cos(th), rad * cosP * 0.42, rad * sinP * Math.sin(th), 1.05 * br, 0.84 * br, 0.56 * br, R * (0.07 + rng() * 0.09), 1.0);
    }
    for (let i = 0; i < gal.dustCount; i++) {
      const rad = R * (0.58 + rng() * 0.42);
      const a = rng() * Math.PI * 2;
      pushP(dustArr, Math.cos(a) * rad, randGauss(rng) * R * 0.012, Math.sin(a) * rad, 0.008, 0.005, 0.004, R * (0.030 + rng() * 0.030), 2.0);
    }
    for (let i = 0; i < gal.starCount; i++) {
      if (i < gal.starCount * 0.65) {
        const rad = Math.pow(rng(), 2.2) * R * 0.92;
        const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
        const c = starColorFromTemp(0.22 + rng() * 0.34);
        const lum = (0.35 + Math.pow(rng(), 2.5) * 1.1) * Math.exp(-rad / (R * 0.65));
        pushP(lightArr, rad * sinP * Math.cos(th), rad * cosP * 0.44, rad * sinP * Math.sin(th), c[0] * lum, c[1] * lum, c[2] * lum, R * 0.0028, 0.0);
      } else {
        const rad = R * (0.54 + rng() * 0.46);
        const a = rng() * Math.PI * 2;
        const c = starColorFromTemp(0.55 + rng() * 0.4);
        const lum = 0.58 + rng() * 0.95;
        pushP(lightArr, Math.cos(a) * rad, randGauss(rng) * R * 0.015, Math.sin(a) * rad, c[0] * lum, c[1] * lum, c[2] * lum, R * 0.0028, 0.0);
      }
    }
  } else if (style === 'centaurus') {
    for (let i = 0; i < gal.cloudCount; i++) {
      const rad = Math.pow(rng(), 1.8) * R * 0.92;
      const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
      const br = 0.048 * Math.exp(-rad / (R * 0.46));
      pushP(lightArr, rad * sinP * Math.cos(th), rad * cosP * 0.72, rad * sinP * Math.sin(th), 1.0 * br, 0.85 * br, 0.68 * br, R * 0.09, 1.0);
    }
    for (let i = 0; i < gal.dustCount; i++) {
      const rad = R * (0.12 + rng() * 0.86);
      const a = rng() * Math.PI * 2;
      const warp = Math.sin(a * 2.0) * R * 0.07 * (rad / R);
      pushP(dustArr, Math.cos(a) * rad, warp + randGauss(rng) * R * 0.028, Math.sin(a) * rad, 0.008, 0.005, 0.004, R * (0.036 + rng() * 0.036), 2.0);
    }
    for (let i = 0; i < gal.starCount; i++) {
      const rad = Math.pow(rng(), 2.0) * R * 1.05;
      const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
      const c = starColorFromTemp(0.20 + rng() * 0.36);
      const lum = 0.35 + Math.pow(rng(), 2.6) * 1.1;
      pushP(lightArr, rad * sinP * Math.cos(th), rad * cosP * 0.75, rad * sinP * Math.sin(th), c[0] * lum, c[1] * lum, c[2] * lum, R * 0.0028, 0.0);
    }
    // Twin relativistic polar plasma jets
    for (let i = 0; i < 1600; i++) {
      const sign = i % 2 === 0 ? 1 : -1;
      const t = Math.pow(rng(), 0.75);
      const dist = R * (0.04 + t * 2.15);
      const cone = R * (0.012 + t * 0.14);
      const a = rng() * Math.PI * 2;
      const rOff = Math.sqrt(rng()) * cone;
      const br = (1.0 - t * 0.78) * 0.14;
      const isCore = rng() < 0.35;
      pushP(lightArr, Math.cos(a) * rOff, sign * dist, Math.sin(a) * rOff,
        (isCore ? 0.55 : 0.42) * br * 2.5, (isCore ? 0.85 : 0.38) * br * 2.5, 1.35 * br * 2.5,
        R * (0.025 + t * 0.085), 1.0);
    }
  } else if (style === 'hoag') {
    for (let i = 0; i < gal.cloudCount; i++) {
      if (i < gal.cloudCount * 0.35) {
        const rad = Math.pow(rng(), 1.8) * R * 0.24;
        const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
        pushP(lightArr, rad * sinP * Math.cos(th), rad * cosP * 0.85, rad * sinP * Math.sin(th), 0.075, 0.056, 0.032, R * 0.07, 1.0);
      } else {
        const rad = R * (0.76 + randGauss(rng) * 0.095);
        const a = rng() * Math.PI * 2;
        pushP(lightArr, Math.cos(a) * rad, randGauss(rng) * R * 0.022, Math.sin(a) * rad, 0.024, 0.048, 0.088, R * 0.068, 1.0);
      }
    }
    for (let i = 0; i < gal.starCount; i++) {
      if (i < gal.starCount * 0.36) {
        const rad = Math.pow(rng(), 2.1) * R * 0.26;
        const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
        const c = starColorFromTemp(0.24 + rng() * 0.28);
        const lum = 0.45 + Math.pow(rng(), 2.4) * 1.2;
        pushP(lightArr, rad * sinP * Math.cos(th), rad * cosP * 0.88, rad * sinP * Math.sin(th), c[0] * lum, c[1] * lum, c[2] * lum, R * 0.003, 0.0);
      } else {
        const rad = R * (0.76 + randGauss(rng) * 0.085);
        const a = rng() * Math.PI * 2;
        const clump = Math.sin(a * 7.0) * 0.02 * R;
        const c = starColorFromTemp(0.65 + rng() * 0.35);
        const lum = 0.42 + Math.pow(rng(), 2.8) * 1.3;
        pushP(lightArr, Math.cos(a) * (rad + clump), randGauss(rng) * R * 0.018, Math.sin(a) * (rad + clump), c[0] * lum, c[1] * lum, c[2] * lum, R * 0.0032, 0.0);
      }
    }
  } else {
    // Irregular Magellanic Clouds
    for (let i = 0; i < gal.cloudCount; i++) {
      const bx = (rng() - 0.5) * R * 1.45;
      const bz = randGauss(rng) * R * 0.38;
      const by = randGauss(rng) * R * 0.22;
      if (style === 'irregular' && rng() < 0.14) {
        pushP(lightArr, R * 0.32 + randGauss(rng) * R * 0.14, randGauss(rng) * R * 0.08, R * 0.12 + randGauss(rng) * R * 0.14, 0.095, 0.032, 0.072, R * 0.11, 1.0);
      } else {
        pushP(lightArr, bx, by, bz, 0.025, 0.036, 0.062, R * 0.12, 1.0);
      }
    }
    for (let i = 0; i < gal.starCount; i++) {
      const bx = (rng() - 0.5) * R * 1.65 + randGauss(rng) * R * 0.18;
      const bz = randGauss(rng) * R * 0.42;
      const by = randGauss(rng) * R * 0.24;
      const c = starColorFromTemp(0.35 + rng() * 0.6);
      const lum = 0.35 + Math.pow(rng(), 2.8) * 1.1;
      pushP(lightArr, bx, by, bz, c[0] * lum, c[1] * lum, c[2] * lum, R * 0.004, 0.0);
    }
  }

  const cloudArr = [], starArr = [];
  for (let i = 0; i < lightArr.length; i += 8) {
    const dst = lightArr[i + 7] >= 0.5 ? cloudArr : starArr;
    dst.push(lightArr[i], lightArr[i+1], lightArr[i+2], lightArr[i+3], lightArr[i+4], lightArr[i+5], lightArr[i+6], lightArr[i+7]);
  }

  return {
    clouds: cloudArr.length ? createParticleVAO(gl, new Float32Array(cloudArr)) : null,
    stars: starArr.length ? createParticleVAO(gl, new Float32Array(starArr)) : null,
    dust: dustArr.length ? createParticleVAO(gl, new Float32Array(dustArr)) : null,
    dustOnTop: style === 'sombrero' || style === 'centaurus'
  };
}

function buildAllNebulae(gl) {
  const rng = mulberry32(88421);
  const lightArr = [], dustArr = [];
  const pushP = (arr, x, y, z, r, g, b, sz, type) => arr.push(x, y, z, r, g, b, sz, type);

  for (const neb of NEBULA_CATALOG) {
    const [cx, cy, cz] = neb.pos;
    const R = neb.radius;
    const st = neb.style;

    if (st === 'orion') {
      for (let i = 0; i < 420; i++) {
        const t = Math.pow(rng(), 0.72), a = rng() * Math.PI * 2;
        const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP);
        const rad = t * R, core = Math.exp(-t * 2.8);
        const s = 0.7 + rng() * 0.5;
        pushP(lightArr, cx + rad * sinP * Math.cos(a) * 1.2, cy + rad * cosP * 0.85, cz + rad * sinP * Math.sin(a),
          (0.14 * core + 0.16 * (1 - core)) * s, (0.20 * core + 0.04 * (1 - core)) * s, (0.24 * core + 0.12 * (1 - core)) * s,
          R * (0.22 + rng() * 0.28), 1.0);
      }
      for (let i = 0; i < 110; i++) {
        const rad = Math.pow(rng(), 1.8) * R * 0.65, c = starColorFromTemp(0.65 + rng() * 0.35);
        const lum = 0.8 + Math.pow(rng(), 2.0) * 2.2;
        pushP(lightArr, cx + randGauss(rng) * rad * 0.5, cy + randGauss(rng) * rad * 0.4, cz + randGauss(rng) * rad * 0.5, c[0] * lum, c[1] * lum, c[2] * lum, 2.8 + rng() * 3.5, 0.0);
      }
    } else if (st === 'pillars') {
      const trunks = [[-0.36, 0.0, 0.0, 1.0], [0.02, -0.08, 0.12, 0.82], [0.38, -0.18, -0.10, 0.64]];
      for (let i = 0; i < 240; i++) {
        pushP(lightArr, cx + randGauss(rng) * R * 0.65, cy + randGauss(rng) * R * 0.62, cz + randGauss(rng) * R * 0.5, 0.02, 0.085, 0.115, R * 0.36, 1.0);
      }
      for (const [tx, ty, tz, hScale] of trunks) {
        for (let i = 0; i < 95; i++) {
          const h = rng(), taper = 1.0 - h * 0.58;
          const x = cx + (tx + randGauss(rng) * 0.075 * taper) * R;
          const y = cy + (ty - 0.55 + h * 1.18 * hScale) * R;
          const z = cz + (tz + randGauss(rng) * 0.075 * taper) * R;
          pushP(dustArr, x, y, z, 0.02, 0.012, 0.008, R * 0.14 * taper, 2.0);
          const tip = Math.pow(h, 1.8);
          pushP(lightArr, x, y + R * 0.04, z, 0.16 * (0.5 + tip), 0.10 * (0.45 + tip), 0.03, R * 0.18 * taper, 1.0);
        }
      }
      for (let i = 0; i < 85; i++) {
        const c = starColorFromTemp(0.45 + rng() * 0.55);
        pushP(lightArr, cx + randGauss(rng) * R * 0.7, cy + randGauss(rng) * R * 0.7, cz + randGauss(rng) * R * 0.7, c[0] * 1.4, c[1] * 1.4, c[2] * 1.4, 2.5 + rng() * 2.8, 0.0);
      }
    } else if (st === 'carina') {
      for (let i = 0; i < 480; i++) {
        const x = cx + (rng() - 0.5) * R * 2.1, z = cz + randGauss(rng) * R * 0.55;
        const ridge = Math.sin((x - cx) / R * 3.2) * R * 0.18;
        const isLower = rng() < 0.58;
        const y = cy + ridge + (isLower ? -Math.abs(randGauss(rng)) * R * 0.42 : Math.abs(randGauss(rng)) * R * 0.48);
        if (isLower) {
          pushP(lightArr, x, y, z, 0.17, 0.075, 0.025, R * (0.20 + rng() * 0.22), 1.0);
          if (rng() < 0.3) pushP(dustArr, x, y - R * 0.08, z, 0.02, 0.01, 0.006, R * 0.15, 2.0);
        } else {
          pushP(lightArr, x, y, z, 0.025, 0.08, 0.16, R * (0.22 + rng() * 0.26), 1.0);
        }
      }
      for (let i = 0; i < 120; i++) {
        const c = starColorFromTemp(0.55 + rng() * 0.45);
        pushP(lightArr, cx + randGauss(rng) * R * 0.75, cy + randGauss(rng) * R * 0.65, cz + randGauss(rng) * R * 0.65, c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, 2.6 + rng() * 3.2, 0.0);
      }
    } else if (st === 'crab') {
      for (let i = 0; i < 340; i++) {
        const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), a = rng() * Math.PI * 2;
        const isShell = i > 140;
        const rad = isShell ? R * (0.68 + randGauss(rng) * 0.16) : Math.pow(rng(), 0.9) * R * 0.62;
        pushP(lightArr, cx + rad * sinP * Math.cos(a) * 1.25, cy + rad * cosP * 0.85, cz + rad * sinP * Math.sin(a),
          isShell ? 0.15 : 0.035, isShell ? 0.035 : 0.14, isShell ? 0.045 : 0.20, R * (isShell ? 0.22 : 0.26), 1.0);
      }
      pushP(lightArr, cx, cy, cz, 2.2, 2.8, 3.6, 12.0, 0.0);
    } else if (st === 'helix') {
      for (let i = 0; i < 380; i++) {
        const a = rng() * Math.PI * 2, isInner = i < 160;
        const rad = isInner ? R * (0.48 + randGauss(rng) * 0.11) : R * (0.82 + randGauss(rng) * 0.12);
        pushP(lightArr, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.88, cz + randGauss(rng) * R * 0.22,
          isInner ? 0.025 : 0.17, isInner ? 0.15 : 0.042, isInner ? 0.19 : 0.035, R * (isInner ? 0.24 : 0.26), 1.0);
      }
      pushP(lightArr, cx, cy, cz, 2.0, 2.4, 3.0, 9.0, 0.0);
    }
  }

  return {
    light: createParticleVAO(gl, new Float32Array(lightArr)),
    dust: createParticleVAO(gl, new Float32Array(dustArr))
  };
}

function buildLocalStars(gl) {
  const rng = mulberry32(42069);
  const arr = [];
  for (let i = 0; i < 6800; i++) {
    const rad = 280 + Math.pow(rng(), 0.62) * 2400;
    const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
    const c = starColorFromTemp(rng());
    const isBright = rng() < 0.035;
    const bright = isBright ? (1.35 + rng() * 1.1) : (0.28 + Math.pow(rng(), 2.6) * 0.85);
    const sz = isBright ? (4.2 + rng() * 4.0) : (1.1 + rng() * 2.1);
    arr.push(
      SOL_ORIGIN[0] + rad * sinP * Math.cos(th),
      SOL_ORIGIN[1] + rad * cosP * 0.58,
      SOL_ORIGIN[2] + rad * sinP * Math.sin(th),
      c[0] * bright, c[1] * bright, c[2] * bright, sz, 0.0
    );
  }
  return createParticleVAO(gl, new Float32Array(arr));
}

function buildDeepFieldGalaxies(gl) {
  const rng = mulberry32(9001);
  const arr = [];
  for (let i = 0; i < 2000; i++) {
    const rad = 13500 + Math.pow(rng(), 0.72) * 44000;
    const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
    const tint = rng();
    const [r, g, b] = tint < 0.45 ? [0.55, 0.76, 1.15] : (tint < 0.78 ? [1.1, 0.88, 0.62] : [1.05, 0.58, 0.88]);
    const lum = 0.28 + Math.pow(rng(), 2.1) * 0.82;
    const sz = 240 + Math.pow(rng(), 2.4) * 780;
    arr.push(rad * sinP * Math.cos(th), rad * cosP, rad * sinP * Math.sin(th), r * lum, g * lum, b * lum, sz, 3.0);
  }
  return createParticleVAO(gl, new Float32Array(arr));
}

function buildCosmicWeb(gl) {
  const rng = mulberry32(77123);
  const nodes = [
    [0, 0, 0], [7600, 2550, -5800], [-8200, 3650, -5400],
    [-7400, -2450, 6900], [6400, -4850, 7600], [1650, 7200, 8200]
  ];
  for (let i = 0; i < 42; i++) {
    const rad = 12500 + rng() * 26000;
    const cosP = rng() * 2 - 1, sinP = Math.sqrt(1 - cosP * cosP), th = rng() * Math.PI * 2;
    nodes.push([rad * sinP * Math.cos(th), rad * cosP, rad * sinP * Math.sin(th)]);
  }
  const lineVerts = [], cloudVerts = [];
  for (let i = 0; i < nodes.length; i++) {
    const dists = [];
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      dists.push([j, Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1], nodes[i][2] - nodes[j][2])]);
    }
    dists.sort((a, b) => a[1] - b[1]);
    for (let k = 0; k < 3; k++) {
      const j = dists[k][0];
      if (j < i) continue;
      const a = nodes[i], b = nodes[j];
      const midOff = [(rng() - 0.5) * 2800, (rng() - 0.5) * 2800, (rng() - 0.5) * 2800];
      let px = a[0], py = a[1], pz = a[2];
      for (let s = 1; s <= 16; s++) {
        const t = s / 16, arch = 4.0 * t * (1.0 - t);
        const nx = a[0] * (1 - t) + b[0] * t + midOff[0] * arch;
        const ny = a[1] * (1 - t) + b[1] * t + midOff[1] * arch;
        const nz = a[2] * (1 - t) + b[2] * t + midOff[2] * arch;
        lineVerts.push(px, py, pz, 0.34, 0.22, 0.72, 0.32, nx, ny, nz, 0.34, 0.22, 0.72, 0.32);
        if (s % 2 === 0) {
          cloudVerts.push(nx + randGauss(rng) * 320, ny + randGauss(rng) * 320, nz + randGauss(rng) * 320, 0.045, 0.028, 0.11, 2400 + rng() * 2200, 1.0);
        }
        px = nx; py = ny; pz = nz;
      }
    }
    cloudVerts.push(nodes[i][0], nodes[i][1], nodes[i][2], 0.085, 0.055, 0.17, 4600, 1.0);
  }
  const lineVao = gl.createVertexArray();
  gl.bindVertexArray(lineVao);
  const lvbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lvbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineVerts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  gl.bindVertexArray(null);
  return {
    lines: { vao: lineVao, count: lineVerts.length / 7 },
    clouds: createParticleVAO(gl, new Float32Array(cloudVerts))
  };
}

function buildAsteroidBelt(gl) {
  const rng = mulberry32(314159);
  const count = 3600;
  const arr = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const r = 45.5 + rng() * 14.5 + randGauss(rng) * 1.4;
    const o = i * 6;
    arr[o] = r;
    arr[o + 1] = rng() * Math.PI * 2;
    arr[o + 2] = 0.155 * Math.pow(52.0 / r, 1.5);
    arr[o + 3] = randGauss(rng) * 1.65;
    arr[o + 4] = 0.12 + Math.pow(rng(), 2.8) * 0.42;
    arr[o + 5] = 0.42 + rng() * 0.58;
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  gl.bindVertexArray(null);
  return { vao, count };
}

function buildOrbitLines(gl) {
  const verts = [];
  for (const b of SOLAR_BODIES) {
    if (!b.orbitR || b.parent) continue;
    const segs = 160, ecc = b.ecc || 0, incl = b.incl || 0;
    const ci = Math.cos(incl), si = Math.sin(incl);
    const col = b.isComet ? [0.42, 0.80, 1.0, 0.26] : [0.48, 0.68, 0.98, 0.22];
    let px = 0, py = 0, pz = 0;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const rx = (Math.cos(a) - ecc) * b.orbitR;
      const rz = Math.sin(a) * b.orbitR * Math.sqrt(1 - ecc * ecc);
      const x = rx, y = rz * si, z = rz * ci;
      if (i > 0) verts.push(px, py, pz, col[0], col[1], col[2], col[3], x, y, z, col[0], col[1], col[2], col[3]);
      px = x; py = y; pz = z;
    }
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  gl.bindVertexArray(null);
  return { vao, count: verts.length / 7 };
}

export function buildCosmosAssets(gl) {
  const galaxies = new Map();
  let seed = 1001;
  for (const g of GALAXY_CATALOG) {
    if (g.galaxyStyle) {
      galaxies.set(g.id, buildGalaxyMesh(gl, g, seed));
      seed += 777;
    }
  }

  // Dynamic VBO for Halley's Comet twin plasma & dust tails
  const cometVbo = gl.createBuffer();
  const cometVao = gl.createVertexArray();
  gl.bindVertexArray(cometVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, cometVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(120 * 8), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 32, 28);
  gl.bindVertexArray(null);

  return {
    galaxies,
    nebulae: buildAllNebulae(gl),
    localStars: buildLocalStars(gl),
    deepField: buildDeepFieldGalaxies(gl),
    cosmicWeb: buildCosmicWeb(gl),
    asteroidBelt: buildAsteroidBelt(gl),
    orbitLines: buildOrbitLines(gl),
    cometTail: { vao: cometVao, vbo: cometVbo, data: new Float32Array(120 * 8), count: 120 }
  };
}
