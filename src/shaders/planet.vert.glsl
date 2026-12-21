#include <common>
#include <logdepthbuf_pars_vertex>

uniform vec3 uLocalScale;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;

  // Exact analytical inverse-transpose normal for oblate planets & triaxial moons
  vec3 invSqScale = vec3(1.0) / max(uLocalScale * uLocalScale, vec3(1e-4));
  mat3 modelRotScale = mat3(modelMatrix);
  vWorldNormal = normalize(modelRotScale * (normal * invSqScale));

  vec3 localT = cross(vec3(0.0, 1.0, 0.0), normalize(position));
  if (dot(localT, localT) < 1e-5) {
    localT = vec3(1.0, 0.0, 0.0);
  }
  vWorldTangent = normalize(modelRotScale * normalize(localT));

  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}
