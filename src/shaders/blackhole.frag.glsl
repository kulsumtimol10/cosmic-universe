#version 300 es
precision highp float;
in vec3 vLocalPos;
uniform vec3 uCamLocal;
uniform float uTime;
uniform float uFade;
out vec4 fragColor;

#include "common/noise.glsl"

// Real-time general-relativistic raymarching in Schwarzschild spacetime (Sagittarius A*):
// Integrates null geodesic photon deflection: d^2r/dlambda^2 = -1.5 * Rs * |L|^2 * r / |r|^5
void main() {
  if (uFade <= 0.01) discard;
  vec3 ro = uCamLocal;
  vec3 rd = normalize(vLocalPos - ro);

  float b = dot(ro, rd);
  float c = dot(ro, ro) - 1.0;
  float disc = b * b - c;
  if (disc < 0.0) discard;
  float tStart = max(0.0, -b - sqrt(disc));

  vec3 pos = ro + rd * tStart;
  vec3 dir = rd;

  const float Rs = 0.115;
  const float rIn = 0.175;
  const float rOut = 0.92;

  vec3 accum = vec3(0.0);
  float captured = 0.0;
  float minR = 10.0;

  for (int i = 0; i < 84; i++) {
    float r = length(pos);
    minR = min(minR, r);
    if (r < Rs * 1.02) {
      captured = 1.0;
      break;
    }
    if (r > 1.08 && i > 6) break;

    vec3 hVec = cross(pos, dir);
    float h2 = dot(hVec, hVec);
    float stepSize = clamp(r * 0.11, 0.015, 0.068);
    vec3 accel = -1.5 * Rs * h2 * pos / max(pow(r, 5.0), 1e-5);
    vec3 nextDir = normalize(dir + accel * stepSize);
    vec3 nextPos = pos + nextDir * stepSize;

    // Exact smooth equatorial plane-crossing interpolation for accretion disk plasma
    float prevY = pos.y;
    float currY = nextPos.y;
    if (prevY * currY <= 0.0) {
      float frac = abs(prevY) / max(abs(prevY) + abs(currY), 1e-6);
      vec3 hitP = mix(pos, nextPos, clamp(frac, 0.0, 1.0));
      float hr = length(hitP.xz);
      if (hr > rIn && hr < rOut) {
        float ang = atan(hitP.z, hitP.x);
        float omega = uTime * (0.45 / pow(hr + 0.08, 1.1));
        float spiral = fbm3(vec3(cos(ang + omega + 5.2 * log(hr)) * 3.8, 0.0, sin(ang + omega + 5.2 * log(hr)) * 3.8));
        float fine = snoise(vec3(cos(ang + omega * 1.3 + 9.0 * log(hr)) * 7.0, 0.5, sin(ang + omega * 1.3 + 9.0 * log(hr)) * 7.0));
        float rings = 0.68 + 0.24 * sin(hr * 56.0 - uTime * 1.1 + spiral * 3.2) + 0.12 * fine;
        float radialEnv = smoothstep(rIn, rIn + 0.06, hr) * pow(1.0 - smoothstep(rIn, rOut, hr), 1.55);

        // Relativistic Doppler beaming: approaching plasma blueshifts & brightens
        vec3 vel = normalize(vec3(-hitP.z, 0.0, hitP.x));
        float dop = clamp(dot(vel, -rd), -0.85, 0.85);
        float beam = pow(1.0 / (1.0 - 0.50 * dop), 2.15);

        vec3 hotCol = vec3(1.20, 0.98, 0.86);
        vec3 midCol = vec3(1.42, 0.56, 0.14);
        vec3 coolCol = vec3(0.55, 0.10, 0.02);
        float temp = clamp(1.05 - (hr - rIn) / (rOut - rIn) + dop * 0.28 + spiral * 0.22, 0.0, 1.0);
        vec3 plasmaCol = mix(coolCol, midCol, smoothstep(0.0, 0.52, temp));
        plasmaCol = mix(plasmaCol, hotCol, smoothstep(0.52, 1.0, temp));

        float grazing = clamp(0.28 / max(abs(nextDir.y), 0.16), 0.55, 2.2);
        float density = radialEnv * (0.58 + 0.48 * spiral) * rings * grazing;
        accum += plasmaCol * density * beam * 0.72;
      }
    }

    pos = nextPos;
    dir = nextDir;
  }

  // Einstein Photon Ring strictly outside the pitch-black event horizon shadow
  float photonRing = (1.0 - captured) * exp(-pow((minR - Rs * 1.48) * 32.0, 2.0)) * 2.6;
  accum += vec3(1.45, 0.88, 0.44) * photonRing;

  float alpha = clamp(captured + clamp(length(accum) * 0.45, 0.0, 1.0), 0.0, 1.0) * uFade;
  if (alpha < 0.005) discard;
  fragColor = vec4(accum * uFade, captured * uFade);
}
