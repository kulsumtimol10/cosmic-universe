#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
uniform mat4 uViewProj;
uniform vec3 uCenterRel;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uScale;
out vec2 vUv;

void main() {
  vUv = aPos;
  vec3 wp = uCenterRel + (uCamRight * aPos.x + uCamUp * aPos.y) * uScale;
  gl_Position = uViewProj * vec4(wp, 1.0);
}
