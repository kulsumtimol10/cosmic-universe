#include <common>
#include <logdepthbuf_pars_vertex>

varying vec2 vUv;

void main() {
  vUv = uv;
  // Camera-facing billboard anchored at mesh world position
  vec3 center = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float scaleX = length(vec3(modelMatrix[0].xyz));
  float scaleY = length(vec3(modelMatrix[1].xyz));

  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);

  vec3 worldPos = center + camRight * position.x * scaleX + camUp * position.y * scaleY;
  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  #include <logdepthbuf_vertex>
}
