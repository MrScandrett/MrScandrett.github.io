/* Stage Mapper renderer (WebGL 1).
 * Pass 1 draws every surface into an off-screen frame the size of the projector
 * output. Pass 2 shows that frame: straight (what the projector gets), or, in the
 * preview, as light falling on a photo of the set (backdrop × (house light + projection)).
 * One renderer per canvas, so the projector window has its own GL context. */

const VS_SURF = `
attribute vec2 aPos; attribute vec2 aUv; attribute vec2 aLoc;
uniform vec2 uRes;
varying vec2 vUv; varying vec2 vLoc;
void main() {
  vUv = aUv; vLoc = aLoc;
  gl_Position = vec4(aPos.x / uRes.x * 2.0 - 1.0, 1.0 - aPos.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const FS_SURF = `
precision mediump float;
varying vec2 vUv; varying vec2 vLoc;
uniform sampler2D uTex; uniform float uOpacity; uniform vec3 uRGB; uniform vec4 uSoft;
uniform float uEllipse; uniform float uMask;
void main() {
  if (uMask > 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, uOpacity * smoothstep(0.0, 1.0, vLoc.x)); return; }
  float a = uOpacity;
  if (uEllipse > 0.5) {
    vec2 d = vLoc - 0.5;
    a *= 1.0 - smoothstep(0.243, 0.25, dot(d, d));
  }
  if (uSoft.x > 0.0) a *= smoothstep(0.0, uSoft.x, vLoc.x);
  if (uSoft.y > 0.0) a *= smoothstep(0.0, uSoft.y, 1.0 - vLoc.x);
  if (uSoft.z > 0.0) a *= smoothstep(0.0, uSoft.z, vLoc.y);
  if (uSoft.w > 0.0) a *= smoothstep(0.0, uSoft.w, 1.0 - vLoc.y);
  vec4 c = texture2D(uTex, vUv);
  a *= c.a;
  gl_FragColor = vec4(clamp(c.rgb * uRGB, 0.0, 1.0) * a, a);
}`;

const VS_FULL = `
attribute vec2 aPos; varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FS_PRESENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform vec4 uSlice, uRig;
uniform vec2 uSize;
uniform sampler2D uProj; uniform sampler2D uBack; uniform float uHasBack; uniform float uAmbient;
void main() {
  vec2 uv = vec2(uSlice.x + vUv.x * uSlice.y, vUv.y + uSlice.z);
  vec3 p = texture2D(uProj, uv).rgb;
  if (uRig.z > 0.5) {
    vec2 pixel = uv * uSize;
    vec2 line = abs(fract(pixel / 80.0 + 0.5) - 0.5) * 80.0;
    p = mix(vec3(0.32), vec3(0.95), 1.0-step(1.2,min(line.x,line.y)));
    if (abs(pixel.x - uSize.x * 0.5) < 2.0) p = vec3(0.1,0.9,1.0);
  }
  if (uSlice.w > 0.0) {
    float x = (uv.x - uSlice.x + uRig.w) / uSlice.y;
    float edge = uRig.x > 0.5 ? x : 1.0 - x;
    p *= pow(smoothstep(0.0, uSlice.w, edge), 1.0 / uRig.y);
  }
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) p = vec3(0.0);
  if (uHasBack > 0.5) {
    vec3 b = texture2D(uBack, vec2(vUv.x, 1.0 - vUv.y)).rgb;
    gl_FragColor = vec4(b * (uAmbient + p * 1.15) + p * 0.05, 1.0);
  } else {
    gl_FragColor = vec4(p, 1.0);
  }
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const loc = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); loc[u.name] = gl.getUniformLocation(p, u.name); }
  const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
  for (let i = 0; i < na; i++) { const a = gl.getActiveAttrib(p, i); loc[a.name] = gl.getAttribLocation(p, a.name); }
  return { p, loc };
}

export class MapRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL is not available in this browser.');
    this.gl = gl;
    this.uploadedVideos = new Set();
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.init(); this.lost = false; });
    this.init();
  }

  init() {
    const gl = this.gl;
    this.surf = program(gl, VS_SURF, FS_SURF);
    this.present = program(gl, VS_FULL, FS_PRESENT);
    this.fullBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fullBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.textures = new Map();
    this.geoms = new Map();
    this.fbo = null; this.fboW = 0; this.fboH = 0;
    this.blank = this.makeTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  }

  makeTexture() {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /* Upload an element's pixels when they changed (rev), or every frame for video. */
  texture(el, rev, live) {
    if (!el) return this.blank;
    const gl = this.gl;
    let e = this.textures.get(el);
    if (!e) { e = { tex: this.makeTexture(), rev: -1 }; this.textures.set(el, e); }
    if ((live && !this.uploadedVideos.has(el)) || e.rev !== rev) {
      gl.bindTexture(gl.TEXTURE_2D, e.tex);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
        e.rev = rev;
        if (live) this.uploadedVideos.add(el);
      } catch { return this.blank; }
    }
    return e.tex;
  }

  forget(el) {
    const e = this.textures.get(el);
    if (e) { this.gl.deleteTexture(e.tex); this.textures.delete(el); }
  }

  geometry(key, rev, build) {
    const gl = this.gl;
    let g = this.geoms.get(key);
    if (g && g.rev === rev) return g;
    if (!g) g = { pos: gl.createBuffer(), uv: gl.createBuffer(), loc: gl.createBuffer(), idx: gl.createBuffer() };
    const t = build();
    gl.bindBuffer(gl.ARRAY_BUFFER, g.pos); gl.bufferData(gl.ARRAY_BUFFER, t.pos, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, g.uv); gl.bufferData(gl.ARRAY_BUFFER, t.uv, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, g.loc); gl.bufferData(gl.ARRAY_BUFFER, t.loc, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, t.idx, gl.DYNAMIC_DRAW);
    g.count = t.idx.length; g.rev = rev;
    this.geoms.set(key, g);
    return g;
  }

  /* Drop geometry for surfaces that no longer exist. */
  prune(keys) {
    for (const [k, g] of this.geoms) {
      if (keys.has(k)) continue;
      const gl = this.gl;
      gl.deleteBuffer(g.pos); gl.deleteBuffer(g.uv); gl.deleteBuffer(g.loc); gl.deleteBuffer(g.idx);
      this.geoms.delete(k);
    }
  }

  ensureFbo(w, h) {
    const gl = this.gl;
    if (this.fbo && this.fboW === w && this.fboH === h) return;
    if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteTexture(this.fboTex); }
    this.fboTex = this.makeTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.fboW = w; this.fboH = h;
  }

  blend(mode) {
    const gl = this.gl;
    switch (mode) {
      case 'add': gl.blendFunc(gl.ONE, gl.ONE); break;
      case 'screen': gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); break;
      case 'multiply': gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA); break;
      default: gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  attr(loc, buf, size) {
    const gl = this.gl;
    if (loc < 0 || loc === undefined) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  /* scene: { outW, outH, blackout, items: [{ key, rev, build, el, srcRev, live, opacity, rgb, soft, ellipse, mask, blend }],
   *          back: { el, rev } | null, ambient } */
  render(scene) {
    if (this.lost) return;
    const gl = this.gl, { outW, outH } = scene;
    if (scene.blackout && !scene.back) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    this.uploadedVideos.clear();
    this.ensureFbo(outW, outH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, outW, outH);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!scene.blackout) {
      const { p, loc } = this.surf;
      gl.useProgram(p);
      gl.enable(gl.BLEND);
      gl.uniform2f(loc.uRes, outW, outH);
      gl.uniform1i(loc.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);
      for (const it of scene.items) {
        if (!(it.opacity > 0)) continue;
        const g = this.geometry(it.key, it.rev, it.build);
        this.attr(loc.aPos, g.pos, 2); this.attr(loc.aUv, g.uv, 2); this.attr(loc.aLoc, g.loc, 2);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx);
        gl.bindTexture(gl.TEXTURE_2D, it.mask ? this.blank : this.texture(it.el, it.srcRev, it.live));
        gl.uniform1f(loc.uOpacity, it.opacity);
        gl.uniform3f(loc.uRGB, it.rgb[0], it.rgb[1], it.rgb[2]);
        const s = it.soft || {};
        gl.uniform4f(loc.uSoft, s.l || 0, s.r || 0, s.t || 0, s.b || 0);
        gl.uniform1f(loc.uEllipse, it.ellipse ? 1 : 0);
        gl.uniform1f(loc.uMask, it.mask ? 1 : 0);
        this.blend(it.mask ? 'over' : it.blend);
        gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const { p, loc } = this.present;
    gl.useProgram(p);
    this.attr(loc.aPos, this.fullBuf, 2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fboTex); gl.uniform1i(loc.uProj, 0);
    gl.activeTexture(gl.TEXTURE1);
    const back = scene.back?.el ? this.texture(scene.back.el, scene.back.rev, false) : null;
    gl.bindTexture(gl.TEXTURE_2D, back || this.blank); gl.uniform1i(loc.uBack, 1);
    gl.uniform1f(loc.uHasBack, back ? 1 : 0);
    const slice = scene.slice;
    gl.uniform4f(loc.uSlice, slice?.origin ?? 0, slice?.scale ?? 1, slice?.y ?? 0, slice?.seam ?? 0);
    gl.uniform4f(loc.uRig, slice?.side ?? 0, slice?.gamma ?? 1, scene.align ? 1 : 0,
      slice?.side ? slice.origin - (1 - slice.scale) : 0);
    gl.uniform2f(loc.uSize, outW, outH);
    gl.uniform1f(loc.uAmbient, scene.ambient ?? 0.3);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }
}
