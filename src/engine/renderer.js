// 4-Pass Multi-Scale HDR WebGL 2 Renderer (Skybox -> Deep Universe -> Solar System -> Bloom + ACES)
import { Mat4 } from '../math/mat4.js';
import { loadProgram, BloomPipelineFBO } from './webgl.js';
import { createSphereMesh, createRingMesh, createFullscreenQuad } from './geometry.js';
import { buildCosmosAssets } from './proceduralCosmos.js';
import { updateCometTailBuffer } from './orbits.js';
import { SOLAR_BODIES, SOL_ORIGIN, GALAXY_CATALOG, ALL_DESTINATIONS } from '../catalog/index.js';

export class UniverseRenderer {
  constructor(gl, canvas, useHDR, extFloatLinear) {
    this.gl = gl;
    this.canvas = canvas;
    this.fbo = new BloomPipelineFBO(gl, useHDR, extFloatLinear);
    this.programs = {};
    this.meshes = {};
    this.cosmos = null;

    this.projDeep = Mat4.create();
    this.projSolar = Mat4.create();
    this.viewMat = Mat4.create();
    this.vpDeep = Mat4.create();
    this.vpSolar = Mat4.create();
    this.invVpSky = Mat4.create();
    this.modelMat = Mat4.create();
    this.normalMat3 = new Float32Array(9);
  }

  async init() {
    const gl = this.gl;
    const [
      sky, particle, asteroid, planet, atmo, ring, corona, blackhole, line, bright, blur, composite
    ] = await Promise.all([
      loadProgram(gl, 'skybox.vert.glsl', 'skybox.frag.glsl', ['uInvViewProj', 'uMilkyFade']),
      loadProgram(gl, 'particle.vert.glsl', 'particle.frag.glsl', ['uViewProj', 'uModel', 'uPixelRatio', 'uViewportH', 'uAlpha', 'uSizeScale', 'uMinPx', 'uMaxPx', 'uTime']),
      loadProgram(gl, 'asteroid.vert.glsl', 'asteroid.frag.glsl', ['uViewProj', 'uOriginRel', 'uSimTime', 'uViewportH', 'uPixelRatio', 'uAlpha']),
      loadProgram(gl, 'planet.vert.glsl', 'planet.frag.glsl', ['uViewProj', 'uModel', 'uNormalMat', 'uType', 'uSunDir', 'uTime', 'uRadius', 'uRingAxis', 'uRingBounds', 'uHasRings']),
      loadProgram(gl, 'atmosphere.vert.glsl', 'atmosphere.frag.glsl', ['uViewProj', 'uModel', 'uNormalMat', 'uSunDir', 'uColor', 'uIntensity']),
      loadProgram(gl, 'ring.vert.glsl', 'ring.frag.glsl', ['uViewProj', 'uModel', 'uPlanetRelPos', 'uPlanetRadius', 'uSunDir', 'uRingType']),
      loadProgram(gl, 'corona.vert.glsl', 'corona.frag.glsl', ['uViewProj', 'uCenterRel', 'uCamRight', 'uCamUp', 'uScale', 'uTime', 'uIntensity', 'uTint']),
      loadProgram(gl, 'blackhole.vert.glsl', 'blackhole.frag.glsl', ['uViewProj', 'uModel', 'uCamLocal', 'uTime', 'uFade']),
      loadProgram(gl, 'line.vert.glsl', 'line.frag.glsl', ['uViewProj', 'uOriginRel', 'uAlpha']),
      loadProgram(gl, 'post/quad.vert.glsl', 'post/bright.frag.glsl', ['uScene']),
      loadProgram(gl, 'post/quad.vert.glsl', 'post/blur.frag.glsl', ['uTex', 'uDir']),
      loadProgram(gl, 'post/quad.vert.glsl', 'post/composite.frag.glsl', ['uScene', 'uBloom1', 'uBloom2', 'uBloom3', 'uExposure'])
    ]);

    this.programs = { sky, particle, asteroid, planet, atmo, ring, corona, blackhole, line, bright, blur, composite };
    this.meshes = {
      quadVao: createFullscreenQuad(gl),
      sphereHi: createSphereMesh(gl, 64, 96),
      sphereMed: createSphereMesh(gl, 32, 48),
      saturnRing: createRingMesh(gl, 1.22, 2.52, 160),
      uranusRing: createRingMesh(gl, 1.32, 2.10, 128)
    };
    this.cosmos = buildCosmosAssets(gl);
    this.resize();
  }

  resize() {
    this.fbo.resize(this.canvas);
  }

  _drawParticles(vaoObj, vp, model, alpha, sizeScale, minPx, maxPx, dpr, realTime) {
    if (!vaoObj || alpha <= 0.002) return;
    const gl = this.gl;
    const { program, uniforms: u } = this.programs.particle;
    gl.useProgram(program);
    gl.uniformMatrix4fv(u.uViewProj, false, vp);
    gl.uniformMatrix4fv(u.uModel, false, model);
    gl.uniform1f(u.uPixelRatio, dpr);
    gl.uniform1f(u.uViewportH, this.fbo.height);
    gl.uniform1f(u.uAlpha, alpha);
    gl.uniform1f(u.uSizeScale, sizeScale);
    gl.uniform1f(u.uMinPx, minPx);
    gl.uniform1f(u.uMaxPx, maxPx);
    gl.uniform1f(u.uTime, realTime);
    gl.bindVertexArray(vaoObj.vao);
    gl.drawArrays(gl.POINTS, 0, vaoObj.count);
  }

  render(cam, bodyPositions, state) {
    const gl = this.gl;
    const fbW = this.fbo.width;
    const fbH = this.fbo.height;
    const aspect = fbW / fbH;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    Mat4.lookAtZero(this.viewMat, cam.forward, [0, 1, 0]);
    Mat4.perspective(this.projDeep, 0.88, aspect, 2.0, 160000.0);
    Mat4.multiply(this.vpDeep, this.projDeep, this.viewMat);
    Mat4.invert(this.invVpSky, this.vpDeep);

    const solarNear = Math.max(0.05, Math.min(2.0, cam.dist * 0.008));
    const solarFar = Math.max(1200.0, cam.dist * 35.0);
    Mat4.perspective(this.projSolar, 0.88, aspect, solarNear, solarFar);
    Mat4.multiply(this.vpSolar, this.projSolar, this.viewMat);

    const distToSol = Math.hypot(cam.eyePos[0] - SOL_ORIGIN[0], cam.eyePos[1] - SOL_ORIGIN[1], cam.eyePos[2] - SOL_ORIGIN[2]);
    const distToSgrA = Math.hypot(cam.eyePos[0], cam.eyePos[1], cam.eyePos[2]);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.ready ? this.fbo.scene.fbo : null);
    gl.viewport(0, 0, fbW, fbH);
    gl.clearColor(0.0015, 0.0025, 0.006, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // PASS 1: Procedural Deep-Space Skybox
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.programs.sky.program);
    gl.uniformMatrix4fv(this.programs.sky.uniforms.uInvViewProj, false, this.invVpSky);
    const skyMilkyFade = Math.max(0.0, Math.min(1.0, 1.0 - (distToSol - 320.0) / 1400.0));
    gl.uniform1f(this.programs.sky.uniforms.uMilkyFade, skyMilkyFade);
    gl.bindVertexArray(this.meshes.quadVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // PASS 2: Deep Universe (Cosmic Web, Deep Field, 3D Galaxies, Nebulae, Sagittarius A*)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    const webAlpha = Math.max(0.0, Math.min(1.0, (cam.dist - 4800.0) / 9500.0));
    if (webAlpha > 0.01) {
      const { program, uniforms: u } = this.programs.line;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uViewProj, false, this.vpDeep);
      gl.uniform3f(u.uOriginRel, -cam.eyePos[0], -cam.eyePos[1], -cam.eyePos[2]);
      gl.uniform1f(u.uAlpha, webAlpha * 0.52);
      gl.bindVertexArray(this.cosmos.cosmicWeb.lines.vao);
      gl.drawArrays(gl.LINES, 0, this.cosmos.cosmicWeb.lines.count);

      Mat4.fromTRS(this.modelMat, -cam.eyePos[0], -cam.eyePos[1], -cam.eyePos[2], 0, 0, 0, 1, 1, 1);
      this._drawParticles(this.cosmos.cosmicWeb.clouds, this.vpDeep, this.modelMat, webAlpha * 0.65, 1.0, 8, 220, dpr, state.realTime);
    }

    Mat4.fromTRS(this.modelMat, -cam.eyePos[0], -cam.eyePos[1], -cam.eyePos[2], 0, 0, 0, 1, 1, 1);
    const deepFieldAlpha = 0.08 + 0.92 * Math.max(0.0, Math.min(1.0, (cam.dist - 900.0) / 7500.0));
    this._drawParticles(this.cosmos.deepField, this.vpDeep, this.modelMat, deepFieldAlpha, 0.72, 1.5, 24, dpr, state.realTime);

    // Back-to-front sorted 3D galaxies
    const sortedGalaxies = GALAXY_CATALOG.filter(g => g.galaxyStyle).map(g => {
      const dx = g.pos[0] - cam.eyePos[0], dy = g.pos[1] - cam.eyePos[1], dz = g.pos[2] - cam.eyePos[2];
      return { g, d2: dx*dx + dy*dy + dz*dz, dx, dy, dz };
    }).sort((a, b) => b.d2 - a.d2);

    for (const { g, dx, dy, dz } of sortedGalaxies) {
      const meshes = this.cosmos.galaxies.get(g.id);
      if (!meshes) continue;
      let gAlpha = 1.0, maxStarPx = 18.0, maxCloudPx = 88.0;
      if (g.id === 'milky-way') {
        const solFade = 0.22 + 0.78 * Math.max(0.0, Math.min(1.0, (distToSol - 200.0) / 900.0));
        const bhCalm = distToSgrA < 320.0 ? (0.20 + 0.80 * Math.max(0.0, (distToSgrA - 65.0) / 255.0)) : 1.0;
        gAlpha = solFade * bhCalm;
        if (distToSgrA < 260.0) { maxStarPx = 6.0; maxCloudPx = 28.0; }
      }
      const spin = state.simTime * (g.spinRate || 0.002);
      Mat4.fromTRS(this.modelMat, dx, dy, dz, g.tiltX || 0, g.tiltZ || 0, spin, 1, 1, 1);
      if (meshes.dustOnTop) {
        this._drawParticles(meshes.clouds, this.vpDeep, this.modelMat, gAlpha, 1.12, 2.0, maxCloudPx, dpr, state.realTime);
        this._drawParticles(meshes.stars, this.vpDeep, this.modelMat, gAlpha, 1.05, 1.1, maxStarPx, dpr, state.realTime);
        if (meshes.dust) this._drawParticles(meshes.dust, this.vpDeep, this.modelMat, gAlpha * 0.95, 1.0, 2.5, 52, dpr, state.realTime);
      } else {
        this._drawParticles(meshes.clouds, this.vpDeep, this.modelMat, gAlpha, 1.15, 2.0, maxCloudPx, dpr, state.realTime);
        if (meshes.dust) this._drawParticles(meshes.dust, this.vpDeep, this.modelMat, gAlpha * 0.85, 1.0, 2.5, 58, dpr, state.realTime);
        this._drawParticles(meshes.stars, this.vpDeep, this.modelMat, gAlpha, 1.05, 1.1, maxStarPx, dpr, state.realTime);
      }
    }

    // Local Orion Spur stars & volumetric nebulae
    const localAlpha = Math.max(0.0, Math.min(1.0, 1.0 - (cam.dist - 2200.0) / 3600.0));
    if (localAlpha > 0.01) {
      Mat4.fromTRS(this.modelMat, -cam.eyePos[0], -cam.eyePos[1], -cam.eyePos[2], 0, 0, 0, 1, 1, 1);
      const bhStarCalm = distToSgrA < 260.0 ? 0.35 : 1.0;
      this._drawParticles(this.cosmos.localStars, this.vpDeep, this.modelMat, localAlpha * 0.92 * bhStarCalm, 0.72, 1.1, 14, dpr, state.realTime);
      const focusedNeb = ALL_DESTINATIONS.get(cam.targetId)?.category === 'nebulae';
      const nebIn = Math.max(0.14, Math.min(1.0, (distToSol - 180.0) / 280.0));
      const nebOut = Math.max(0.16, Math.min(1.0, 1.0 - (cam.dist - 1200.0) / 2400.0));
      const nebAlpha = focusedNeb ? 1.0 : (localAlpha * nebIn * nebOut);
      if (nebAlpha > 0.02) {
        this._drawParticles(this.cosmos.nebulae.light, this.vpDeep, this.modelMat, nebAlpha * 0.92, 1.18, 3.0, 140, dpr, state.realTime);
        this._drawParticles(this.cosmos.nebulae.dust, this.vpDeep, this.modelMat, nebAlpha * 0.78, 1.12, 4.0, 95, dpr, state.realTime);
      }
    }

    // Relativistic Raymarched Black Hole (Sagittarius A*)
    if (distToSgrA < 620.0) {
      const bhFade = Math.max(0.0, Math.min(1.0, 1.0 - (distToSgrA - 280.0) / 340.0));
      const bhRadius = 38.0, tiltX = 0.28, tiltZ = -0.18;
      Mat4.fromTRS(this.modelMat, -cam.eyePos[0], -cam.eyePos[1], -cam.eyePos[2], tiltX, tiltZ, 0, bhRadius, bhRadius, bhRadius);
      const cx = cam.eyePos[0] / bhRadius, cy = cam.eyePos[1] / bhRadius, cz = cam.eyePos[2] / bhRadius;
      const cz0 = Math.cos(-tiltZ), sz0 = Math.sin(-tiltZ);
      const x1 = cx * cz0 - cy * sz0, y1 = cx * sz0 + cy * cz0;
      const cx0 = Math.cos(-tiltX), sx0 = Math.sin(-tiltX);
      const { program, uniforms: u } = this.programs.blackhole;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uViewProj, false, this.vpDeep);
      gl.uniformMatrix4fv(u.uModel, false, this.modelMat);
      gl.uniform3f(u.uCamLocal, x1, y1 * cx0 - cz * sx0, y1 * sx0 + cz * cx0);
      gl.uniform1f(u.uTime, state.realTime);
      gl.uniform1f(u.uFade, bhFade);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.bindVertexArray(this.meshes.sphereMed.vao);
      gl.drawElements(gl.TRIANGLES, this.meshes.sphereMed.count, gl.UNSIGNED_SHORT, 0);
      gl.cullFace(gl.BACK);
      gl.disable(gl.CULL_FACE);
    }

    // PASS 3: Solar System Realm (Dedicated 24-bit Depth Precision)
    const solarAlpha = Math.max(0.0, Math.min(1.0, 1.0 - (distToSol - 480.0) / 680.0));
    if (solarAlpha > 0.01) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const solRel = [SOL_ORIGIN[0] - cam.eyePos[0], SOL_ORIGIN[1] - cam.eyePos[1], SOL_ORIGIN[2] - cam.eyePos[2]];

      if (state.showOrbits) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const { program, uniforms: u } = this.programs.line;
        gl.useProgram(program);
        gl.uniformMatrix4fv(u.uViewProj, false, this.vpSolar);
        gl.uniform3f(u.uOriginRel, solRel[0], solRel[1], solRel[2]);
        gl.uniform1f(u.uAlpha, solarAlpha * 0.92);
        gl.bindVertexArray(this.cosmos.orbitLines.vao);
        gl.drawArrays(gl.LINES, 0, this.cosmos.orbitLines.count);
      }

      // GPU-animated Asteroid Belt
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      {
        const { program, uniforms: u } = this.programs.asteroid;
        gl.useProgram(program);
        gl.uniformMatrix4fv(u.uViewProj, false, this.vpSolar);
        gl.uniform3f(u.uOriginRel, solRel[0], solRel[1], solRel[2]);
        gl.uniform1f(u.uSimTime, state.simTime);
        gl.uniform1f(u.uViewportH, fbH);
        gl.uniform1f(u.uPixelRatio, dpr);
        gl.uniform1f(u.uAlpha, solarAlpha * 0.88);
        gl.bindVertexArray(this.cosmos.asteroidBelt.vao);
        gl.drawArrays(gl.POINTS, 0, this.cosmos.asteroidBelt.count);
      }

      // Opaque procedural Planets, Sun & Moons
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      {
        const { program, uniforms: u } = this.programs.planet;
        gl.useProgram(program);
        gl.uniformMatrix4fv(u.uViewProj, false, this.vpSolar);
        gl.uniform1f(u.uTime, state.realTime);
        for (const b of SOLAR_BODIES) {
          const p = bodyPositions.get(b.id);
          const rx = p[0] - cam.eyePos[0], ry = p[1] - cam.eyePos[1], rz = p[2] - cam.eyePos[2];
          let sx = SOL_ORIGIN[0] - p[0], sy = SOL_ORIGIN[1] - p[1], sz = SOL_ORIGIN[2] - p[2];
          const sLen = Math.hypot(sx, sy, sz) || 1;
          sx /= sLen; sy /= sLen; sz /= sLen;

          const spinAngle = state.simTime * (b.spin || 0.1) * 4.0 + state.realTime * (b.spin || 0.1) * 0.35;
          Mat4.fromTRS(this.modelMat, rx, ry, rz, 0, b.tilt || 0, spinAngle, b.radius, b.radius, b.radius);
          Mat4.extractNormalMat3(this.normalMat3, this.modelMat);

          gl.uniformMatrix4fv(u.uModel, false, this.modelMat);
          gl.uniformMatrix3fv(u.uNormalMat, false, this.normalMat3);
          gl.uniform1i(u.uType, b.shaderType);
          gl.uniform3f(u.uSunDir, sx, sy, sz);
          gl.uniform1f(u.uRadius, b.radius);
          if (b.hasRings && b.ringType === 0) {
            gl.uniform3f(u.uRingAxis, -Math.sin(b.tilt), Math.cos(b.tilt), 0);
            gl.uniform2f(u.uRingBounds, 1.24, 2.48);
            gl.uniform1f(u.uHasRings, 1.0);
          } else {
            gl.uniform3f(u.uRingAxis, 0, 1, 0);
            gl.uniform2f(u.uRingBounds, 0, 0);
            gl.uniform1f(u.uHasRings, 0.0);
          }
          const mesh = b.parent ? this.meshes.sphereMed : this.meshes.sphereHi;
          gl.bindVertexArray(mesh.vao);
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
        }
      }

      // Outer Atmospheric Scattering Shells
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.cullFace(gl.FRONT);
      {
        const { program, uniforms: u } = this.programs.atmo;
        gl.useProgram(program);
        gl.uniformMatrix4fv(u.uViewProj, false, this.vpSolar);
        for (const b of SOLAR_BODIES) {
          if (!b.atmo) continue;
          const p = bodyPositions.get(b.id);
          const rx = p[0] - cam.eyePos[0], ry = p[1] - cam.eyePos[1], rz = p[2] - cam.eyePos[2];
          let sx = SOL_ORIGIN[0] - p[0], sy = SOL_ORIGIN[1] - p[1], sz = SOL_ORIGIN[2] - p[2];
          const sLen = Math.hypot(sx, sy, sz) || 1;
          const atmoR = b.radius * 1.11;
          Mat4.fromTRS(this.modelMat, rx, ry, rz, 0, 0, 0, atmoR, atmoR, atmoR);
          Mat4.extractNormalMat3(this.normalMat3, this.modelMat);
          gl.uniformMatrix4fv(u.uModel, false, this.modelMat);
          gl.uniformMatrix3fv(u.uNormalMat, false, this.normalMat3);
          gl.uniform3f(u.uSunDir, sx / sLen, sy / sLen, sz / sLen);
          gl.uniform3f(u.uColor, b.atmo[0], b.atmo[1], b.atmo[2]);
          gl.uniform1f(u.uIntensity, b.atmo[3] * solarAlpha);
          gl.bindVertexArray(this.meshes.sphereMed.vao);
          gl.drawElements(gl.TRIANGLES, this.meshes.sphereMed.count, gl.UNSIGNED_SHORT, 0);
        }
      }
      gl.disable(gl.CULL_FACE);

      // Planetary Rings (Saturn & Uranus)
      {
        const { program, uniforms: u } = this.programs.ring;
        gl.useProgram(program);
        gl.uniformMatrix4fv(u.uViewProj, false, this.vpSolar);
        for (const b of SOLAR_BODIES) {
          if (!b.hasRings) continue;
          const p = bodyPositions.get(b.id);
          const rx = p[0] - cam.eyePos[0], ry = p[1] - cam.eyePos[1], rz = p[2] - cam.eyePos[2];
          let sx = SOL_ORIGIN[0] - p[0], sy = SOL_ORIGIN[1] - p[1], sz = SOL_ORIGIN[2] - p[2];
          const sLen = Math.hypot(sx, sy, sz) || 1;
          Mat4.fromTRS(this.modelMat, rx, ry, rz, 0, b.tilt || 0, 0, b.radius, b.radius, b.radius);
          gl.uniformMatrix4fv(u.uModel, false, this.modelMat);
          gl.uniform3f(u.uPlanetRelPos, rx, ry, rz);
          gl.uniform1f(u.uPlanetRadius, b.radius);
          gl.uniform3f(u.uSunDir, sx / sLen, sy / sLen, sz / sLen);
          gl.uniform1i(u.uRingType, b.ringType);
          const rm = b.ringType === 0 ? this.meshes.saturnRing : this.meshes.uranusRing;
          gl.bindVertexArray(rm.vao);
          gl.drawElements(gl.TRIANGLES, rm.count, gl.UNSIGNED_SHORT, 0);
        }
      }

      // Comet Halley Dynamic Twin Tails
      const cometPos = bodyPositions.get('comet');
      if (cometPos) {
        updateCometTailBuffer(gl, this.cosmos.cometTail, cometPos, cam.eyePos);
        Mat4.fromTRS(this.modelMat, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        this._drawParticles(this.cosmos.cometTail, this.vpSolar, this.modelMat, solarAlpha, 1.2, 2.0, 75, dpr, state.realTime);
      }

      // Volumetric Solar Corona Billboard
      {
        const { program, uniforms: u } = this.programs.corona;
        gl.useProgram(program);
        gl.uniformMatrix4fv(u.uViewProj, false, this.vpSolar);
        gl.uniform3f(u.uCenterRel, solRel[0], solRel[1], solRel[2]);
        gl.uniform3f(u.uCamRight, cam.right[0], cam.right[1], cam.right[2]);
        gl.uniform3f(u.uCamUp, cam.up[0], cam.up[1], cam.up[2]);
        gl.uniform1f(u.uScale, 25.0);
        gl.uniform1f(u.uTime, state.realTime);
        gl.uniform1f(u.uIntensity, solarAlpha * 1.18);
        gl.uniform3f(u.uTint, 1.35, 0.78, 0.34);
        gl.bindVertexArray(this.meshes.quadVao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    } else {
      // Golden beacon locating our Solar System inside the Milky Way Orion Spur
      const beaconAlpha = Math.max(0.0, Math.min(1.0, 1.0 - (distToSol - 6500.0) / 5000.0));
      if (beaconAlpha > 0.01) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const { program, uniforms: u } = this.programs.corona;
        gl.useProgram(program);
        gl.uniformMatrix4fv(u.uViewProj, false, this.vpDeep);
        gl.uniform3f(u.uCenterRel, SOL_ORIGIN[0] - cam.eyePos[0], SOL_ORIGIN[1] - cam.eyePos[1], SOL_ORIGIN[2] - cam.eyePos[2]);
        gl.uniform3f(u.uCamRight, cam.right[0], cam.right[1], cam.right[2]);
        gl.uniform3f(u.uCamUp, cam.up[0], cam.up[1], cam.up[2]);
        gl.uniform1f(u.uScale, Math.max(40.0, distToSol * 0.025));
        gl.uniform1f(u.uTime, state.realTime);
        gl.uniform1f(u.uIntensity, beaconAlpha * 0.72);
        gl.uniform3f(u.uTint, 1.2, 0.85, 0.45);
        gl.bindVertexArray(this.meshes.quadVao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    gl.depthMask(true);

    // PASS 4: Multi-Tier Separable Gaussian Bloom + ACES Filmic Tone Mapping
    if (this.fbo.ready) {
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.meshes.quadVao);

      const b0 = this.fbo.bloom[0];
      gl.bindFramebuffer(gl.FRAMEBUFFER, b0[0].fbo);
      gl.viewport(0, 0, b0[0].w, b0[0].h);
      gl.useProgram(this.programs.bright.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fbo.scene.tex);
      gl.uniform1i(this.programs.bright.uniforms.uScene, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(this.programs.blur.program);
      gl.uniform1i(this.programs.blur.uniforms.uTex, 0);
      let srcTex = b0[0].tex;
      for (let i = 0; i < 3; i++) {
        const [rtA, rtB] = this.fbo.bloom[i];
        gl.bindFramebuffer(gl.FRAMEBUFFER, rtB.fbo);
        gl.viewport(0, 0, rtB.w, rtB.h);
        gl.bindTexture(gl.TEXTURE_2D, i === 0 ? srcTex : this.fbo.bloom[i - 1][0].tex);
        gl.uniform2f(this.programs.blur.uniforms.uDir, 1.4 / rtB.w, 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.bindFramebuffer(gl.FRAMEBUFFER, rtA.fbo);
        gl.viewport(0, 0, rtA.w, rtA.h);
        gl.bindTexture(gl.TEXTURE_2D, rtB.tex);
        gl.uniform2f(this.programs.blur.uniforms.uDir, 0.0, 1.4 / rtA.h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        srcTex = rtA.tex;
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, fbW, fbH);
      const { program, uniforms: u } = this.programs.composite;
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fbo.scene.tex); gl.uniform1i(u.uScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fbo.bloom[0][0].tex); gl.uniform1i(u.uBloom1, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.fbo.bloom[1][0].tex); gl.uniform1i(u.uBloom2, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.fbo.bloom[2][0].tex); gl.uniform1i(u.uBloom3, 3);
      const exposure = cam.dist > 5000 ? 1.24 : (cam.dist > 500 ? 1.14 : 1.05);
      gl.uniform1f(u.uExposure, exposure);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
}
