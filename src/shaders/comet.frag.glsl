#include <common>
#include <logdepthbuf_pars_fragment>

uniform vec3 uColor;
uniform float uTime;
uniform float uActivity;
uniform float uIsIon;

varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  // vUv.x = 0 at comet head, 1 at tail tip; vUv.y in [0..1] across tail width
  float along = vUv.x;
  float across = (vUv.y - 0.5) * 2.0;

  // Tail widens smoothly downstream from the coma
  float halfWidth = mix(0.14, uIsIon > 0.5 ? 0.55 : 0.95, pow(along, 0.72));
  float radial = abs(across) / max(halfWidth, 0.05);
  if (radial >= 1.0) discard;

  float crossFade = pow(1.0 - radial, uIsIon > 0.5 ? 2.4 : 1.75);
  float headFade = smoothstep(0.0, 0.06, along);
  float tipFade = pow(clamp(1.0 - along, 0.0, 1.0), uIsIon > 0.5 ? 1.55 : 2.1);

  // Flowing solar-wind plasma streamers moving away from the Sun
  float flow = noise2(vec2(along * 8.0 - uTime * (uIsIon > 0.5 ? 1.4 : 0.35), across * 7.0));
  float fine = noise2(vec2(along * 18.0 - uTime * 2.2, across * 16.0));
  float wisps = mix(0.75, 0.52 + 0.48 * (flow * 0.65 + fine * 0.35), uIsIon > 0.5 ? 0.85 : 0.45);

  float intensity = crossFade * headFade * tipFade * wisps * uActivity;
  vec3 col = uColor * intensity * (uIsIon > 0.5 ? 1.35 : 0.85);

  gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0));
  #include <logdepthbuf_fragment>
}
