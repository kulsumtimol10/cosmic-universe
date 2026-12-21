#version 300 es
precision highp float;
in vec2 vUv;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uTint;
out vec4 fragColor;

void main() {
  float r = length(vUv);
  if (r >= 1.0) discard;
  float ang = atan(vUv.y, vUv.x);
  float edgeFade = pow(clamp(1.0 - r, 0.0, 1.0), 2.4);

  float rays = 0.78
    + 0.14 * sin(ang * 7.0 + uTime * 0.25)
    + 0.10 * sin(ang * 13.0 - uTime * 0.4)
    + 0.08 * cos(ang * 21.0 + uTime * 0.18);

  float innerGlow = exp(-r * 6.5) * 1.95;
  float midCorona = exp(-r * 3.8) * 0.62 * rays;
  float outerHalo = pow(max(0.0, 1.0 - r), 4.2) * 0.34;

  float spikeX = exp(-abs(vUv.y) * 38.0) * exp(-abs(vUv.x) * 3.0) * 0.38;
  float spikeY = exp(-abs(vUv.x) * 38.0) * exp(-abs(vUv.y) * 3.4) * 0.20;

  vec3 col = (uTint * (innerGlow + midCorona + outerHalo) + vec3(1.0, 0.92, 0.80) * (spikeX + spikeY)) * edgeFade;
  fragColor = vec4(col * uIntensity, 0.0);
}
