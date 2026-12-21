#include <common>
#include <logdepthbuf_pars_fragment>

varying vec3 vColor;
varying float vBright;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;

  // Crisp Airy-disk core + soft optical halo
  float core = exp(-r2 * 10.5);
  float halo = exp(-r2 * 2.6) * 0.35;

  // Subtle 4-point optical diffraction cross only on the brightest magnitude < 0.8 stars
  float crossSpike = 0.0;
  if (vBright > 1.35) {
    float sx = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 3.8);
    float sy = exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 3.8);
    crossSpike = (sx + sy) * 0.28 * smoothstep(1.35, 2.2, vBright);
  }

  float alpha = clamp((core + halo + crossSpike) * min(vBright, 1.0), 0.0, 1.0);
  vec3 col = vColor * (core * 1.45 + halo * 0.6 + crossSpike) * vBright;

  gl_FragColor = vec4(col, alpha);
  #include <logdepthbuf_fragment>
}
