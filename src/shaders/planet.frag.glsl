#include <common>
#include <logdepthbuf_pars_fragment>

uniform sampler2D uMap;
uniform sampler2D uRingMap;
uniform vec3 uSunPos;
uniform float uSunRadius;
uniform vec3 uTint;
uniform int uBrdfMode;      // 0 = Oren-Nayar, 1 = Lommel-Seeliger regolith, 2 = Minnaert gas giant
uniform float uBumpScale;

// Optional Saturn/Uranus ring shadow projected onto planet surface
uniform int uHasRingShadow;
uniform vec3 uPlanetCenter;
uniform vec3 uRingNormal;
uniform float uRingInner;
uniform float uRingOuter;
uniform float uRingOpacity;

// Up to 4 analytical spherical shadow casters (e.g. Galilean moons on Jupiter, Earth on Moon)
uniform int uCasterCount;
uniform vec4 uCasters[4];   // xyz = world position, w = radius
uniform vec3 uEclipseTint;  // e.g. subtle copper-red umbra for Earth eclipsing Moon

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;

float luma3(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float computeEclipse(vec3 fragPos, vec3 sunPos, vec3 occPos, float occRadius, float sunRadius) {
  vec3 toSun = sunPos - fragPos;
  float distToSun = length(toSun);
  vec3 sunDir = toSun / max(distToSun, 1e-5);

  vec3 toOcc = occPos - fragPos;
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

  vec3 albedo = texture2D(uMap, vUv).rgb * uTint;

  // Smooth central-difference micro-bump relief from albedo luminance (zero quad artifacts)
  vec3 N = Ngeom;
  if (uBumpScale > 0.0005) {
    vec2 texel = vec2(1.0 / 2048.0, 1.0 / 1024.0);
    float hL = luma3(texture2D(uMap, vec2(fract(vUv.x - texel.x), vUv.y)).rgb);
    float hR = luma3(texture2D(uMap, vec2(fract(vUv.x + texel.x), vUv.y)).rgb);
    float hD = luma3(texture2D(uMap, vec2(vUv.x, clamp(vUv.y - texel.y, 0.001, 0.999))).rgb);
    float hU = luma3(texture2D(uMap, vec2(vUv.x, clamp(vUv.y + texel.y, 0.001, 0.999))).rgb);
    vec2 grad = vec2(hR - hL, hU - hD) * (uBumpScale * 155.0);
    N = normalize(Ngeom - T * grad.x - B * grad.y);
  }

  float ndlGeom = dot(Ngeom, L);
  float ndl = max(dot(N, L), 0.0);
  float ndv = max(dot(N, V), 0.001);

  // Select physically motivated planetary BRDF
  float shading = ndl;
  if (uBrdfMode == 1) {
    // Lommel-Seeliger lunar/Mercury regolith model: crisp opposition brightness + stark crater shadows
    float ls = (ndl / max(ndl + ndv, 0.001)) * 1.95;
    float lambert = ndl;
    shading = mix(lambert, ls, 0.62) * smoothstep(-0.04, 0.08, ndlGeom);
  } else if (uBrdfMode == 2) {
    // Minnaert limb-darkened gas/ice giant scattering (Cassini/Juno look)
    float k = 0.78;
    shading = pow(max(ndl, 0.0), k) * pow(max(ndv, 0.001), k - 1.0) * 0.96;
    shading *= smoothstep(-0.08, 0.14, ndlGeom);
  } else {
    // Simplified Oren-Nayar dusty/rocky matte surface (Mars, Venus, icy moons)
    float sigma2 = 0.45;
    float A = 1.0 - 0.5 * (sigma2 / (sigma2 + 0.33));
    float Bterm = 0.45 * (sigma2 / (sigma2 + 0.09));
    vec3 lProj = normalize(L - N * ndl);
    vec3 vProj = normalize(V - N * ndv);
    float cosPhi = max(0.0, dot(lProj, vProj));
    float sinAlpha = sqrt(max(0.0, 1.0 - min(ndl, ndv) * min(ndl, ndv)));
    float tanBeta = sqrt(max(0.0, 1.0 - max(ndl, ndv) * max(ndl, ndv))) / max(max(ndl, ndv), 0.01);
    shading = ndl * (A + Bterm * cosPhi * sinAlpha * tanBeta) * smoothstep(-0.05, 0.1, ndlGeom);
  }

  // Bidirectional Saturn/Uranus ring shadow projected onto planet's clouds
  float ringShadow = 1.0;
  if (uHasRingShadow == 1 && ndlGeom > -0.05) {
    vec3 rn = normalize(uRingNormal);
    float denom = dot(L, rn);
    if (abs(denom) > 1e-4) {
      float t = dot(uPlanetCenter - vWorldPos, rn) / denom;
      if (t > 0.0) {
        vec3 hit = vWorldPos + L * t;
        float dist = length(hit - uPlanetCenter);
        if (dist >= uRingInner && dist <= uRingOuter) {
          float ru = clamp((dist - uRingInner) / max(uRingOuter - uRingInner, 1e-4), 0.0, 1.0);
          vec4 rTex = texture2D(uRingMap, vec2(ru, 0.5));
          float ringDensity = rTex.a * max(max(rTex.r, rTex.g), rTex.b);
          ringShadow = 1.0 - clamp(ringDensity * uRingOpacity * 0.92, 0.0, 0.92);
        }
      }
    }
  }

  // Analytical moon/planet eclipse shadows (Galilean transits on Jupiter, blood-moon umbra on Moon)
  float eclipse = 1.0;
  for (int i = 0; i < 4; i++) {
    if (i < uCasterCount && uCasters[i].w > 0.0) {
      eclipse = min(eclipse, computeEclipse(vWorldPos, uSunPos, uCasters[i].xyz, uCasters[i].w, uSunRadius));
    }
  }

  vec3 shadowLight = mix(uEclipseTint, vec3(1.0), eclipse);
  vec3 direct = albedo * (shading * 1.25 * ringShadow) * shadowLight;

  // Deep space starlight ambient (near-black night side for genuine IMAX space contrast)
  vec3 ambient = albedo * vec3(0.008, 0.010, 0.014);

  gl_FragColor = vec4(direct + ambient, 1.0);
  #include <logdepthbuf_fragment>
}
