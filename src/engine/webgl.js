// WebGL 2 context setup, async .glsl loader with #include preprocessing, and HDR bloom FBO manager

const shaderSourceCache = new Map();

async function fetchShaderFile(relPath) {
  if (shaderSourceCache.has(relPath)) return shaderSourceCache.get(relPath);
  const url = new URL(`../shaders/${relPath}`, import.meta.url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch shader ${relPath} (${res.status})`);
  const text = await res.text();
  shaderSourceCache.set(relPath, text);
  return text;
}

export async function loadShaderSource(relPath) {
  const raw = await fetchShaderFile(relPath);
  const includeRe = /^[ \t]*#include\s+"([^"]+)"[ \t]*$/gm;
  const matches = [...raw.matchAll(includeRe)];
  if (!matches.length) return raw;

  let resolved = raw;
  for (const m of matches) {
    const incText = await loadShaderSource(m[1]);
    resolved = resolved.replace(m[0], incText);
  }
  return resolved;
}

export function createWebGL2Context(canvas) {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  if (!gl) {
    throw new Error('WebGL 2 is required to render COSMOS. Please open in a modern browser.');
  }
  const extColorFloat = gl.getExtension('EXT_color_buffer_float');
  const extFloatLinear = gl.getExtension('OES_texture_float_linear');
  return { gl, useHDR: Boolean(extColorFloat), extFloatLinear: Boolean(extFloatLinear) };
}

function compileShader(gl, type, src, label) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    console.error(`Shader compile error [${label}]:`, log);
    throw new Error(`Shader compile failed [${label}]: ${log}`);
  }
  return s;
}

export async function loadProgram(gl, vsPath, fsPath, uniformNames) {
  const [vsSrc, fsSrc] = await Promise.all([
    loadShaderSource(vsPath),
    loadShaderSource(fsPath)
  ]);
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vsSrc, vsPath));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, fsPath));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    throw new Error(`Program link failed [${vsPath} + ${fsPath}]: ${log}`);
  }
  const uniforms = {};
  for (const name of uniformNames) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

export class BloomPipelineFBO {
  constructor(gl, useHDR, extFloatLinear) {
    this.gl = gl;
    this.useHDR = useHDR;
    this.extFloatLinear = extFloatLinear;
    this.scene = null;
    this.bloom = [];
    this.width = 0;
    this.height = 0;
    this.ready = false;
  }

  _makeTarget(w, h, withDepth) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const internalFmt = this.useHDR ? gl.RGBA16F : gl.RGBA8;
    const type = this.useHDR ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, gl.RGBA, type, null);
    const filter = (this.useHDR && !this.extFloatLinear) ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    let depth = null;
    if (withDepth) {
      depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    }
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, depth, w, h, ok };
  }

  _dispose(rt) {
    if (!rt) return;
    const gl = this.gl;
    if (rt.fbo) gl.deleteFramebuffer(rt.fbo);
    if (rt.tex) gl.deleteTexture(rt.tex);
    if (rt.depth) gl.deleteRenderbuffer(rt.depth);
  }

  resize(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.floor(window.innerWidth * dpr));
    const h = Math.max(2, Math.floor(window.innerHeight * dpr));
    if (w === this.width && h === this.height) return;

    this.width = w;
    this.height = h;
    canvas.width = w;
    canvas.height = h;

    this._dispose(this.scene);
    for (const pair of this.bloom) {
      this._dispose(pair[0]);
      this._dispose(pair[1]);
    }
    this.bloom = [];

    this.scene = this._makeTarget(w, h, true);
    let ok = this.scene.ok;
    for (let i = 0; i < 3; i++) {
      const bw = Math.max(2, w >> (i + 1));
      const bh = Math.max(2, h >> (i + 1));
      const a = this._makeTarget(bw, bh, false);
      const b = this._makeTarget(bw, bh, false);
      ok = ok && a.ok && b.ok;
      this.bloom.push([a, b]);
    }
    this.ready = ok;
  }
}
