#version 300 es
precision highp float;
layout(location=0) in vec4 aOrbit; // radius, angle0, speed, yOffset
layout(location=1) in vec2 aStyle; // size, brightness

uniform mat4 uViewProj;
uniform vec3 uOriginRel;
uniform float uSimTime;
uniform float uViewportH;
uniform float uPixelRatio;
uniform float uAlpha;

out float vBright;
out float vAlpha;

void main() {
  float ang = aOrbit.y + uSimTime * aOrbit.z;
  vec3 p = uOriginRel + vec3(cos(ang) * aOrbit.x, aOrbit.w, sin(ang) * aOrbit.x);
  vec4 clip = uViewProj * vec4(p, 1.0);
  gl_Position = clip;
  float px = (aStyle.x * uViewportH) / max(1.0, clip.w);
  gl_PointSize = clamp(px, 1.1 * uPixelRatio, 4.8 * uPixelRatio);
  vBright = aStyle.y * (0.78 + 0.22 * sin(ang * 13.0 + aOrbit.x));
  vAlpha = uAlpha;
}
