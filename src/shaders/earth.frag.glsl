#include <common>
#include <logdepthbuf_pars_fragment>

uniform sampler2D uDayMap;
uniform sampler2D uNightMap;
uniform sampler2D uNormalMap;
uniform sampler2D uSpecularMap;
uniform sampler2D uCloudMap;
uniform vec3 uSunPos;
uniform vec3 uMoonPos;
uniform float uMoonRadius;
uniform float uCloudOffset;
uniform float uSunRadius;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;

// Analytical smooth solar eclipse shadow cast by the Moon onto Earth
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
  vec3 Ngeom = normalize(vWorldNormal);
  vec3 T = normalize(vWorldTangent - Ngeom * dot(vWorldTangent, Ngeom));
  vec3 B = normalize(cross(Ngeom, T));
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uSunPos - vWorldPos);

  // Sample real NASA maps
  vec3 dayAlbedo = texture2D(uDayMap, vUv).rgb;
  vec3 nightLights = texture2D(uNightMap, vUv).rgb;
  float oceanMask = texture2D(uSpecularMap, vUv).r;
  vec3 nSample = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;

  // Boost subtle mountain relief on land while keeping ocean mirrors silky smooth
  float bumpStrength = mix(1.35, 0.08, smoothstep(0.15, 0.65, oceanMask));
  vec3 N = normalize(Ngeom + (T * nSample.x + B * nSample.y) * bumpStrength * 0.42);

  // Geometric and micro-surface illumination
  float ndlGeom = dot(Ngeom, L);
  float ndl = dot(N, L);
  float dayTerm = smoothstep(-0.08, 0.16, ndlGeom);
  float diffuse = max(ndl, 0.0);

  // Analytical lunar solar-eclipse umbra/penumbra on Earth
  float eclipse = computeEclipseFactor(vWorldPos, uSunPos, uMoonPos, uMoonRadius, uSunRadius);

  // Projected real-time cloud shadow offset along tangent-projected sunlight
  vec2 cloudUv = vec2(fract(vUv.x + uCloudOffset), vUv.y);
  vec2 sunTan = vec2(dot(L, T), dot(L, B));
  vec2 shadowUv = vec2(fract(cloudUv.x - sunTan.x * 0.0042), clamp(cloudUv.y - sunTan.y * 0.0042, 0.002, 0.998));
  float cloudShadowDensity = texture2D(uCloudMap, shadowUv).r;
  float cloudShadow = 1.0 - cloudShadowDensity * 0.58 * smoothstep(-0.02, 0.25, ndlGeom);

  // Crisp GGX-inspired solar glint strictly over oceans & lakes
  vec3 H = normalize(L + V);
  float ndh = max(dot(N, H), 0.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  float specTight = pow(ndh, 110.0) * 1.45;
  float specBroad = pow(ndh, 22.0) * 0.24;
  float oceanSpec = (specTight + specBroad) * oceanMask * (0.55 + 0.45 * fresnel) * smoothstep(0.0, 0.14, ndlGeom) * cloudShadow * eclipse;

  // Physically inspired Rayleigh twilight reddening right across the sunset terminator
  float sunsetBand = exp(-pow((ndlGeom - 0.02) / 0.14, 2.0));
  vec3 sunTint = mix(vec3(1.0, 0.985, 0.96), vec3(1.0, 0.56, 0.26), sunsetBand * 0.55);

  // Rich sunlit surface (deep space has near-zero ambient starlight)
  vec3 dayColor = dayAlbedo * (diffuse * 1.24 * sunTint * cloudShadow * eclipse + vec3(0.005, 0.007, 0.012));
  dayColor += vec3(1.0, 0.94, 0.84) * oceanSpec;

  // Aerial perspective blue haze on daytime horizon (ISS photography look)
  float ndv = clamp(dot(Ngeom, V), 0.0, 1.0);
  float horizonHaze = pow(1.0 - ndv, 3.2) * smoothstep(-0.1, 0.35, ndlGeom) * eclipse;
  dayColor = mix(dayColor, vec3(0.24, 0.56, 1.0) * (0.45 + 0.55 * max(ndlGeom, 0.0)), horizonHaze * 0.52);

  // Warm sunset atmospheric bounce right at the terminator rim
  dayColor += vec3(0.85, 0.32, 0.09) * sunsetBand * pow(1.0 - ndv, 2.2) * 0.26 * eclipse;

  // NASA Black Marble city lights on the night hemisphere (softly veiled by thick clouds)
  float nightMask = smoothstep(0.06, -0.22, ndlGeom);
  float cloudCoverHere = texture2D(uCloudMap, cloudUv).r;
  vec3 cities = pow(max(nightLights, vec3(0.0)), vec3(1.35)) * vec3(1.55, 1.08, 0.62);
  cities *= nightMask * (1.0 - cloudCoverHere * 0.68) * 1.35;

  // Subtle moonlight/starlight cool fill on dark ocean/continents
  vec3 nightAmbient = dayAlbedo * vec3(0.008, 0.013, 0.024) * nightMask;

  vec3 finalColor = mix(nightAmbient, dayColor, dayTerm) + cities;

  gl_FragColor = vec4(finalColor, 1.0);
  #include <logdepthbuf_fragment>
}
