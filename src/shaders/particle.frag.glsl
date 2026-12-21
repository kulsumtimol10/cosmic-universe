#version 300 es
precision highp float;
in vec3 vColor;
in float vType;
in float vSeed;
in float vFade;
uniform float uTime;
out vec4 fragColor;

// Premultiplied alpha blending (ONE, ONE_MINUS_SRC_ALPHA):
//   alpha = 0.0 -> pure additive starlight & emission nebulae
//   alpha > 0.0 -> realistic light absorption by dark interstellar dust lanes
void main() {
  if (vFade <= 0.002) discard;
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);

  if (vType < 0.5) {
    // Crisp star PSF: pinpoint Airy core + delicate halo + 4-point optical diffraction spikes
    float core = exp(-r2 * 24.0);
    float halo = exp(-r * 5.2) * 0.24 * pow(1.0 - r, 1.5);
    float spikes = 0.0;
    if (length(vColor) > 1.35) {
      float edge = smoothstep(1.0, 0.25, r);
      float sx = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 4.2);
      float sy = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 4.2);
      spikes = (sx + sy) * 0.48 * edge;
    }
    float twinkle = 0.95 + 0.05 * sin(uTime * 2.8 + vSeed * 62.8);
    float intensity = (core * 1.45 + halo + spikes) * twinkle * vFade;
    vec3 col = mix(vColor, vec3(1.0), core * 0.48) * intensity;
    fragColor = vec4(col, 0.0);
  } else if (vType < 1.5) {
    // Volumetric galactic gas / nebula cloud puff
    float ang = atan(uv.y, uv.x) + vSeed * 6.2831;
    float wisp = 0.78 + 0.22 * sin(ang * 3.0 + r * 4.5 + vSeed * 12.0) * cos(ang * 2.0 - r * 3.0);
    float falloff = pow(1.0 - r, 2.35) * wisp;
    vec3 col = vColor * falloff * vFade;
    fragColor = vec4(col, 0.0);
  } else if (vType < 2.5) {
    // Delicate interstellar dark dust absorption lane
    float ang = atan(uv.y, uv.x) + vSeed * 6.2831;
    float wisp = 0.72 + 0.28 * sin(ang * 2.0 + r * 5.0 + vSeed * 9.0);
    float falloff = pow(1.0 - r, 2.25) * wisp * vFade;
    float alpha = clamp(falloff * 0.28, 0.0, 0.42);
    fragColor = vec4(vColor * alpha, alpha);
  } else {
    // Deep-field miniature tilted spiral/elliptical galaxy sprite
    float ang = vSeed * 6.2831;
    float ca = cos(ang), sa = sin(ang);
    vec2 p = mat2(ca, -sa, sa, ca) * uv;
    float tilt = 0.30 + 0.70 * fract(vSeed * 17.3);
    p.y /= tilt;
    float gr = length(p);
    if (gr > 1.0) discard;
    float edge = smoothstep(1.0, 0.22, gr);
    float theta = atan(p.y, p.x);
    float arms = 0.5 + 0.5 * cos(theta * 2.0 - log(gr + 0.06) * 5.2 + vSeed * 9.0);
    float bulge = exp(-gr * gr * 16.0);
    float disk = exp(-gr * 4.2) * (0.42 + 0.58 * arms) * edge;
    vec3 coreCol = vec3(1.0, 0.88, 0.68) * bulge * 1.15;
    vec3 armCol = vColor * disk * 0.72;
    fragColor = vec4((coreCol + armCol) * vFade, 0.0);
  }
}
