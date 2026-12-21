#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;

uniform mat4 uViewProj;
uniform mat4 uModel;
uniform mat3 uNormalMat;

out vec3 vLocalPos;
out vec3 vWorldRelPos;
out vec3 vNormal;

void main() {
  vLocalPos = aPos;
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldRelPos = wp.xyz;
  vNormal = normalize(uNormalMat * aNormal);
  gl_Position = uViewProj * wp;
}
