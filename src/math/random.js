// Deterministic PRNG & Planck blackbody stellar color mapping

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randGauss(rng) {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// Approximate Planck blackbody RGB star colors across spectral types M -> K -> G -> F -> A -> B -> O
export function starColorFromTemp(t) {
  if (t < 0.25) {
    const f = t / 0.25;
    return [1.0, 0.42 + 0.34 * f, 0.22 + 0.32 * f];
  } else if (t < 0.55) {
    const f = (t - 0.25) / 0.30;
    return [1.0, 0.76 + 0.20 * f, 0.54 + 0.42 * f];
  }
  const f = (t - 0.55) / 0.45;
  return [1.0 - 0.42 * f, 0.96 - 0.16 * f, 0.96 + 0.04 * f];
}
