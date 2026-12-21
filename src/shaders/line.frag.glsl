#version 300 es
precision highp float;
in vec4 vColor;
out vec4 fragColor;

void main() {
  if (vColor.a <= 0.003) discard;
  fragColor = vec4(vColor.rgb * vColor.a, 0.0);
}
