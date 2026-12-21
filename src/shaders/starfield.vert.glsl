#include <common>
#include <logdepthbuf_pars_vertex>

attribute float aSize;
attribute vec3 aColor;
attribute float aBright;

uniform float uPixelRatio;
uniform float uExposureScale;

varying vec3 vColor;
varying float vBright;

void main() {
  vColor = aColor;
  vBright = aBright * uExposureScale;

  // Anchored to camera so stars live effectively at infinity with zero parallax drift
  vec3 worldPos = cameraPosition + position;
  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  gl_PointSize = clamp(aSize * uPixelRatio, 1.15, 11.0);
  #include <logdepthbuf_vertex>
}
