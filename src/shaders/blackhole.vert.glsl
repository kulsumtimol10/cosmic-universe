#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uViewProj;
uniform mat4 uModel;
out vec3 vLocalPos;

void main() {
  vLocalPos = aPos;
  gl_Position = uViewProj * uModel * vec4(aPos, 1.0);
}
