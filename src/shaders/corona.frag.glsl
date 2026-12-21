#include <common>
#include <logdepthbuf_pars_fragment>

uniform float uTime;
uniform float uIntensity;

varying vec2 vUv;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float rayNoise(float angle, float freq, float phase) {
  float x = angle * freq + phase;
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash11(mod(i, freq)), hash11(mod(i + 1.0, freq)), f);
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r >= 1.0) discard;

  float edgeFade = pow(clamp(1.0 - r, 0.0, 1.0), 2.9);
  float angle = atan(p.y, p.x);

  // Soft undulating solar coronal streamers
  float s1 = rayNoise(angle / 6.2831853 + 0.5, 18.0, uTime * 0.08);
  float s2 = rayNoise(angle / 6.2831853 + 0.5, 36.0, -uTime * 0.05);
  float streamers = 0.62 + 0.38 * (s1 * 0.65 + s2 * 0.35);

  // Steep physically inspired coronal falloff
  float innerGlow = exp(-r * 6.8) * 1.9;
  float midCorona = exp(-r * 3.1) * 0.62 * streamers;
  float outerHalo = pow(max(0.0, 1.0 - r), 3.6) * 0.24 * streamers;

  // Subtle horizontal cinematic anamorphic lens flare streak
  float anamorphic = exp(-abs(p.y) * 34.0) * exp(-abs(p.x) * 2.4) * 0.32 * edgeFade;
  float diagFlare  = exp(-abs(p.y * 0.9 - p.x * 0.25) * 42.0) * exp(-r * 4.5) * 0.12 * edgeFade;

  vec3 innerCol = vec3(1.0, 0.88, 0.62);
  vec3 outerCol = vec3(1.0, 0.48, 0.14);
  vec3 flareCol = vec3(0.95, 0.82, 0.65);

  vec3 col = innerCol * innerGlow + outerCol * (midCorona + outerHalo);
  col += flareCol * (anamorphic + diagFlare);
  col *= edgeFade * uIntensity;

  gl_FragColor = vec4(col, 1.0);
  #include <logdepthbuf_fragment>
}
