#include <common>
#include <logdepthbuf_pars_vertex>

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  mat3 normalMat = mat3(modelMatrix);
  vWorldNormal = normalize(normalMat * normal);

  // Analytical spherical east-pointing tangent aligned with equirectangular U
  vec3 localPole = vec3(0.0, 1.0, 0.0);
  vec3 localT = cross(localPole, normalize(position));
  if (dot(localT, localT) < 1e-5) {
    localT = vec3(1.0, 0.0, 0.0);
  }
  vWorldTangent = normalize(normalMat * normalize(localT));

  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}
