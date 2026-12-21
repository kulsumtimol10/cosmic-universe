#version 300 es
precision highp float;
in vec3 vLocalPos;
in vec3 vWorldRelPos;

uniform vec3 uPlanetRelPos;
uniform float uPlanetRadius;
uniform vec3 uSunDir;
uniform int uRingType; // 0 = Saturn, 1 = Uranus

out vec4 fragColor;

void main() {
  float r = length(vLocalPos.xz);
  float density = 0.0;
  vec3 ringCol = vec3(0.85, 0.79, 0.68);

  if (uRingType == 0) {
    // Saturn Ring Profile: C ring, B ring, Cassini Division, A ring, Encke Gap, F ring
    if (r < 1.24 || r > 2.48) discard;
    float cRing = smoothstep(1.24, 1.32, r) * (1.0 - smoothstep(1.50, 1.54, r)) * 0.28;
    float bRing = smoothstep(1.52, 1.56, r) * (1.0 - smoothstep(1.94, 1.97, r)) *
      (0.84 + 0.14 * sin(r * 95.0) + 0.08 * sin(r * 225.0) + 0.05 * cos(r * 410.0));
    float aMask = smoothstep(2.03, 2.06, r) * (1.0 - smoothstep(2.40, 2.43, r));
    float encke = 1.0 - exp(-pow((r - 2.34) * 75.0, 2.0)) * 0.94;
    float aRing = aMask * encke * (0.64 + 0.13 * sin(r * 135.0) + 0.06 * sin(r * 310.0));
    float fRing = exp(-pow((r - 2.46) * 90.0, 2.0)) * 0.42;
    density = clamp(cRing + bRing + aRing + fRing, 0.0, 0.96);

    vec3 cCol = vec3(0.56, 0.52, 0.48);
    vec3 bCol = mix(vec3(0.95, 0.87, 0.72), vec3(0.82, 0.72, 0.56), 0.5 + 0.5 * sin(r * 55.0));
    vec3 aCol = vec3(0.82, 0.80, 0.76);
    ringCol = (cCol * cRing + bCol * bRing + aCol * (aRing + fRing)) / max(density, 0.001);
  } else {
    // Uranus icy translucent tilted rings
    if (r < 1.35 || r > 2.05) discard;
    float r1 = exp(-pow((r - 1.48) * 38.0, 2.0)) * 0.25;
    float r2 = exp(-pow((r - 1.66) * 44.0, 2.0)) * 0.30;
    float r3 = exp(-pow((r - 1.88) * 28.0, 2.0)) * 0.46;
    density = clamp(r1 + r2 + r3, 0.0, 0.65);
    ringCol = vec3(0.62, 0.82, 0.92);
  }

  if (density < 0.015) discard;

  // Real-time ray-sphere shadow cast by the planet onto its own rings
  vec3 rel = vWorldRelPos - uPlanetRelPos;
  vec3 L = normalize(uSunDir);
  float proj = dot(rel, L);
  float shadow = 1.0;
  if (proj < 0.0) {
    vec3 closest = rel - L * proj;
    float distToAxis = length(closest);
    shadow = smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.04, distToAxis);
  }

  vec3 V = normalize(-vWorldRelPos);
  float phase = 0.78 + 0.38 * pow(max(0.0, dot(V, -L)), 2.5);
  vec3 col = ringCol * (0.04 + 1.08 * shadow * phase);
  fragColor = vec4(col * density, density);
}
