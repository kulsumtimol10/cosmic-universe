#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uViewProj;
uniform mat4 uModel;
out vec3 vLocalPos;
out vec3 vWorldRelPos;

void main() {
  vLocalPos = aPos;
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldRelPos = wp.xyz;
  gl_Position = uViewProj * wp;
}
