#include <common>
#include <logdepthbuf_pars_fragment>

uniform vec3 uPlanetCenter;
uniform vec3 uSunPos;
uniform float uPlanetRadius;
uniform float uAtmoRadius;
uniform vec3 uPlanetShape;
uniform mat3 uInvTiltMat;
uniform vec3 uRayleighColor;
uniform vec3 uMieColor;
uniform vec3 uSunsetTint;
uniform float uIntensity;
uniform float uDensity;

varying vec3 vWorldPos;

vec2 raySphereIntersect(vec3 ro, vec3 rd, vec3 center, float radius) {
  vec3 oc = ro - center;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - radius * radius;
  float h = b * b - c;
  if (h < 0.0) return vec2(1e20, -1e20);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

void main() {
  // Transform ray into tilted planet-local ellipsoid space so oblate & axially tilted
  // worlds (Saturn 26.7°, Uranus 97.8°, Jupiter 3.1°) have exact horizon-hugging shells!
  vec3 invShape = vec3(1.0) / max(uPlanetShape, vec3(0.5));
  vec3 roWorld = cameraPosition;
  vec3 rdWorld = normalize(vWorldPos - cameraPosition);

  vec3 roTilted = uInvTiltMat * (roWorld - uPlanetCenter);
  vec3 rdTilted = uInvTiltMat * rdWorld;

  vec3 roLocal = roTilted * invShape;
  vec3 rdScaled = rdTilted * invShape;
  float rdScaleLen = length(rdScaled);
  vec3 rd = rdScaled / max(rdScaleLen, 1e-6);

  vec2 atmoHit = raySphereIntersect(roLocal, rd, vec3(0.0), uAtmoRadius);
  if (atmoHit.x > atmoHit.y || atmoHit.y < 0.0) discard;

  float tStart = max(atmoHit.x, 0.0);
  float tEnd = atmoHit.y;

  // Clip ray against exact oblate planet surface
  vec2 planetHit = raySphereIntersect(roLocal, rd, vec3(0.0), uPlanetRadius * 0.998);
  bool hitsPlanet = (planetHit.x < planetHit.y && planetHit.x > 0.0);
  if (hitsPlanet) {
    tEnd = min(tEnd, planetHit.x);
  }
  if (tEnd <= tStart) discard;

  vec3 sunDir = normalize(uInvTiltMat * normalize(uSunPos - uPlanetCenter));
  float atmoThickness = max(uAtmoRadius - uPlanetRadius, 1e-4);
  float scaleHeight = atmoThickness * 0.28;

  // 8-step single-scattering Rayleigh + Mie optical depth raymarch
  const int STEPS = 8;
  float dt = (tEnd - tStart) / float(STEPS);

  float cosTheta = dot(rdTilted, sunDir);
  float rayleighPhase = 0.75 * (1.0 + cosTheta * cosTheta);
  float g = 0.78;
  float g2 = g * g;
  float miePhase = (1.0 - g2) / (4.0 * 3.14159265 * pow(max(0.05, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));

  vec3 accumRayleigh = vec3(0.0);
  vec3 accumMie = vec3(0.0);
  float viewOpticalDepth = 0.0;

  for (int i = 0; i < STEPS; i++) {
    float t = tStart + (float(i) + 0.5) * dt;
    vec3 rel = roLocal + rd * t;
    float r = length(rel);
    float h = max(0.0, r - uPlanetRadius);

    float localDensity = exp(-h / scaleHeight) * uDensity;
    float stepDepth = localDensity * (dt / atmoThickness);
    viewOpticalDepth += stepDepth;

    vec3 up = normalize(rel * invShape);
    float sunAngle = dot(up, sunDir);
    float sunVis = smoothstep(-0.26, 0.18, sunAngle);
    float sunsetFactor = exp(-pow((sunAngle + 0.02) / 0.18, 2.0));

    float sunOpticalDepth = exp(-max(0.0, sunAngle + 0.18) * 3.8) * 1.45 * uDensity;
    vec3 transmittance = exp(-(vec3(1.0) - uRayleighColor * 0.55) * (viewOpticalDepth * 0.65 + sunOpticalDepth * 0.85));

    vec3 scatterCol = mix(uRayleighColor, uSunsetTint, sunsetFactor * 0.62);
    accumRayleigh += scatterCol * transmittance * stepDepth * sunVis;
    accumMie += uMieColor * transmittance * stepDepth * sunVis * 0.16;
  }

  // Smooth zero fade at outer atmosphere edge & strictly limb-weighted scatter over solid disc
  float minRayDist = length(roLocal + rd * clamp(-dot(roLocal, rd), tStart, tEnd));
  float outerTaper = smoothstep(uAtmoRadius, uPlanetRadius + atmoThickness * 0.14, minRayDist);

  float frontWeight = 1.0;
  if (hitsPlanet) {
    vec3 hitPt = roLocal + rd * planetHit.x;
    vec3 hitN = normalize(hitPt * invShape);
    float ndv = clamp(dot(hitN, -rdTilted), 0.0, 1.0);
    frontWeight = pow(1.0 - ndv, 3.2) * 0.68;
  } else {
    frontWeight = pow(outerTaper, 1.55);
  }

  vec3 color = (accumRayleigh * rayleighPhase * 1.28 + accumMie * miePhase * 0.95) * uIntensity * frontWeight;

  gl_FragColor = vec4(color, 1.0);
  #include <logdepthbuf_fragment>
}
