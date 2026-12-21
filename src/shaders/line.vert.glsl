#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aColor;
uniform mat4 uViewProj;
uniform vec3 uOriginRel;
uniform float uAlpha;
out vec4 vColor;

void main() {
  gl_Position = uViewProj * vec4(uOriginRel + aPos, 1.0);
  vColor = vec4(aColor.rgb, aColor.a * uAlpha);
}
