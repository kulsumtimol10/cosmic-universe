#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vWorldRelPos;
uniform vec3 uSunDir;
uniform vec3 uColor;
uniform float uIntensity;
out vec4 fragColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(-vWorldRelPos);
  // Back-face atmosphere shell (R = 1.11): feathers smoothly to zero at outer boundary
  // and peaks along the sunlit horizon where atmospheric optical depth is greatest
  float ndv = abs(dot(N, V));
  float rim = pow(clamp(ndv * 2.15, 0.0, 1.0), 3.6);
  float sunLit = smoothstep(-0.28, 0.52, dot(N, normalize(uSunDir)));
  vec3 col = uColor * rim * sunLit * uIntensity * 1.15;
  fragColor = vec4(col, 0.0);
}
