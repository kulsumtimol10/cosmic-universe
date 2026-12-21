#include <common>
#include <logdepthbuf_pars_fragment>

uniform sampler2D uRingMap;
uniform vec3 uSunPos;
uniform vec3 uPlanetCenter;
uniform float uPlanetRadius;
uniform float uInnerRadius;
uniform float uOuterRadius;
uniform float uOpacity;
uniform vec3 uTint;

varying vec3 vLocalPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

void main() {
  // Radial coordinate across the ring disc in local geometry units
  float r = length(vLocalPos.xy);
  float u = (r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 1e-4);
  if (u < 0.0 || u > 1.0) discard;

  vec4 tex = texture2D(uRingMap, vec2(u, 0.5));
  // Subtle micro-ringlet structure layered over Cassini 2K alpha strip
  float microRinglets = 0.92 + 0.08 * sin(u * 380.0) * cos(u * 145.0);
  float alpha = clamp(tex.a * uOpacity, 0.0, 0.98);
  if (alpha < 0.015) discard;

  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);

  // Analytical smooth planet umbra/penumbra shadow cast onto rings
  vec3 rel = vWorldPos - uPlanetCenter;
  float proj = dot(rel, L);
  float planetShadow = 1.0;
  if (proj < 0.0) {
    float perpDist = length(rel - L * proj);
    float penumbra = uPlanetRadius * 0.032;
    planetShadow = smoothstep(uPlanetRadius - penumbra, uPlanetRadius + penumbra, perpDist);
  }

  // Ice-crystal Henyey-Greenstein phase function (rings brighten dramatically when backlit like Cassini photos)
  float cosPhase = dot(V, -L);
  float g = 0.42;
  float forwardScatter = (1.0 - g * g) / pow(max(0.25, 1.0 + g * g - 2.0 * g * cosPhase), 1.5);
  float phaseGain = 0.72 + 0.34 * clamp(forwardScatter, 0.0, 2.2);

  // Illuminated on both sides (thin translucent icy sheets) with slight sun-elevation brightening
  float sunElev = 0.58 + 0.42 * abs(dot(N, L));

  vec3 ringColor = tex.rgb * uTint * microRinglets;
  vec3 lit = ringColor * (1.18 * sunElev * phaseGain * planetShadow + 0.018);

  gl_FragColor = vec4(lit, alpha);
  #include <logdepthbuf_fragment>
}
