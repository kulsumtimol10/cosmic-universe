#version 300 es
precision highp float;
in float vBright;
in float vAlpha;
out vec4 fragColor;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float shade = (1.0 - r2) * vBright;
  vec3 rock = vec3(0.62, 0.56, 0.50) * shade * vAlpha;
  fragColor = vec4(rock, vAlpha * smoothstep(1.0, 0.3, r2));
}
