#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform float uExposure;
out vec4 fragColor;

vec3 acesFilm(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec3 scene = texture(uScene, vUv).rgb;
  vec3 b1 = texture(uBloom1, vUv).rgb;
  vec3 b2 = texture(uBloom2, vUv).rgb;
  vec3 b3 = texture(uBloom3, vUv).rgb;

  vec3 hdr = (scene + b1 * 0.34 + b2 * 0.44 + b3 * 0.56) * uExposure;
  vec3 mapped = acesFilm(hdr);

  vec2 centered = vUv * 2.0 - 1.0;
  float vig = 1.0 - dot(centered, centered) * 0.14;
  mapped *= clamp(vig, 0.72, 1.0);

  mapped = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));
  fragColor = vec4(mapped, 1.0);
}
