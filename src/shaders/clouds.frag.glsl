#include <common>
#include <logdepthbuf_pars_fragment>

uniform sampler2D uCloudMap;
uniform vec3 uSunPos;
uniform vec3 uMoonPos;
uniform float uMoonRadius;
uniform float uSunRadius;
uniform float uCloudOffset;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

float computeEclipseFactor(vec3 fragPos, vec3 sunPos, vec3 occluderPos, float occRadius, float sunRadius) {
  vec3 toSun = sunPos - fragPos;
  float distToSun = length(toSun);
  vec3 sunDir = toSun / max(distToSun, 1e-5);
  vec3 toOcc = occluderPos - fragPos;
  float proj = dot(toOcc, sunDir);
  if (proj <= 0.0 || proj >= distToSun) return 1.0;
  float perpDist = length(toOcc - sunDir * proj);
  float angSun = sunRadius / max(distToSun, 1e-5);
  float angOcc = occRadius / max(proj, 1e-5);
  float angSep = perpDist / max(proj, 1e-5);
  return smoothstep(max(0.0, angOcc - angSun), angOcc + angSun, angSep);
}

void main() {
  vec2 uv = vec2(fract(vUv.x + uCloudOffset), vUv.y);
  float density = texture2D(uCloudMap, uv).r;
  float alpha = smoothstep(0.08, 0.88, density) * 0.9;
  if (alpha < 0.01) discard;

  vec3 N = normalize(vWorldNormal);
  vec3 L = normalize(uSunPos - vWorldPos);
  float ndl = dot(N, L);

  float eclipse = computeEclipseFactor(vWorldPos, uSunPos, uMoonPos, uMoonRadius, uSunRadius);

  // Clouds catch bright crisp white sun on day side, glowing amber/pink along sunset terminator
  float lit = smoothstep(-0.12, 0.25, ndl) * (0.28 + 0.72 * max(ndl, 0.0)) * eclipse;
  float sunset = exp(-pow((ndl - 0.0) / 0.13, 2.0)) * eclipse;

  vec3 dayCloud = vec3(1.02, 1.01, 0.99) * lit;
  vec3 sunsetCloud = vec3(1.0, 0.48, 0.2) * sunset * 0.42;
  vec3 nightCloud = vec3(0.012, 0.018, 0.032) * smoothstep(0.08, -0.25, ndl);

  vec3 col = dayCloud + sunsetCloud + nightCloud;
  gl_FragColor = vec4(col, alpha);
  #include <logdepthbuf_fragment>
}
