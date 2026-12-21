#include <common>
#include <logdepthbuf_pars_fragment>

uniform sampler2D uMap;
uniform float uTime;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalPos;

// Compact 3D value noise for animated solar convective granulation
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i + vec3(0, 0, 0));
  float n100 = hash31(i + vec3(1, 0, 0));
  float n010 = hash31(i + vec3(0, 1, 0));
  float n110 = hash31(i + vec3(1, 1, 0));
  float n001 = hash31(i + vec3(0, 0, 1));
  float n101 = hash31(i + vec3(1, 0, 1));
  float n011 = hash31(i + vec3(0, 1, 1));
  float n111 = hash31(i + vec3(1, 1, 1));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p = p * 2.08 + vec3(1.7, -1.2, 0.9);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndv = clamp(dot(N, V), 0.0, 1.0);

  // Slowly drifting photosphere map + animated boiling convective plasma
  vec2 uv1 = vec2(fract(vUv.x + uTime * 0.0022), vUv.y);
  vec2 uv2 = vec2(fract(vUv.x - uTime * 0.0014), vUv.y);
  vec3 tex1 = texture2D(uMap, uv1).rgb;
  vec3 tex2 = texture2D(uMap, uv2).rgb;
  vec3 baseTex = mix(tex1, tex2, 0.35);

  vec3 q = vLocalPos * 7.5 + vec3(uTime * 0.08, -uTime * 0.05, uTime * 0.06);
  float gran = fbm(q + fbm(q * 1.6) * 1.4);
  float fine = fbm(vLocalPos * 22.0 - vec3(0.0, uTime * 0.14, 0.0));
  float activeSpots = smoothstep(0.68, 0.85, fbm(vLocalPos * 4.2 + vec3(2.3, 0.0, -1.1)));

  // Eddington solar limb darkening: hot blazing white-gold core, deep fiery orange rim
  float limb = pow(ndv, 0.48);
  vec3 coreCol = vec3(1.0, 0.94, 0.78);
  vec3 midCol  = vec3(1.0, 0.62, 0.18);
  vec3 rimCol  = vec3(0.95, 0.28, 0.05);

  vec3 plasma = mix(rimCol, midCol, smoothstep(0.0, 0.55, limb));
  plasma = mix(plasma, coreCol, smoothstep(0.42, 0.96, limb * (0.72 + 0.42 * gran)));

  // Blend NASA SDO photosphere detail with animated turbulence
  vec3 col = mix(plasma, baseTex * vec3(1.45, 1.15, 0.85), 0.45);
  col *= (0.82 + 0.36 * gran + 0.16 * fine);
  // Subtle magnetic sunspot cooling
  col *= (1.0 - activeSpots * 0.42);

  // Chromospheric hot rim prominence shimmer
  float chromoRim = pow(1.0 - ndv, 3.8) * (0.65 + 0.55 * fine);
  col += vec3(1.4, 0.42, 0.08) * chromoRim;

  // HDR radiance driving selective UnrealBloom
  float hdrGain = mix(1.25, 2.35, limb);
  gl_FragColor = vec4(col * hdrGain, 1.0);
  #include <logdepthbuf_fragment>
}
