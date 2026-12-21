#version 300 es
precision highp float;
in vec3 vLocalPos;
in vec3 vWorldRelPos;
in vec3 vNormal;

// uType:
//  0: Sun   1: Mercury  2: Venus  3: Earth  4: Mars   5: Jupiter
//  6: Saturn  7: Uranus  8: Neptune  9: Pluto  10: Moon/Rocky
//  11: Io  12: Europa  13: Titan  14: Enceladus/Ice
uniform int uType;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uRadius;
uniform vec3 uRingAxis;
uniform vec2 uRingBounds;
uniform float uHasRings;

out vec4 fragColor;

#include "common/noise.glsl"

float saturnRingDensity(float r) {
  if (r < 1.24 || r > 2.48) return 0.0;
  float d = 0.0;
  d += smoothstep(1.24, 1.32, r) * (1.0 - smoothstep(1.50, 1.54, r)) * 0.25;
  float bMask = smoothstep(1.52, 1.56, r) * (1.0 - smoothstep(1.94, 1.97, r));
  d += bMask * (0.78 + 0.18 * sin(r * 92.0) + 0.09 * sin(r * 210.0));
  float aMask = smoothstep(2.03, 2.06, r) * (1.0 - smoothstep(2.40, 2.43, r));
  float encke = 1.0 - exp(-pow((r - 2.34) * 75.0, 2.0)) * 0.92;
  d += aMask * encke * (0.58 + 0.14 * sin(r * 130.0));
  d += exp(-pow((r - 2.46) * 90.0, 2.0)) * 0.35;
  return clamp(d, 0.0, 0.95);
}

// Analytical ray-plane intersection: Saturn's rings casting dynamic shadow bands onto Saturn's clouds
float ringShadowOnPlanet(vec3 localSurfaceWorldDir, vec3 sunDir) {
  if (uHasRings < 0.5) return 1.0;
  float denom = dot(sunDir, uRingAxis);
  if (abs(denom) < 0.001) return 1.0;
  float t = -dot(localSurfaceWorldDir, uRingAxis) / denom;
  if (t <= 0.0) return 1.0;
  vec3 hit = localSurfaceWorldDir + sunDir * t;
  float r = length(hit);
  float dens = saturnRingDensity(r);
  return 1.0 - dens * 0.78;
}

void main() {
  vec3 p = normalize(vLocalPos);
  vec3 N = normalize(vNormal);
  vec3 V = normalize(-vWorldRelPos);
  vec3 L = normalize(uSunDir);

  // THE SUN — Animated HDR Solar Plasma + Limb Darkening + Sunspots
  if (uType == 0) {
    float t = uTime * 0.12;
    vec3 q = p * 3.8;
    float w1 = fbm3(q + vec3(t, -t * 0.6, t * 0.4));
    float gran = fbm(q * 2.6 + vec3(w1 * 1.5) - vec3(0.0, t * 0.8, 0.0));
    float fine = snoise(p * 28.0 + vec3(t * 2.1, -t * 1.4, w1 * 2.0));
    float spots = smoothstep(0.56, 0.72, fbm3(p * 3.2 + vec3(1.4, t * 0.15, -2.1)));

    float heat = clamp(0.62 + 0.36 * gran + 0.14 * fine - spots * 0.62, 0.05, 1.35);
    float mu = max(0.0, dot(N, V));
    float limb = pow(mu, 0.44);

    vec3 deepRed = vec3(0.95, 0.18, 0.02);
    vec3 fieryOrange = vec3(1.85, 0.72, 0.14);
    vec3 coreWhite = vec3(3.1, 2.75, 2.05);

    vec3 col = mix(deepRed, fieryOrange, smoothstep(0.15, 0.65, heat));
    col = mix(col, coreWhite, smoothstep(0.62, 1.12, heat) * limb);
    col += vec3(1.4, 0.38, 0.05) * pow(1.0 - mu, 3.0) * 0.65;
    fragColor = vec4(col, 1.0);
    return;
  }

  float NdotL = dot(N, L);
  float NdotV = max(0.0, dot(N, V));
  vec3 H = normalize(L + V);
  float fresnel = pow(1.0 - NdotV, 3.6);
  float rShadow = ringShadowOnPlanet(normalize(vNormal), L);

  vec3 albedo = vec3(0.5);
  vec3 emissive = vec3(0.0);
  float specStrength = 0.04;
  float specPower = 24.0;
  vec3 atmoColor = vec3(0.0);
  float atmoStrength = 0.0;

  if (uType == 1) {
    // MERCURY
    float c1 = craters3D(p, 5.5);
    float reg = fbm(p * 6.5);
    albedo = mix(vec3(0.24, 0.23, 0.22), vec3(0.58, 0.56, 0.53), clamp(0.45 + reg * 0.45 + c1 * 0.35, 0.0, 1.0));
  } else if (uType == 2) {
    // VENUS
    float t = uTime * 0.025;
    vec3 vp = vec3(p.x * cos(t) - p.z * sin(t), p.y, p.x * sin(t) + p.z * cos(t));
    float warp = fbm3(vp * 3.2 + vec3(0.0, vp.y * 2.5, 0.0));
    float bands = fbm(vec3(vp.x * 2.2 + warp * 1.4, vp.y * 7.5 + warp * 0.8, vp.z * 2.2));
    albedo = mix(vec3(0.76, 0.58, 0.34), vec3(0.96, 0.89, 0.72), clamp(0.52 + bands * 0.52, 0.0, 1.0));
    atmoColor = vec3(1.0, 0.82, 0.48);
    atmoStrength = 0.65;
    specStrength = 0.08;
  } else if (uType == 3) {
    // EARTH — Continents, Bathymetric Specular Oceans, Swirling Clouds + Shadows, Night City Lights, Polar Aurora
    float cont = fbm(p * 2.55 + vec3(1.7, -0.8, 2.3));
    float detail = fbm3(p * 11.0) * 0.14;
    float mtn = ridgedFbm(p * 6.5 + vec3(-1.2, 2.4, 0.7));
    float elev = cont + detail;
    float seaLevel = 0.03;
    float lat = abs(p.y);
    float iceMask = smoothstep(0.76, 0.90, lat + cont * 0.14);

    if (elev < seaLevel) {
      float depth = clamp((seaLevel - elev) * 3.2, 0.0, 1.0);
      albedo = mix(vec3(0.04, 0.34, 0.48), vec3(0.015, 0.065, 0.20), pow(depth, 0.62));
      specStrength = 0.78;
      specPower = 68.0;
    } else {
      float landH = clamp((elev - seaLevel) * 2.4, 0.0, 1.0);
      float arid = smoothstep(0.12, 0.55, fbm3(p * 4.2 + vec3(5.2))) * smoothstep(0.62, 0.15, abs(lat - 0.34));
      albedo = mix(vec3(0.06, 0.24, 0.09), vec3(0.19, 0.33, 0.12), smoothstep(0.0, 0.4, landH));
      albedo = mix(albedo, vec3(0.66, 0.54, 0.35), arid * 0.88);
      albedo = mix(albedo, vec3(0.36, 0.33, 0.30), smoothstep(0.42, 0.78, landH + mtn * 0.32));
      albedo = mix(albedo, vec3(0.92, 0.95, 0.98), smoothstep(0.74, 0.92, landH + mtn * 0.42));
      specStrength = 0.05;
    }
    albedo = mix(albedo, vec3(0.92, 0.96, 1.0), iceMask);
    specStrength = mix(specStrength, 0.18, iceMask);

    // Animated swirling clouds + surface shadow offset
    float ct = uTime * 0.014;
    vec3 cp = vec3(p.x * cos(ct) - p.z * sin(ct), p.y, p.x * sin(ct) + p.z * cos(ct));
    float cw = fbm3(cp * 3.1 + vec3(2.0));
    float clouds = smoothstep(0.04, 0.56, fbm(cp * 4.6 + vec3(cw * 1.15, -cw * 0.6, cw * 0.9)));
    float cloudShadow = smoothstep(0.06, 0.58, fbm((cp + vec3(0.018, 0.0, 0.012)) * 4.6 + vec3(cw * 1.15)));
    albedo *= (1.0 - cloudShadow * 0.36);

    vec3 cloudTint = mix(vec3(1.0, 0.68, 0.48), vec3(0.98, 0.99, 1.0), smoothstep(-0.08, 0.25, NdotL));
    albedo = mix(albedo, cloudTint, clouds * 0.88);
    specStrength *= (1.0 - clouds * 0.85);

    // Night-side coastal city lights
    float nightMask = smoothstep(0.06, -0.22, NdotL);
    if (nightMask > 0.01 && elev >= seaLevel && iceMask < 0.35) {
      float urbanRegion = smoothstep(0.18, 0.55, fbm3(p * 7.5 + vec3(3.3))) * smoothstep(0.72, 0.15, lat);
      float coastalBoost = smoothstep(0.28, 0.0, elev - seaLevel) * 0.65 + 0.35;
      float lights = smoothstep(0.32, 0.72, snoise(p * 42.0)) * smoothstep(0.15, 0.68, snoise(p * 86.0 + 7.1));
      float city = lights * urbanRegion * coastalBoost * (1.0 - clouds * 0.72);
      emissive += vec3(1.65, 1.12, 0.52) * city * nightMask * 2.1;
    }

    // Polar Aurora Borealis & Australis
    float aurBand = exp(-pow((lat - 0.89) * 18.0, 2.0));
    if (aurBand > 0.01) {
      float wave = snoise(vec3(p.x * 11.0 + uTime * 0.35, p.z * 11.0 - uTime * 0.28, p.y * 5.0));
      float curtain = smoothstep(0.18, 0.78, wave) * aurBand;
      vec3 aurCol = mix(vec3(0.12, 1.15, 0.58), vec3(0.55, 0.22, 1.05), smoothstep(0.87, 0.94, lat));
      emissive += aurCol * curtain * (0.28 + 0.72 * nightMask) * 0.85;
    }

    float sunset = exp(-pow((NdotL + 0.03) * 5.5, 2.0)) * (1.0 - NdotV * 0.45);
    atmoColor = mix(vec3(0.24, 0.58, 1.15), vec3(1.15, 0.42, 0.18), sunset * 0.72);
    atmoStrength = 0.85;
  } else if (uType == 4) {
    // MARS
    float terrain = fbm(p * 3.8 + vec3(-2.1, 1.3, 0.9));
    float basalt = smoothstep(0.1, 0.52, fbm3(p * 2.9 + vec3(4.2, -1.7, 2.1)));
    float canyon = exp(-pow((p.y + 0.12 + 0.04 * sin(p.x * 6.0)) * 22.0, 2.0)) * smoothstep(0.1, 0.65, p.x);
    albedo = mix(vec3(0.76, 0.34, 0.18), vec3(0.86, 0.52, 0.31), clamp(0.5 + terrain * 0.55, 0.0, 1.0));
    albedo = mix(albedo, vec3(0.32, 0.18, 0.14), basalt * 0.58 + canyon * 0.45);
    float polar = smoothstep(0.87, 0.95, abs(p.y) + terrain * 0.07);
    albedo = mix(albedo, vec3(0.95, 0.92, 0.90), polar);
    atmoColor = vec3(0.95, 0.56, 0.36);
    atmoStrength = 0.42;
  } else if (uType == 5) {
    // JUPITER — Turbulent Zonal Bands & Great Red Spot
    float t = uTime * 0.008;
    float lon = atan(p.z, p.x);
    float lat = asin(clamp(p.y, -1.0, 1.0));
    float jet = sin(lat * 16.0) * 0.045;
    vec3 jp = vec3(cos(lon + jet + t), p.y * 1.4, sin(lon + jet + t));
    float turb1 = fbm(jp * vec3(2.8, 9.5, 2.8));
    float turb2 = fbm3(jp * vec3(6.5, 18.0, 6.5) + vec3(turb1 * 1.3));
    float yBand = lat * 9.2 + turb1 * 0.72 + turb2 * 0.28;
    albedo = mix(vec3(0.76, 0.54, 0.35), vec3(0.93, 0.86, 0.74), smoothstep(-0.6, 0.65, sin(yBand)));
    albedo = mix(albedo, vec3(0.54, 0.32, 0.21), smoothstep(0.25, 0.92, cos(yBand * 1.85 + 0.8)) * 0.62);
    albedo = mix(albedo, vec3(0.45, 0.48, 0.54), smoothstep(0.76, 0.98, abs(p.y)) * 0.65);

    float dLon = mod(lon - 0.6 + 3.14159265, 6.2831853) - 3.14159265;
    vec2 gPos = vec2(dLon * 2.75, (lat + 0.37) * 5.6);
    float gDist = length(gPos);
    if (gDist < 1.15) {
      float swirlAng = atan(gPos.y, gPos.x) + (1.15 - gDist) * 4.5;
      float swirl = 0.5 + 0.5 * sin(swirlAng * 3.0 + gDist * 10.0 + turb2 * 3.0);
      vec3 spotCol = mix(vec3(0.84, 0.32, 0.18), vec3(0.95, 0.58, 0.38), swirl * 0.55);
      albedo = mix(albedo, spotCol, smoothstep(1.05, 0.25, gDist) * 0.92);
    }
    atmoColor = vec3(0.88, 0.78, 0.65);
    atmoStrength = 0.34;
    specStrength = 0.08;
  } else if (uType == 6) {
    // SATURN
    float lat = asin(clamp(p.y, -1.0, 1.0));
    float warp = fbm3(vec3(p.x * 2.2, p.y * 10.0, p.z * 2.2)) * 0.22;
    float bands = sin(lat * 15.0 + warp * 4.0) * 0.5 + 0.5;
    float sub = sin(lat * 32.0 + warp * 7.0) * 0.5 + 0.5;
    albedo = mix(vec3(0.75, 0.62, 0.43), vec3(0.89, 0.80, 0.60), bands);
    albedo = mix(albedo, vec3(0.96, 0.91, 0.76), sub * 0.42);
    albedo = mix(albedo, vec3(0.46, 0.54, 0.56), smoothstep(0.82, 0.98, abs(p.y)) * 0.68);
    atmoColor = vec3(0.92, 0.84, 0.64);
    atmoStrength = 0.38;
  } else if (uType == 7) {
    // URANUS
    float band = sin(p.y * 10.0 + fbm3(p * 3.0) * 0.4) * 0.5 + 0.5;
    albedo = mix(vec3(0.50, 0.80, 0.86), vec3(0.69, 0.92, 0.95), band * 0.6 + 0.25);
    albedo = mix(albedo, vec3(0.78, 0.95, 0.98), smoothstep(0.65, 0.98, p.y) * 0.45);
    atmoColor = vec3(0.55, 0.88, 0.98);
    atmoStrength = 0.55;
    specStrength = 0.12;
  } else if (uType == 8) {
    // NEPTUNE
    float warp = fbm3(vec3(p.x * 2.5, p.y * 8.0, p.z * 2.5));
    float bands = sin(p.y * 14.0 + warp * 2.2) * 0.5 + 0.5;
    albedo = mix(vec3(0.09, 0.21, 0.62), vec3(0.18, 0.42, 0.88), bands);
    float cirrus = smoothstep(0.58, 0.82, fbm(vec3(p.x * 3.5, p.y * 24.0 + warp * 1.5, p.z * 3.5)));
    albedo = mix(albedo, vec3(0.78, 0.90, 1.0), cirrus * 0.65);
    float dSpot = length(vec2(atan(p.z, p.x) + 0.5, (p.y + 0.32) * 3.2));
    albedo = mix(albedo, vec3(0.04, 0.09, 0.32), smoothstep(0.52, 0.12, dSpot) * 0.72);
    atmoColor = vec3(0.26, 0.56, 1.15);
    atmoStrength = 0.68;
    specStrength = 0.14;
  } else if (uType == 9) {
    // PLUTO — Tombaugh Regio Heart Glacier
    float n = fbm(p * 4.5);
    albedo = mix(vec3(0.52, 0.32, 0.24), vec3(0.84, 0.78, 0.72), clamp(0.5 + n * 0.55, 0.0, 1.0));
    vec2 hp = vec2(atan(p.z, p.x) - 0.4, (p.y - 0.08) * 1.6);
    float heart = length(vec2(hp.x * 1.25, hp.y - abs(hp.x) * 0.48 + 0.14));
    albedo = mix(albedo, vec3(0.95, 0.91, 0.86), smoothstep(0.56, 0.24, heart) * 0.92);
    atmoColor = vec3(0.45, 0.68, 0.95);
    atmoStrength = 0.25;
  } else if (uType == 10) {
    // MOON & ROCKY MOONS
    float maria = smoothstep(-0.08, 0.36, fbm(p * 2.4 + vec3(0.7, -1.3, 2.2)));
    float c1 = craters3D(p, 6.0);
    albedo = mix(vec3(0.68, 0.67, 0.65), vec3(0.24, 0.25, 0.27), maria * 0.72);
    albedo *= (0.85 + 0.25 * clamp(c1 + 0.5, 0.0, 1.2));
  } else if (uType == 11) {
    // IO
    float n = fbm(p * 5.2);
    float volc = smoothstep(0.42, 0.75, snoise(p * 11.0));
    albedo = mix(vec3(0.88, 0.76, 0.28), vec3(0.78, 0.42, 0.16), clamp(0.5 + n * 0.6, 0.0, 1.0));
    albedo = mix(albedo, vec3(0.22, 0.14, 0.10), volc * 0.68);
  } else if (uType == 12) {
    // EUROPA
    float cracks = pow(1.0 - abs(snoise(p * 7.5 + vec3(fbm3(p * 3.0) * 0.7))), 6.0);
    albedo = mix(vec3(0.86, 0.84, 0.78), vec3(0.56, 0.36, 0.26), cracks * 0.82);
    specStrength = 0.26;
  } else if (uType == 13) {
    // TITAN
    float haze = fbm3(p * 3.5);
    albedo = mix(vec3(0.76, 0.54, 0.24), vec3(0.90, 0.72, 0.36), 0.5 + haze * 0.4);
    atmoColor = vec3(0.95, 0.68, 0.30);
    atmoStrength = 0.72;
  } else {
    // ENCELADUS / ICY WORLDS
    float f = fbm(p * 6.0);
    float stripes = pow(1.0 - abs(snoise(p * 9.0)), 5.0) * smoothstep(-0.3, -0.85, p.y);
    albedo = mix(vec3(0.86, 0.90, 0.95), vec3(0.52, 0.74, 0.92), stripes * 0.7 + f * 0.12);
    specStrength = 0.25;
  }

  // Analytical 3D tangent-space relief shading (zero 2x2 screen-space derivative artifacts)
  vec3 litN = N;
  if (uType == 1 || uType == 3 || uType == 4 || uType == 9 || uType == 10) {
    vec3 upRef = abs(p.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tLoc = normalize(cross(upRef, p));
    vec3 bLoc = cross(p, tLoc);
    float eps = 0.008;
    float h0 = 0.0, hx = 0.0, hy = 0.0;
    float bumpAmt = 0.0;
    if (uType == 3) {
      float landMask = smoothstep(0.03, 0.14, fbm(p * 2.55 + vec3(1.7, -0.8, 2.3)));
      h0 = ridgedFbm(p * 6.5 + vec3(-1.2, 2.4, 0.7));
      hx = ridgedFbm(normalize(p + tLoc * eps) * 6.5 + vec3(-1.2, 2.4, 0.7));
      hy = ridgedFbm(normalize(p + bLoc * eps) * 6.5 + vec3(-1.2, 2.4, 0.7));
      bumpAmt = 0.14 * landMask;
    } else {
      float freq = (uType == 4) ? 7.5 : 10.0;
      h0 = fbm3(p * freq);
      hx = fbm3(normalize(p + tLoc * eps) * freq);
      hy = fbm3(normalize(p + bLoc * eps) * freq);
      bumpAmt = (uType == 1 || uType == 10) ? 0.22 : 0.14;
    }
    vec3 wUp = abs(N.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tW = normalize(cross(wUp, N));
    vec3 bW = cross(N, tW);
    float gx = clamp((hx - h0) / eps, -3.0, 3.0);
    float gy = clamp((hy - h0) / eps, -3.0, 3.0);
    litN = normalize(N - (tW * gx + bW * gy) * bumpAmt);
  }

  float litDiff = max(0.0, dot(litN, L)) * rShadow;
  float spec = pow(max(0.0, dot(litN, H)), specPower) * specStrength * smoothstep(0.0, 0.15, NdotL) * rShadow;

  vec3 ambient = albedo * vec3(0.018, 0.024, 0.042);
  vec3 sunColor = vec3(1.18, 1.14, 1.08);
  vec3 direct = (albedo * litDiff + vec3(spec)) * sunColor;
  vec3 atmo = atmoColor * fresnel * atmoStrength * smoothstep(-0.22, 0.45, NdotL) * rShadow;

  fragColor = vec4(ambient + direct + atmo + emissive, 1.0);
}
