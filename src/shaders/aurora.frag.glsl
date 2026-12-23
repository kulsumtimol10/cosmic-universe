#include <common>
#include <logdepthbuf_pars_fragment>

uniform vec3 uSunPos;
uniform float uTime;

varying vec3 vLocalPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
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
  vec3 N = normalize(vWorldNormal);
  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);

  // Tilt geomagnetic pole ~11° off Earth's geographic spin axis
  vec3 magPole = normalize(vec3(0.16, 0.98, -0.10));
  float magLat = asin(clamp(dot(normalize(vLocalPos), magPole), -1.0, 1.0));
  float absLat = abs(magLat);

  // Auroral oval hugs ~64°–75° magnetic latitude (1.12 – 1.31 rad)
  float ovalCenter = 1.21;
  float lon = atan(vLocalPos.z, vLocalPos.x);

  // Gently undulating geomagnetic curtain ribbon
  float wave = sin(lon * 5.0 + uTime * 0.45) * 0.032 + cos(lon * 11.0 - uTime * 0.7) * 0.018;
  float distFromOval = abs(absLat - (ovalCenter + wave));
  float ovalMask = exp(-pow(distFromOval / 0.055, 2.0));
  if (ovalMask < 0.01) discard;

  // Fine vertical geomagnetic field-line striations
  float rays1 = noise2(vec2(lon * 16.0 + uTime * 0.25, absLat * 14.0 - uTime * 0.12));
  float rays2 = noise2(vec2(lon * 34.0 - uTime * 0.42, absLat * 24.0));
  float curtain = smoothstep(0.28, 0.88, rays1 * 0.65 + rays2 * 0.35);

  // Visible strictly on the night & deep-twilight hemisphere (just like ISS night passes)
  float ndl = dot(N, L);
  float nightVis = smoothstep(0.16, -0.22, ndl);

  // Grazing limb brightening gives the curtains delicate 3D vertical altitude feel
  float limbBoost = 0.55 + 0.85 * pow(1.0 - abs(dot(N, V)), 1.6);

  // Authentic [O I] 557.7nm emerald-green core + delicate [N2+] violet-magenta upper edge
  vec3 oxygenGreen = vec3(0.12, 0.98, 0.58);
  vec3 nitrogenViolet = vec3(0.54, 0.22, 0.96);
  float altitudeMix = smoothstep(ovalCenter - 0.03, ovalCenter + 0.06, absLat);
  vec3 col = mix(oxygenGreen, nitrogenViolet, altitudeMix * 0.45);

  float alpha = ovalMask * curtain * nightVis * limbBoost * 0.72;
  if (alpha < 0.006) discard;

  gl_FragColor = vec4(col * alpha * 1.45, alpha);
  #include <logdepthbuf_fragment>
}
