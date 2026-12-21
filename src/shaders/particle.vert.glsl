#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aColor;
layout(location=2) in float aSize;
layout(location=3) in float aType; // 0:star, 1:nebula/cloud, 2:dust, 3:mini-galaxy

uniform mat4 uViewProj;
uniform mat4 uModel;
uniform float uPixelRatio;
uniform float uViewportH;
uniform float uAlpha;
uniform float uSizeScale;
uniform float uMinPx;
uniform float uMaxPx;
uniform float uTime;

out vec3 vColor;
out float vType;
out float vSeed;
out float vFade;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vec4 clip = uViewProj * wp;
  gl_Position = clip;

  float px = (aSize * uSizeScale * uViewportH) / max(1.0, clip.w);
  float clampedPx = clamp(px, uMinPx * uPixelRatio, uMaxPx * uPixelRatio);

  // Preserve photographic surface brightness when distant stars sub-pixel clamp
  float ratio = clamp(px / max(clampedPx, 0.001), 0.0, 1.0);
  float areaPreserve = max(0.08, pow(ratio, 1.55));

  gl_PointSize = clampedPx;
  vColor = aColor;
  vType = aType;
  vSeed = fract(sin(dot(aPos.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vFade = uAlpha * (aType < 0.5 ? mix(areaPreserve, 1.0, 0.22) : 1.0);
}
