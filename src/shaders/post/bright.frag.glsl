#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
out vec4 fragColor;

void main() {
  vec3 c = texture(uScene, vUv).rgb;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float knee = 0.45;
  float thresh = 0.62;
  float soft = clamp(lum - thresh + knee, 0.0, 2.0 * knee);
  soft = (soft * soft) / (4.0 * knee + 1e-4);
  float contrib = max(soft, lum - thresh) / max(lum, 1e-4);
  fragColor = vec4(c * max(contrib, 0.0), 1.0);
}
