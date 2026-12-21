#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform mat4 uInvViewProj;
uniform float uMilkyFade;

#include "common/noise.glsl"

void main() {
  vec4 clip = vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec4 world = uInvViewProj * clip;
  vec3 d = normalize(world.xyz / world.w);

  // Rotate ray into tilted Milky Way galactic coordinates (~60 deg inclination to ecliptic)
  float c1 = 0.52, s1 = 0.854;
  vec3 g = vec3(d.x, d.y * c1 - d.z * s1, d.y * s1 + d.z * c1);
  float c2 = 0.86, s2 = 0.51;
  g = vec3(g.x * c2 - g.z * s2, g.y, g.x * s2 + g.z * c2);

  vec3 col = vec3(0.0025, 0.004, 0.009);

  if (uMilkyFade > 0.01) {
    float band = exp(-abs(g.y) * 5.8);
    float coreDir = max(0.0, dot(normalize(vec3(g.x, g.y * 0.4, g.z)), normalize(vec3(-0.85, 0.0, -0.52))));
    float coreGlow = pow(coreDir, 3.2) * exp(-abs(g.y) * 3.8);

    float n1 = fbm(g * 3.4);
    float n2 = fbm(g * 7.8 + vec3(n1 * 0.9));
    float rift = smoothstep(-0.18, 0.32, fbm(g * 5.6 + vec3(2.1, -1.4, 3.3))) * exp(-abs(g.y) * 14.0);

    vec3 mwBlue = vec3(0.10, 0.16, 0.30) * (0.65 + 0.55 * n1);
    vec3 mwWarm = vec3(0.36, 0.25, 0.17) * (0.55 + 0.65 * n2);
    vec3 mwPink = vec3(0.28, 0.09, 0.18) * max(0.0, n2) * band;

    vec3 mw = (mwBlue * band + mwWarm * (band * 0.48 + coreGlow * 1.35) + mwPink * 0.42);
    mw *= (1.0 - 0.78 * rift);
    col += mw * 0.56 * uMilkyFade;
  }

  // Two-tier angular micro-starfield
  vec3 cell1 = floor(d * 290.0);
  vec3 h1 = hash33(cell1);
  if (h1.x > 0.986) {
    vec3 center = normalize(cell1 + 0.5 + (h1 - 0.5) * 0.55);
    float ang = length(d - center) * 290.0;
    float s = exp(-ang * ang * 26.0) * (0.25 + 0.95 * pow(h1.y, 2.0));
    vec3 tint = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.84, 0.68), h1.z);
    col += tint * s * (0.55 + 0.45 * uMilkyFade);
  }
  vec3 cell2 = floor(d * 145.0);
  vec3 h2 = hash33(cell2 + 41.7);
  if (h2.x > 0.992) {
    vec3 center = normalize(cell2 + 0.5 + (h2 - 0.5) * 0.55);
    float ang = length(d - center) * 145.0;
    float s = exp(-ang * ang * 24.0) * (0.35 + 1.15 * pow(h2.y, 2.2));
    vec3 tint = mix(vec3(0.65, 0.82, 1.0), vec3(1.0, 0.78, 0.55), h2.z);
    col += tint * s * 0.95;
  }

  fragColor = vec4(col, 1.0);
}
