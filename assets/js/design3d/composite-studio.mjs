// GPU-accelerated Blender-style Compositor & Look-Dev Finishing Studio.
// Owns the multi-pass WebGL post-processing pipeline, interactive node graph,
// Lift/Gamma/Gain color wheels, live RGB/Luma histogram scope, and A/B split wipe.
import { COMPOSITE_DEFAULTS, validateComposite } from './workshops.mjs';

const LOOK_PRESETS = {
  neutral: {
    label: 'Neutral',
    params: { exposure: 1.0, contrast: 1.06, saturation: 1.05, warmth: 0.0, vignette: 0.25, bloom: 0.28 },
    color: '#c89b6e', secondary: '#3b556b', background: '#1f2936',
    comp: {
      backdrop: 'cyclorama', bgSecondary: '#121821', viewTransform: 'agx',
      glareType: 'dual', glareThreshold: 0.82, glareSize: 0.55, glareTint: '#ffd9a8',
      lift: [0, 0, 0], gamma: [0, 0, 0], gain: [0, 0, 0],
      dofAmount: 0, ca: 0.08, grain: 0.06, vignetteFeather: 0.58
    }
  },
  tealOrange: {
    label: 'Teal & Orange',
    params: { exposure: 1.08, contrast: 1.24, saturation: 1.18, warmth: 0.14, vignette: 0.42, bloom: 0.46 },
    color: '#d98c54', secondary: '#26697d', background: '#112530',
    comp: {
      backdrop: 'cyclorama', bgSecondary: '#081218', viewTransform: 'agx',
      glareType: 'dual', glareThreshold: 0.68, glareSize: 0.65, glareTint: '#ffb978',
      lift: [-0.045, 0.008, 0.055], gamma: [-0.015, 0.0, 0.015], gain: [0.09, 0.03, -0.06],
      dofAmount: 0.0, ca: 0.14, grain: 0.08, vignetteFeather: 0.52
    }
  },
  golden: {
    label: 'Golden Hour',
    params: { exposure: 1.12, contrast: 1.12, saturation: 1.14, warmth: 0.36, vignette: 0.32, bloom: 0.58 },
    color: '#e0a96f', secondary: '#5e4c42', background: '#2e221a',
    comp: {
      backdrop: 'gradient', bgSecondary: '#120e12', viewTransform: 'aces',
      glareType: 'fog', glareThreshold: 0.62, glareSize: 0.82, glareTint: '#ffcf87',
      lift: [0.025, 0.008, -0.025], gamma: [0.045, 0.018, -0.03], gain: [0.1, 0.04, -0.05],
      dofAmount: 0.0, ca: 0.06, grain: 0.08, vignetteFeather: 0.64
    }
  },
  noir: {
    label: 'Noir B&W',
    params: { exposure: 1.05, contrast: 1.42, saturation: 0.0, warmth: 0.0, vignette: 0.56, bloom: 0.34 },
    color: '#d2d4d8', secondary: '#454a52', background: '#17191e',
    comp: {
      backdrop: 'cyclorama', bgSecondary: '#07080a', viewTransform: 'agx',
      glareType: 'fog', glareThreshold: 0.72, glareSize: 0.52, glareTint: '#ffffff',
      lift: [-0.04, -0.04, -0.04], gamma: [0.0, 0.0, 0.0], gain: [0.08, 0.08, 0.08],
      dofAmount: 0.12, ca: 0.0, grain: 0.18, vignetteFeather: 0.45
    }
  },
  cyber: {
    label: 'Anamorphic',
    params: { exposure: 1.02, contrast: 1.28, saturation: 1.32, warmth: -0.24, vignette: 0.48, bloom: 0.72 },
    color: '#a8b7c9', secondary: '#24769c', background: '#121329',
    comp: {
      backdrop: 'gradient', bgSecondary: '#080712', viewTransform: 'aces',
      glareType: 'streaks', glareThreshold: 0.58, glareSize: 0.9, glareTint: '#8cd8ff',
      lift: [-0.02, -0.03, 0.065], gamma: [0.025, -0.015, 0.04], gain: [-0.03, 0.05, 0.12],
      dofAmount: 0.0, ca: 0.28, grain: 0.08, vignetteFeather: 0.48
    }
  },
  editorial: {
    label: 'Editorial',
    params: { exposure: 1.18, contrast: 0.96, saturation: 0.9, warmth: 0.08, vignette: 0.14, bloom: 0.2 },
    color: '#d9c5b2', secondary: '#6b7e8c', background: '#8f98a1',
    comp: {
      backdrop: 'gradient', bgSecondary: '#4d5762', viewTransform: 'agx',
      glareType: 'fog', glareThreshold: 0.92, glareSize: 0.65, glareTint: '#fff2e0',
      lift: [0.03, 0.025, 0.02], gamma: [0.02, 0.015, 0.01], gain: [0.01, 0.01, 0.0],
      dofAmount: 0.08, ca: 0.0, grain: 0.04, vignetteFeather: 0.72
    }
  }
};

const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const BRIGHT_PASS_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec4 tex = texture2D(tDiffuse, vUv);
  vec3 col = tex.rgb * tex.a;
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float soft = luma - uThreshold + uKnee;
  soft = clamp(soft, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 0.0001);
  float contrib = max(soft, luma - uThreshold) / max(luma, 0.0001);
  vec3 bright = col * clamp(contrib, 0.0, 4.0);
  // Soft cap to prevent fireflies on software WebGL
  bright = min(bright, vec3(6.0));
  gl_FragColor = vec4(bright, 1.0);
}
`;

const BLUR_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec2 uDirection;
uniform vec2 uTexelSize;
varying vec2 vUv;
void main() {
  // 9-tap Gaussian kernel (normalized)
  vec2 stepUv = uDirection * uTexelSize;
  vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
  sum += texture2D(tDiffuse, vUv + stepUv * 1.384615).rgb * 0.316216;
  sum += texture2D(tDiffuse, vUv - stepUv * 1.384615).rgb * 0.316216;
  sum += texture2D(tDiffuse, vUv + stepUv * 3.230769).rgb * 0.070270;
  sum += texture2D(tDiffuse, vUv - stepUv * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}
`;

const COMPOSITE_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tDepth;
uniform sampler2D tBloom;
uniform sampler2D tStreak;
uniform vec2 uResolution;
uniform vec2 uTexelSize;
uniform float uNear;
uniform float uFar;

uniform vec3 uBgTop;
uniform vec3 uBgBottom;
uniform int uBackdropMode; // 0=cyclorama, 1=gradient, 2=solid, 3=alpha
uniform int uPassMode;     // 0=combined, 1=depth, 2=alpha, 3=normal, 4=clay
uniform int uStageMode;    // 0=render, 1=glare, 2=grade, 3=lens, 4=composite
uniform int uViewTransform;// 0=agx, 1=aces, 2=standard

uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform float uWarmth;
uniform vec3 uLift;
uniform vec3 uGamma;
uniform vec3 uGain;

uniform float uBloomAmount;
uniform int uGlareType;    // 0=fog, 1=streaks, 2=dual
uniform vec3 uGlareTint;

uniform float uDofAmount;
uniform float uDofFocus;
uniform float uCa;
uniform float uGrain;
uniform float uVignette;
uniform float uVignetteFeather;
uniform float uTime;

uniform int uCompareMode;  // 0=off, 1=wipe, 2=raw
uniform float uWipe;
uniform float uSuppressWipe;

varying vec2 vUv;

float linearizeDepth(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / max(uFar + uNear - z * (uFar - uNear), 0.0001);
}

vec3 computeBackdrop(vec2 uv) {
  if (uBackdropMode == 2) {
    return uBgTop;
  }
  if (uBackdropMode == 3) {
    // Classic compositor alpha transparency checker
    vec2 cell = floor(uv * uResolution / 14.0);
    float chk = mod(cell.x + cell.y, 2.0);
    return mix(vec3(0.095), vec3(0.165), chk);
  }
  if (uBackdropMode == 1) {
    return mix(uBgBottom, uBgTop, smoothstep(0.0, 1.0, uv.y));
  }
  // Studio cyclorama: radial soft key hotspot behind the hero
  vec2 p = uv - vec2(0.5, 0.54);
  p.x *= (uResolution.x / max(uResolution.y, 1.0)) * 0.62;
  float r = length(p);
  float glow = exp(-r * r * 3.1);
  vec3 base = mix(uBgBottom, uBgTop, smoothstep(0.0, 1.0, 1.0 - r * 0.85));
  return base + uBgTop * glow * 0.32;
}

vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }

// AgX approximation (Troy Sobotka's AgX look with gentle punch)
vec3 agxDefaultContrastApprox(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return + 15.5 * x4 * x2
         - 40.14 * x4 * x
         + 31.96 * x4
         - 6.868 * x2 * x
         + 0.4298 * x2
         + 0.1191 * x
         - 0.00232;
}
vec3 applyAgX(vec3 color) {
  const mat3 agxInset = mat3(
    0.84247906, 0.04232824, 0.04237565,
    0.07843360, 0.87846864, 0.07843360,
    0.07922375, 0.07916613, 0.87914297
  );
  const mat3 agxOutset = mat3(
    1.19687900, -0.05289685, -0.05297163,
    -0.09802088, 1.15190313, -0.09804345,
    -0.09902974, -0.09896118, 1.15107368
  );
  color = max(color, vec3(0.0));
  color = agxInset * color;
  const float minEv = -12.47393;
  const float maxEv = 4.026069;
  color = clamp(log2(max(color, vec3(1e-6))), minEv, maxEv);
  color = (color - minEv) / (maxEv - minEv);
  color = agxDefaultContrastApprox(color);
  color = agxOutset * color;
  color = pow(max(color, vec3(0.0)), vec3(2.2));
  // Subtle Punchy AgX Look
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = pow(max(color, vec3(0.0)), vec3(1.12));
  color = mix(vec3(luma), color, 1.15);
  return clamp(color, 0.0, 1.0);
}

// ACES Filmic (Narkowicz fit)
vec3 applyACES(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec3 sampleSceneComposited(vec2 uv) {
  vec4 fg = texture2D(tScene, uv);
  vec3 bg = computeBackdrop(uv);
  // Premultiplied or straight alpha blend depending on scene target
  return mix(bg, fg.rgb, clamp(fg.a, 0.0, 1.0));
}

vec3 applyViewTransform(vec3 lin) {
  if (uViewTransform == 0) return toSrgb(applyAgX(lin));
  if (uViewTransform == 1) return toSrgb(applyACES(lin));
  return toSrgb(clamp(lin, 0.0, 1.0));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 sampleWithLens(vec2 uv, bool doLens) {
  if (!doLens) {
    return sampleSceneComposited(uv);
  }
  vec2 centered = uv - 0.5;
  float dist = length(centered);
  vec3 col;
  // Optical chromatic aberration
  if (uCa > 0.001) {
    vec2 shift = centered * uCa * dist * 0.022;
    col.r = sampleSceneComposited(clamp(uv + shift, 0.001, 0.999)).r;
    col.g = sampleSceneComposited(uv).g;
    col.b = sampleSceneComposited(clamp(uv - shift, 0.001, 0.999)).b;
  } else {
    col = sampleSceneComposited(uv);
  }
  // Z-depth Depth-of-Field Bokeh (8-tap disc)
  if (uDofAmount > 0.001) {
    float z = linearizeDepth(texture2D(tDepth, uv).r);
    float coc = clamp(abs(z - uDofFocus) / max(uDofFocus * 0.55, 0.8), 0.0, 1.0);
    float radius = coc * uDofAmount * 7.5;
    if (radius > 0.35) {
      vec3 acc = col;
      float total = 1.0;
      for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.78539816 + 0.3;
        vec2 off = vec2(cos(ang), sin(ang)) * uTexelSize * radius;
        vec3 s = sampleSceneComposited(clamp(uv + off, 0.001, 0.999));
        acc += s;
        total += 1.0;
      }
      col = acc / total;
    }
  }
  return col;
}

void main() {
  bool showRaw = (uCompareMode == 2 && uSuppressWipe < 0.5) ||
                 (uCompareMode == 1 && uSuppressWipe < 0.5 && vUv.x < uWipe);

  // Alternate non-beauty render passes bypass grading unless in composite compare
  if (uPassMode == 1) { // Z-Depth pass
    float z = linearizeDepth(texture2D(tDepth, vUv).r);
    float fgA = texture2D(tScene, vUv).a;
    float normZ = 1.0 - clamp((z - 2.0) / 14.0, 0.0, 1.0);
    float val = mix(0.0, normZ, step(0.01, fgA));
    gl_FragColor = vec4(vec3(val), 1.0);
    return;
  }
  if (uPassMode == 2) { // Alpha matte pass
    float a = clamp(texture2D(tScene, vUv).a, 0.0, 1.0);
    gl_FragColor = vec4(vec3(a), 1.0);
    return;
  }
  if (uPassMode == 3 || uPassMode == 4) { // Normal or Clay pass
    vec4 fg = texture2D(tScene, vUv);
    vec3 bg = uPassMode == 3 ? vec3(0.08, 0.09, 0.12) : vec3(0.14, 0.15, 0.17);
    vec3 outCol = mix(bg, fg.rgb, clamp(fg.a, 0.0, 1.0));
    gl_FragColor = vec4(uPassMode == 4 ? toSrgb(applyAgX(outCol)) : outCol, 1.0);
    return;
  }

  // Raw ungraded render path (for Render Layers viewer or left side of split wipe)
  if (showRaw || uStageMode == 0) {
    vec3 raw = sampleSceneComposited(vUv);
    gl_FragColor = vec4(toSrgb(clamp(raw, 0.0, 1.0)), 1.0);
    return;
  }

  bool doGlare = (uStageMode >= 1);
  bool doGrade = (uStageMode >= 2);
  bool doLens  = (uStageMode >= 3);

  vec3 col = sampleWithLens(vUv, doLens);

  // Stage 1: Glare (HDR Fog Glow + Anamorphic Streaks)
  if (doGlare && uBloomAmount > 0.001) {
    vec3 fog = texture2D(tBloom, vUv).rgb;
    vec3 streak = texture2D(tStreak, vUv).rgb;
    vec3 glare = vec3(0.0);
    if (uGlareType == 0) glare = fog * 1.2;
    else if (uGlareType == 1) glare = streak * 2.15 + fog * 0.28;
    else glare = fog * 0.85 + streak * 1.15;
    col += glare * uGlareTint * (uBloomAmount * 1.7);
  }

  // Stage 2: Exposure & Color Balance (Lift / Gamma / Gain + Temp + Contrast + Sat)
  if (doGrade) {
    col *= uExposure;
    // Warmth / Color Temperature balance (clean linear channel tilt)
    vec3 wb = vec3(1.0 + uWarmth * 0.24, 1.0 + uWarmth * 0.03, 1.0 - uWarmth * 0.24);
    col *= max(wb, vec3(0.25));
    // Contrast around mid-gray pivot in linear-ish space
    float pivot = 0.18;
    col = max(pivot * pow(max(col / pivot, vec3(0.0001)), vec3(uContrast)), vec3(0.0));
    // Lift / Gamma / Gain (Blender Color Balance style)
    vec3 gainMul = max(vec3(1.0) + uGain * 1.35, vec3(0.05));
    vec3 liftAdd = uLift * 0.45;
    vec3 gammaExp = max(vec3(1.0) + uGamma * 1.15, vec3(0.2));
    col = max(col * gainMul + liftAdd * (vec3(1.0) - clamp(col, 0.0, 1.0)), vec3(0.0));
    col = pow(col, vec3(1.0) / gammaExp);
    // Luminance-preserving saturation
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = max(mix(vec3(luma), col, uSaturation), vec3(0.0));
  }

  // View Transform (AgX / ACES Filmic / Standard)
  vec3 outCol = doGrade ? applyViewTransform(col) : toSrgb(clamp(col, 0.0, 1.0));

  // Stage 3: Vignette & Film Grain (post-display transform)
  if (doLens) {
    if (uVignette > 0.001) {
      vec2 p = vUv - 0.5;
      p.x *= 0.92;
      float r = length(p);
      float outer = 0.78;
      float inner = max(0.05, outer - uVignetteFeather * 0.72);
      float v = smoothstep(inner, outer, r);
      outCol *= 1.0 - v * uVignette * 0.86;
    }
    if (uGrain > 0.001) {
      float n = hash12(gl_FragCoord.xy + fract(uTime) * 437.5) - 0.5;
      outCol += n * uGrain * 0.28;
    }
  }

  // Hairline divider right on the split wipe edge
  if (uCompareMode == 1 && uSuppressWipe < 0.5) {
    float dx = abs(vUv.x - uWipe) * uResolution.x;
    if (dx < 1.2) {
      outCol = mix(outCol, vec3(1.0, 0.84, 0.58), 0.92);
    }
  }

  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);
}
`;

function hexToLinearRgb(THREE, hex) {
  const c = new THREE.Color(hex || '#1f2936');
  return new THREE.Vector3(c.r, c.g, c.b);
}

class CompositePipeline {
  constructor(THREE, renderer) {
    this.THREE = THREE;
    this.renderer = renderer;
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const extFloat = isWebGL2 && (
      renderer.extensions.get('EXT_color_buffer_float') ||
      renderer.extensions.get('EXT_color_buffer_half_float')
    );
    this.rtType = extFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.width = 0;
    this.height = 0;
    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.brightMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BRIGHT_PASS_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: 0.82 },
        uKnee: { value: 0.42 }
      },
      depthTest: false, depthWrite: false
    });
    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
        uTexelSize: { value: new THREE.Vector2(1 / 512, 1 / 512) }
      },
      depthTest: false, depthWrite: false
    });
    this.compMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: null },
        tDepth: { value: null },
        tBloom: { value: null },
        tStreak: { value: null },
        uResolution: { value: new THREE.Vector2(800, 450) },
        uTexelSize: { value: new THREE.Vector2(1 / 800, 1 / 450) },
        uNear: { value: 0.1 },
        uFar: { value: 100 },
        uBgTop: { value: new THREE.Vector3(0.12, 0.16, 0.21) },
        uBgBottom: { value: new THREE.Vector3(0.05, 0.07, 0.1) },
        uBackdropMode: { value: 0 },
        uPassMode: { value: 0 },
        uStageMode: { value: 4 },
        uViewTransform: { value: 0 },
        uExposure: { value: 1 },
        uContrast: { value: 1.06 },
        uSaturation: { value: 1.05 },
        uWarmth: { value: 0 },
        uLift: { value: new THREE.Vector3() },
        uGamma: { value: new THREE.Vector3() },
        uGain: { value: new THREE.Vector3() },
        uBloomAmount: { value: 0.28 },
        uGlareType: { value: 2 },
        uGlareTint: { value: new THREE.Vector3(1, 0.85, 0.66) },
        uDofAmount: { value: 0 },
        uDofFocus: { value: 5.2 },
        uCa: { value: 0.08 },
        uGrain: { value: 0.06 },
        uVignette: { value: 0.25 },
        uVignetteFeather: { value: 0.58 },
        uTime: { value: 0 },
        uCompareMode: { value: 0 },
        uWipe: { value: 0.5 },
        uSuppressWipe: { value: 0 }
      },
      depthTest: false, depthWrite: false
    });

    this.quadScene = new THREE.Scene();
    this.quadMesh = new THREE.Mesh(this.quadGeo, this.compMat);
    this.quadScene.add(this.quadMesh);

    this.normalMat = new THREE.MeshNormalMaterial();
    this.clayMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.82, metalness: 0.0 });
    this.scopeTarget = new THREE.WebGLRenderTarget(64, 36, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: false
    });
    this.scopePixels = new Uint8Array(64 * 36 * 4);
    this.targets = null;
  }

  ensureTargets(w, h) {
    const rw = Math.max(64, Math.floor(w));
    const rh = Math.max(64, Math.floor(h));
    if (this.targets && this.width === rw && this.height === rh) return;
    this.disposeTargets();
    this.width = rw;
    this.height = rh;
    const THREE = this.THREE;
    const depthTex = new THREE.DepthTexture(rw, rh);
    depthTex.type = THREE.UnsignedIntType;
    const opts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: this.rtType
    };
    const sceneTarget = new THREE.WebGLRenderTarget(rw, rh, { ...opts, depthBuffer: true, depthTexture: depthTex });
    const bw = Math.max(32, rw >> 1), bh = Math.max(32, rh >> 1);
    const bloomA = new THREE.WebGLRenderTarget(bw, bh, { ...opts, depthBuffer: false });
    const bloomB = new THREE.WebGLRenderTarget(bw, bh, { ...opts, depthBuffer: false });
    const sw = Math.max(32, rw >> 2), sh = Math.max(32, rh >> 2);
    const streakA = new THREE.WebGLRenderTarget(sw, sh, { ...opts, depthBuffer: false });
    const streakB = new THREE.WebGLRenderTarget(sw, sh, { ...opts, depthBuffer: false });
    this.targets = { sceneTarget, bloomA, bloomB, streakA, streakB, depthTex, bw, bh, sw, sh };
  }

  disposeTargets() {
    if (!this.targets) return;
    this.targets.sceneTarget.dispose();
    this.targets.depthTex.dispose();
    this.targets.bloomA.dispose();
    this.targets.bloomB.dispose();
    this.targets.streakA.dispose();
    this.targets.streakB.dispose();
    this.targets = null;
  }

  dispose() {
    this.disposeTargets();
    this.scopeTarget.dispose();
    this.quadGeo.dispose();
    this.brightMat.dispose();
    this.blurMat.dispose();
    this.compMat.dispose();
    this.normalMat.dispose();
    this.clayMat.dispose();
  }

  syncUniforms(state, camera, time, forceCompositeOutput = false) {
    const THREE = this.THREE;
    const p = state.params;
    const c = state.comp || COMPOSITE_DEFAULTS;
    const u = this.compMat.uniforms;

    u.uResolution.value.set(this.width, this.height);
    u.uTexelSize.value.set(1 / Math.max(1, this.width), 1 / Math.max(1, this.height));
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;

    u.uBgTop.value.copy(hexToLinearRgb(THREE, state.background));
    u.uBgBottom.value.copy(hexToLinearRgb(THREE, c.bgSecondary || '#121821'));
    u.uBackdropMode.value = { cyclorama: 0, gradient: 1, solid: 2, alpha: 3 }[c.backdrop] ?? 0;
    u.uPassMode.value = { combined: 0, depth: 1, alpha: 2, normal: 3, clay: 4 }[c.pass] ?? 0;

    // Resolve viewer node stage (respecting individual mute switches)
    const node = forceCompositeOutput ? 'composite' : (c.viewerNode || 'composite');
    const stageIdx = { render: 0, glare: 1, grade: 2, lens: 3, composite: 4 }[node] ?? 4;
    u.uStageMode.value = stageIdx;
    u.uViewTransform.value = { agx: 0, aces: 1, standard: 2 }[c.viewTransform] ?? 0;

    u.uExposure.value = c.gradeMute ? 1.0 : (p.exposure ?? 1.0);
    u.uContrast.value = c.gradeMute ? 1.0 : (p.contrast ?? 1.0);
    u.uSaturation.value = c.gradeMute ? 1.0 : (p.saturation ?? 1.0);
    u.uWarmth.value = c.gradeMute ? 0.0 : (p.warmth ?? 0.0);

    if (c.gradeMute) {
      u.uLift.value.set(0, 0, 0);
      u.uGamma.value.set(0, 0, 0);
      u.uGain.value.set(0, 0, 0);
    } else {
      u.uLift.value.set(c.lift[0], c.lift[1], c.lift[2]);
      u.uGamma.value.set(c.gamma[0], c.gamma[1], c.gamma[2]);
      u.uGain.value.set(c.gain[0], c.gain[1], c.gain[2]);
    }

    u.uBloomAmount.value = c.glareMute ? 0.0 : (p.bloom ?? 0.0);
    u.uGlareType.value = { fog: 0, streaks: 1, dual: 2 }[c.glareType] ?? 2;
    u.uGlareTint.value.copy(hexToLinearRgb(THREE, c.glareTint || '#ffd9a8'));

    u.uDofAmount.value = c.lensMute ? 0.0 : (c.dofAmount ?? 0.0);
    u.uDofFocus.value = c.dofFocus ?? 5.2;
    u.uCa.value = c.lensMute ? 0.0 : (c.ca ?? 0.0);
    u.uGrain.value = c.lensMute ? 0.0 : (c.grain ?? 0.0);
    u.uVignette.value = c.lensMute ? 0.0 : (p.vignette ?? 0.0);
    u.uVignetteFeather.value = c.vignetteFeather ?? 0.58;
    u.uTime.value = time;

    u.uCompareMode.value = forceCompositeOutput ? 0 : ({ off: 0, wipe: 1, raw: 2 }[c.compare] ?? 0);
    u.uWipe.value = c.wipe ?? 0.5;
    u.uSuppressWipe.value = forceCompositeOutput ? 1.0 : 0.0;
  }

  render(scene, camera, state, time = 0, { forceCompositeOutput = false, updateScope = false } = {}) {
    const r = this.renderer;
    const size = r.getDrawingBufferSize(new this.THREE.Vector2());
    this.ensureTargets(size.x, size.y);
    const t = this.targets;
    const c = state.comp || COMPOSITE_DEFAULTS;
    const pass = c.pass || 'combined';

    const prevTarget = r.getRenderTarget();
    const prevTone = r.toneMapping;
    const prevExp = r.toneMappingExposure;
    const prevOverride = scene.overrideMaterial;
    const prevClearAlpha = r.getClearAlpha();
    const prevClearCol = r.getClearColor(new this.THREE.Color());

    // Render scene into HDR target with transparent clear so backdrop compositing works cleanly
    r.toneMapping = this.THREE.NoToneMapping;
    r.toneMappingExposure = 1.0;
    r.setClearColor(0x000000, 0);
    if (pass === 'normal') scene.overrideMaterial = this.normalMat;
    else if (pass === 'clay') scene.overrideMaterial = this.clayMat;

    r.setRenderTarget(t.sceneTarget);
    r.clear(true, true, true);
    r.render(scene, camera);

    scene.overrideMaterial = prevOverride;

    // HDR Bright Pass & Separable Blur (Fog Glow + Anamorphic Streaks)
    if (pass === 'combined' && !c.glareMute && (state.params.bloom ?? 0) > 0.001) {
      this.brightMat.uniforms.tDiffuse.value = t.sceneTarget.texture;
      this.brightMat.uniforms.uThreshold.value = c.glareThreshold ?? 0.82;
      this.quadMesh.material = this.brightMat;
      r.setRenderTarget(t.bloomA);
      r.render(this.quadScene, this.orthoCam);

      const spread = 1.2 + (c.glareSize ?? 0.55) * 3.8;
      // 3-iteration separable Gaussian blur for silky Fog Glow
      this.quadMesh.material = this.blurMat;
      for (let i = 0; i < 3; i++) {
        const s = spread * (1 + i * 0.65);
        this.blurMat.uniforms.tDiffuse.value = t.bloomA.texture;
        this.blurMat.uniforms.uTexelSize.value.set(1 / t.bw, 1 / t.bh);
        this.blurMat.uniforms.uDirection.value.set(s, 0);
        r.setRenderTarget(t.bloomB);
        r.render(this.quadScene, this.orthoCam);

        this.blurMat.uniforms.tDiffuse.value = t.bloomB.texture;
        this.blurMat.uniforms.uDirection.value.set(0, s);
        r.setRenderTarget(t.bloomA);
        r.render(this.quadScene, this.orthoCam);
      }

      // Horizontal Anamorphic Streak pass (wide X flare, crisp Y core)
      const streakSpread = 4.2 + (c.glareSize ?? 0.55) * 11.5;
      this.blurMat.uniforms.tDiffuse.value = t.bloomA.texture;
      this.blurMat.uniforms.uTexelSize.value.set(1 / t.sw, 1 / t.sh);
      this.blurMat.uniforms.uDirection.value.set(streakSpread, 0);
      r.setRenderTarget(t.streakA);
      r.render(this.quadScene, this.orthoCam);

      this.blurMat.uniforms.tDiffuse.value = t.streakA.texture;
      this.blurMat.uniforms.uDirection.value.set(streakSpread * 1.9, 0);
      r.setRenderTarget(t.streakB);
      r.render(this.quadScene, this.orthoCam);

      this.blurMat.uniforms.tDiffuse.value = t.streakB.texture;
      this.blurMat.uniforms.uDirection.value.set(streakSpread * 0.85, 0);
      r.setRenderTarget(t.streakA);
      r.render(this.quadScene, this.orthoCam);
    }

    // Master Composite Pass to screen
    this.syncUniforms(state, camera, time, forceCompositeOutput);
    this.compMat.uniforms.tScene.value = t.sceneTarget.texture;
    this.compMat.uniforms.tDepth.value = t.depthTex;
    this.compMat.uniforms.tBloom.value = t.bloomA.texture;
    this.compMat.uniforms.tStreak.value = t.streakA.texture;
    this.quadMesh.material = this.compMat;

    r.setRenderTarget(prevTarget);
    r.clear(true, true, false);
    r.render(this.quadScene, this.orthoCam);

    // Optional live scope readback (tiny 64x36 offscreen render, zero wipe divider)
    let scopeData = null;
    if (updateScope) {
      const savedSuppress = this.compMat.uniforms.uSuppressWipe.value;
      this.compMat.uniforms.uSuppressWipe.value = 1.0;
      r.setRenderTarget(this.scopeTarget);
      r.render(this.quadScene, this.orthoCam);
      r.readRenderTargetPixels(this.scopeTarget, 0, 0, 64, 36, this.scopePixels);
      this.compMat.uniforms.uSuppressWipe.value = savedSuppress;
      r.setRenderTarget(prevTarget);
      scopeData = this.scopePixels;
    }

    r.toneMapping = prevTone;
    r.toneMappingExposure = prevExp;
    r.setClearColor(prevClearCol, prevClearAlpha);
    return scopeData;
  }
}

function drawColorWheel(canvas, vec) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, rad = w / 2 - 4;
  ctx.clearRect(0, 0, w, h);
  // Hue/saturation gradient disc
  const img = ctx.createImageData(w, h);
  const data = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / rad, dy = (y - cy) / rad;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) continue;
      const angle = Math.atan2(dy, dx);
      // Map angle cleanly to RGB color wheel
      const r = 0.5 + 0.5 * Math.cos(angle);
      const g = 0.5 + 0.5 * Math.cos(angle - (2 * Math.PI) / 3);
      const b = 0.5 + 0.5 * Math.cos(angle - (4 * Math.PI) / 3);
      const mixSat = Math.pow(dist, 0.92);
      const base = 0.16;
      const i = (y * w + x) * 4;
      data[i] = Math.round((base + (r * 0.72) * mixSat) * 255);
      data[i + 1] = Math.round((base + (g * 0.72) * mixSat) * 255);
      data[i + 2] = Math.round((base + (b * 0.72) * mixSat) * 255);
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // Subtle ring border & crosshair
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy);
  ctx.moveTo(cx, cy - rad); ctx.lineTo(cx, cy + rad);
  ctx.stroke();

  // Convert vec [r,g,b] offset back to 2D disc position
  const vx = (vec[0] - 0.5 * (vec[1] + vec[2])) / 0.45;
  const vy = ((vec[1] - vec[2]) * 0.866) / 0.45;
  const px = cx + Math.max(-0.92, Math.min(0.92, vx)) * rad;
  const py = cy - Math.max(-0.92, Math.min(0.92, vy)) * rad;

  // Puck
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#11151b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function wheelOffsetToRgb(dx, dy) {
  // Inverse of the disc hue projection; keep range [-0.45, 0.45]
  const dist = Math.min(1, Math.hypot(dx, dy));
  if (dist < 0.03) return [0, 0, 0];
  const nx = (dx / Math.max(dist, 0.0001)) * dist;
  const ny = (-dy / Math.max(dist, 0.0001)) * dist;
  const r = nx * 0.34;
  const g = (-0.5 * nx + 0.866 * ny) * 0.34;
  const b = (-0.5 * nx - 0.866 * ny) * 0.34;
  return [
    Math.round(r * 1000) / 1000,
    Math.round(g * 1000) / 1000,
    Math.round(b * 1000) / 1000
  ];
}

function drawHistogram(canvas, pixels, metaEl) {
  if (!canvas || !pixels) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const bins = 64;
  const rB = new Uint32Array(bins), gB = new Uint32Array(bins), bB = new Uint32Array(bins), lB = new Uint32Array(bins);
  const total = pixels.length / 4;
  let clipped = 0, crushed = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const l = Math.min(255, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b));
    rB[r >> 2]++; gB[g >> 2]++; bB[b >> 2]++; lB[l >> 2]++;
    if (l >= 249) clipped++;
    if (l <= 5) crushed++;
  }

  let peak = 1;
  for (let i = 0; i < bins; i++) peak = Math.max(peak, rB[i], gB[i], bB[i], lB[i]);

  ctx.fillStyle = '#0e1217';
  ctx.fillRect(0, 0, w, h);
  // Subtle quarter-grid guides
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (const fx of [0.25, 0.5, 0.75]) {
    ctx.beginPath(); ctx.moveTo(w * fx, 0); ctx.lineTo(w * fx, h); ctx.stroke();
  }

  const drawChannel = (arr, color, fill) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < bins; i++) {
      const x = (i / (bins - 1)) * w;
      const y = h - Math.pow(arr[i] / peak, 0.72) * (h - 4);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  };

  ctx.globalCompositeOperation = 'screen';
  drawChannel(rB, 'rgba(255,105,95,0.9)', 'rgba(255,70,60,0.22)');
  drawChannel(gB, 'rgba(110,235,145,0.9)', 'rgba(75,215,120,0.22)');
  drawChannel(bB, 'rgba(105,175,255,0.9)', 'rgba(75,145,255,0.22)');
  ctx.globalCompositeOperation = 'source-over';
  drawChannel(lB, 'rgba(240,244,248,0.65)', 'rgba(255,255,255,0.05)');

  if (metaEl) {
    const clipPct = Math.round((clipped / total) * 100);
    const crushPct = Math.round((crushed / total) * 100);
    metaEl.innerHTML = `<span class="${crushPct > 15 ? 'is-warn' : ''}">CRUSH ${crushPct}%</span><span class="${clipPct > 5 ? 'is-warn' : ''}">CLIP ${clipPct}%</span>`;
  }
}

export function setupCompositeStudio({ host, THREE, sceneKit, getState, edit, say, rebuild, markDirty, markEdit }) {
  const pipeline = new CompositePipeline(THREE, sceneKit.renderer);
  // Upgrade shadow map & studio lighting specifically for cinematic compositing
  sceneKit.renderer.shadowMap.enabled = true;
  sceneKit.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const shadowSize = sceneKit.touch ? 1024 : 2048;
  sceneKit.light.castShadow = true;
  sceneKit.light.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sceneKit.light.shadow.camera, { left: -4.5, right: 4.5, top: 5.5, bottom: -3.5, near: 0.5, far: 25 });
  sceneKit.light.shadow.normalBias = 0.02;
  sceneKit.light.shadow.bias = -0.0002;
  sceneKit.light.shadow.radius = 3.5;
  sceneKit.light.color.set('#fff2de');
  sceneKit.world.intensity = 0.55;

  // Add subtle fill + strong sculpted rim light for movie-quality edge separation
  const fillLight = new THREE.DirectionalLight(0x8ec4ea, 0.72);
  fillLight.position.set(-5.5, 3.0, 3.5);
  sceneKit.scene.add(fillLight);
  sceneKit.fill = fillLight;

  const rimLight = new THREE.DirectionalLight(0xffddb5, 1.7);
  rimLight.position.set(-3.2, 4.8, -5.2);
  sceneKit.scene.add(rimLight);
  sceneKit.rim = rimLight;

  // Broad studio PMREM softbox reflections for realistic clearcoat & metallic edges
  const studioBox = new THREE.Scene();
  studioBox.background = new THREE.Color('#1c2430');
  for (const [x, y, z, w, h, col] of [
    [-4.5, 3.2, 1.5, 3.2, 5.5, new THREE.Color(4.5, 4.1, 3.6)],
    [4.5, 3.6, 2.0, 2.5, 4.8, new THREE.Color(2.2, 3.0, 4.2)],
    [0, 6.5, -1.0, 6.5, 2.8, new THREE.Color(3.2, 3.2, 3.5)],
    [-1.5, 2.2, -5.0, 4.5, 3.0, new THREE.Color(4.2, 3.4, 2.6)]
  ]) {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    card.position.set(x, y, z);
    card.lookAt(0, 1.1, 0);
    studioBox.add(card);
  }
  const pmrem = new THREE.PMREMGenerator(sceneKit.renderer);
  const envRT = pmrem.fromScene(studioBox, 0.06);
  sceneKit.scene.environment = envRT.texture;
  sceneKit.scene.environmentIntensity = 0.65;
  sceneKit.studioEnvironment = envRT;
  studioBox.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  pmrem.dispose();

  // Subtle shadow-catcher stage floor so the hero grounds naturally against any backdrop
  const shadowCatcher = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 72),
    new THREE.ShadowMaterial({ opacity: 0.42 })
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = 0.001;
  shadowCatcher.receiveShadow = true;
  sceneKit.scene.add(shadowCatcher);

  // Build crisp Compositor UI inside the existing fitted studio shell
  const view = host.querySelector('.d3w-view');
  const stage = host.querySelector('.d3w-stage');
  const head = host.querySelector('.d3w-head');
  const controlsPane = host.querySelector('.d3w-controls');

  // Top Look Preset strip right next to title
  const presetStrip = document.createElement('div');
  presetStrip.className = 'cmp-presets';
  presetStrip.setAttribute('role', 'group');
  presetStrip.setAttribute('aria-label', 'Color look presets');
  presetStrip.innerHTML = Object.entries(LOOK_PRESETS).map(([key, p]) =>
    `<button type="button" data-cmp-preset="${key}">${p.label}</button>`
  ).join('');
  head.append(presetStrip);

  // Viewport HUD overlays (frame guides, telemetry pill, draggable A/B wipe handle)
  const hud = document.createElement('div');
  hud.className = 'cmp-hud';
  hud.innerHTML = `
    <div class="cmp-guide" data-cmp-guide hidden></div>
    <div class="cmp-badge-row">
      <span class="cmp-pill" data-cmp-viewer-pill>COMPOSITE · AgX</span>
      <span class="cmp-pill cmp-pill-pass" data-cmp-pass-pill>COMBINED</span>
    </div>
    <div class="cmp-wipe-labels" data-cmp-wipe-labels hidden>
      <span>RAW INPUT</span>
      <span data-cmp-wipe-right>GRADED</span>
    </div>
    <button type="button" class="cmp-wipe-handle" data-cmp-wipe-handle hidden aria-label="Drag to compare raw and graded image" title="Drag left/right to wipe raw vs graded">
      <span aria-hidden="true">↔</span>
    </button>
    <div class="cmp-scope-float" data-cmp-scope-float>
      <canvas width="128" height="44" data-cmp-scope aria-label="Live RGB and luminance histogram"></canvas>
      <div class="cmp-scope-meta" data-cmp-scope-meta><span>CRUSH 0%</span><span>CLIP 0%</span></div>
    </div>
  `;
  // Hide legacy CSS vignette div (replaced by real GPU vignette)
  const oldVig = view.querySelector('[data-vignette]');
  if (oldVig) oldVig.remove();
  view.append(hud);

  // Compact Node Graph Bar under the viewport (the heart of the Blender Compositor lesson!)
  const nodeBar = document.createElement('div');
  nodeBar.className = 'cmp-nodes';
  nodeBar.setAttribute('role', 'region');
  nodeBar.setAttribute('aria-label', 'Compositor node graph');
  nodeBar.innerHTML = `
    <svg class="cmp-noodles" viewBox="0 0 600 44" preserveAspectRatio="none" aria-hidden="true">
      <path d="M 106 22 C 122 22, 122 22, 138 22" class="cmp-noodle cmp-noodle-img" />
      <path d="M 228 22 C 244 22, 244 22, 260 22" class="cmp-noodle cmp-noodle-img" />
      <path d="M 358 22 C 374 22, 374 22, 390 22" class="cmp-noodle cmp-noodle-img" />
      <path d="M 480 16 C 498 16, 498 14, 514 14" class="cmp-noodle cmp-noodle-img" />
      <path d="M 480 28 C 498 28, 498 30, 514 30" class="cmp-noodle cmp-noodle-view" />
    </svg>
    <div class="cmp-node-row">
      <div class="cmp-node cmp-n-input" data-node="render">
        <button type="button" class="cmp-node-body" data-select-tab="input" aria-pressed="true"><b>Render Layers</b><small data-node-sub="render">Combined</small></button>
        <button type="button" class="cmp-eye" data-viewer-node="render" title="Send Render Layers to Viewer (Ctrl+Shift+Click)" aria-label="Preview Render Layers in Viewer">◉</button>
      </div>
      <div class="cmp-node cmp-n-fx" data-node="glare">
        <button type="button" class="cmp-node-body" data-select-tab="glare" aria-pressed="false"><b>Glare</b><small data-node-sub="glare">Dual · 0.28</small></button>
        <button type="button" class="cmp-mute" data-mute="glare" title="Mute / bypass Glare" aria-label="Mute Glare node">M</button>
        <button type="button" class="cmp-eye" data-viewer-node="glare" title="Send Glare to Viewer" aria-label="Preview Glare in Viewer">◉</button>
      </div>
      <div class="cmp-node cmp-n-color" data-node="grade">
        <button type="button" class="cmp-node-body" data-select-tab="grade" aria-pressed="false"><b>Color Balance</b><small data-node-sub="grade">AgX · 1.0 EV</small></button>
        <button type="button" class="cmp-mute" data-mute="grade" title="Mute / bypass Color Balance" aria-label="Mute Color Balance node">M</button>
        <button type="button" class="cmp-eye" data-viewer-node="grade" title="Send Color Balance to Viewer" aria-label="Preview Color Balance in Viewer">◉</button>
      </div>
      <div class="cmp-node cmp-n-lens" data-node="lens">
        <button type="button" class="cmp-node-body" data-select-tab="lens" aria-pressed="false"><b>Lens FX</b><small data-node-sub="lens">Vig · Grain</small></button>
        <button type="button" class="cmp-mute" data-mute="lens" title="Mute / bypass Lens FX" aria-label="Mute Lens FX node">M</button>
        <button type="button" class="cmp-eye" data-viewer-node="lens" title="Send Lens FX to Viewer" aria-label="Preview Lens FX in Viewer">◉</button>
      </div>
      <div class="cmp-node-outputs">
        <button type="button" class="cmp-node-out cmp-n-out" data-viewer-node="composite" title="View final Composite output"><b>Composite</b><small>Saved PNG</small></button>
        <div class="cmp-node-viewer-tag" data-cmp-viewer-tag><span>◉ Viewer</span><b data-cmp-viewer-name>Composite</b></div>
      </div>
    </div>
  `;
  const schemeRow = stage.querySelector('.d3w-scheme');
  if (schemeRow) {
    schemeRow.before(nodeBar);
    schemeRow.classList.add('cmp-scheme-compact');
  } else {
    stage.append(nodeBar);
  }

  // Replace default flat controls pane with sleek tabbed Inspector synced to the Node Graph
  const s0 = getState();
  s0.comp = validateComposite(s0.comp);

  controlsPane.classList.add('cmp-inspector');
  controlsPane.innerHTML = `
    <div class="cmp-tabs" role="tablist" aria-label="Node properties">
      <button type="button" role="tab" data-cmp-tab="input" aria-selected="true">Scene</button>
      <button type="button" role="tab" data-cmp-tab="glare" aria-selected="false">Glare</button>
      <button type="button" role="tab" data-cmp-tab="grade" aria-selected="false">Grade</button>
      <button type="button" role="tab" data-cmp-tab="lens" aria-selected="false">Lens</button>
      <button type="button" role="tab" data-cmp-tab="output" aria-selected="false">View</button>
    </div>

    <div class="cmp-panel" data-cmp-panel="input" role="tabpanel">
      <div class="cmp-grid2">
        <label class="cmp-select"><span>Hero subject</span>
          <select data-cparam="subject">
            <option value="0">Studio bust &amp; halo</option>
            <option value="1">Look-dev shader rig</option>
            <option value="2">Brutalist arch</option>
            <option value="3">Lantern core (HDR)</option>
          </select>
        </label>
        <label class="cmp-select"><span>Render pass</span>
          <select data-ccomp="pass">
            <option value="combined">Combined (Beauty)</option>
            <option value="depth">Z-Depth (Mist)</option>
            <option value="alpha">Alpha Matte</option>
            <option value="normal">Normal Pass</option>
            <option value="clay">Clay / Lighting</option>
          </select>
        </label>
      </div>
      <div class="cmp-slider" data-cs="light"><span>Key angle</span><output></output><input type="range" min="0" max="360" step="2"></div>
      <div class="cmp-slider" data-cc="keyElevation"><span>Key elevation</span><output></output><input type="range" min="8" max="85" step="1"></div>
      <div class="cmp-slider" data-cc="keyIntensity"><span>Key power</span><output></output><input type="range" min="0.2" max="6" step="0.1"></div>
      <div class="cmp-slider" data-cc="rimIntensity"><span>Rim light</span><output></output><input type="range" min="0" max="5" step="0.1"></div>
      <div class="cmp-grid2">
        <label class="cmp-select"><span>Backdrop style</span>
          <select data-ccomp="backdrop">
            <option value="cyclorama">Studio cyclorama</option>
            <option value="gradient">Linear gradient</option>
            <option value="solid">Solid color</option>
            <option value="alpha">Alpha checker</option>
          </select>
        </label>
        <div class="cmp-swatches">
          <label title="Hero material color"><span>Hero</span><input type="color" data-ccol="color"></label>
          <label title="Accent metal color"><span>Accent</span><input type="color" data-ccol="secondary"></label>
          <label title="Backdrop top/key color"><span>BG 1</span><input type="color" data-ccol="background"></label>
          <label title="Backdrop horizon/edge color"><span>BG 2</span><input type="color" data-ccomp-col="bgSecondary"></label>
        </div>
      </div>
    </div>

    <div class="cmp-panel" data-cmp-panel="glare" role="tabpanel" hidden>
      <div class="cmp-seg" role="group" aria-label="Glare type">
        <button type="button" data-ccomp-btn="glareType" data-val="fog">Fog Glow</button>
        <button type="button" data-ccomp-btn="glareType" data-val="streaks">Streaks</button>
        <button type="button" data-ccomp-btn="glareType" data-val="dual">Dual</button>
      </div>
      <div class="cmp-slider" data-cs="bloom"><span>Glare mix</span><output></output><input type="range" min="0" max="1" step="0.02"></div>
      <div class="cmp-slider" data-cc="glareThreshold"><span>Threshold (HDR)</span><output></output><input type="range" min="0.1" max="2.5" step="0.02"></div>
      <div class="cmp-slider" data-cc="glareSize"><span>Spread / size</span><output></output><input type="range" min="0.1" max="1" step="0.02"></div>
      <div class="cmp-inline-color">
        <label><span>Glare tint</span><input type="color" data-ccomp-col="glareTint"></label>
        <button type="button" class="cmp-mini-btn" data-reset-glare>Reset Glare</button>
      </div>
      <p class="cmp-hint">Try <b>Lantern core</b> + <b>Streaks</b> and sweep Threshold down to see HDR bloom ignite only the brightest filaments.</p>
    </div>

    <div class="cmp-panel" data-cmp-panel="grade" role="tabpanel" hidden>
      <div class="cmp-top-grade">
        <div class="cmp-seg" role="group" aria-label="View transform">
          <button type="button" data-ccomp-btn="viewTransform" data-val="agx">AgX</button>
          <button type="button" data-ccomp-btn="viewTransform" data-val="aces">ACES</button>
          <button type="button" data-ccomp-btn="viewTransform" data-val="standard">sRGB</button>
        </div>
        <button type="button" class="cmp-mini-btn" data-reset-wheels>Zero wheels</button>
      </div>
      <div class="cmp-wheels">
        <div class="cmp-wheel-box"><canvas width="86" height="86" data-wheel="lift" aria-label="Lift shadows color wheel"></canvas><span>Lift</span></div>
        <div class="cmp-wheel-box"><canvas width="86" height="86" data-wheel="gamma" aria-label="Gamma midtones color wheel"></canvas><span>Gamma</span></div>
        <div class="cmp-wheel-box"><canvas width="86" height="86" data-wheel="gain" aria-label="Gain highlights color wheel"></canvas><span>Gain</span></div>
      </div>
      <div class="cmp-slider" data-cs="exposure"><span>Exposure</span><output></output><input type="range" min="0.3" max="2.5" step="0.02"></div>
      <div class="cmp-slider" data-cs="contrast"><span>Contrast</span><output></output><input type="range" min="0.5" max="1.8" step="0.02"></div>
      <div class="cmp-slider" data-cs="saturation"><span>Saturation</span><output></output><input type="range" min="0" max="2" step="0.02"></div>
      <div class="cmp-slider" data-cs="warmth"><span>Temperature</span><output></output><input type="range" min="-1" max="1" step="0.02"></div>
    </div>

    <div class="cmp-panel" data-cmp-panel="lens" role="tabpanel" hidden>
      <div class="cmp-slider" data-cc="dofAmount"><span>DoF Bokeh blur</span><output></output><input type="range" min="0" max="1" step="0.02"></div>
      <div class="cmp-slider" data-cc="dofFocus"><span>Focus distance</span><output></output><input type="range" min="1.5" max="14" step="0.1"></div>
      <div class="cmp-slider" data-cs="vignette"><span>Vignette</span><output></output><input type="range" min="0" max="1" step="0.02"></div>
      <div class="cmp-slider" data-cc="vignetteFeather"><span>Vig. feather</span><output></output><input type="range" min="0.15" max="1" step="0.02"></div>
      <div class="cmp-slider" data-cc="ca"><span>Chromatic aber.</span><output></output><input type="range" min="0" max="1" step="0.02"></div>
      <div class="cmp-slider" data-cc="grain"><span>Film grain</span><output></output><input type="range" min="0" max="0.5" step="0.01"></div>
      <p class="cmp-hint">Depth-of-field reads the live WebGL <b>Z-Depth pass</b> — switch Render pass to Z-Depth in Scene to inspect focus range.</p>
    </div>

    <div class="cmp-panel" data-cmp-panel="output" role="tabpanel" hidden>
      <label class="cmp-block-label"><span>Compare mode</span></label>
      <div class="cmp-seg" role="group" aria-label="Compare mode">
        <button type="button" data-ccomp-btn="compare" data-val="off">Graded</button>
        <button type="button" data-ccomp-btn="compare" data-val="wipe">A/B Wipe</button>
        <button type="button" data-ccomp-btn="compare" data-val="raw">Full Raw</button>
      </div>
      <label class="cmp-block-label"><span>Composition guides</span></label>
      <div class="cmp-seg cmp-seg-4" role="group" aria-label="Composition guides">
        <button type="button" data-ccomp-btn="guide" data-val="none">Off</button>
        <button type="button" data-ccomp-btn="guide" data-val="thirds">Thirds</button>
        <button type="button" data-ccomp-btn="guide" data-val="scope">2.39:1</button>
        <button type="button" data-ccomp-btn="guide" data-val="safe">Safe</button>
      </div>
      <label class="cmp-toggle"><input type="checkbox" data-cmp-scope-toggle checked> Show live histogram overlay</label>
      <p class="cmp-hint"><b>Capture image</b> always exports the full clean <b>Composite</b> render (without guides or split divider), even while peeking at another node via Viewer.</p>
    </div>

    <div class="cmp-compare-bar">
      <button type="button" data-cmp-quick-wipe aria-pressed="false">A/B Wipe</button>
      <button type="button" data-cmp-quick-raw aria-pressed="false">Raw</button>
      <button type="button" data-cmp-reset-viewer title="Return Viewer to Composite output">View Final</button>
    </div>
  `;

  // Wire tab switching
  let activeTab = 'input';
  const selectTab = (name) => {
    activeTab = name;
    for (const b of controlsPane.querySelectorAll('[data-cmp-tab]')) {
      b.setAttribute('aria-selected', String(b.dataset.cmpTab === name));
    }
    for (const p of controlsPane.querySelectorAll('[data-cmp-panel]')) {
      p.hidden = p.dataset.cmpPanel !== name;
    }
    for (const nb of nodeBar.querySelectorAll('[data-select-tab]')) {
      nb.setAttribute('aria-pressed', String(nb.dataset.selectTab === name));
    }
  };
  for (const b of controlsPane.querySelectorAll('[data-cmp-tab]')) {
    b.addEventListener('click', () => selectTab(b.dataset.cmpTab));
  }
  for (const nb of nodeBar.querySelectorAll('[data-select-tab]')) {
    nb.addEventListener('click', () => selectTab(nb.dataset.selectTab));
  }

  // Record an edit so workshop completion check recognizes grading activity
  const touchEdit = (key) => {
    const st = getState();
    st.edits = [...new Set([...(st.edits || []), key])];
    markEdit?.(key);
  };

  // Wire Look Presets
  for (const btn of presetStrip.querySelectorAll('[data-cmp-preset]')) {
    btn.addEventListener('click', () => {
      const preset = LOOK_PRESETS[btn.dataset.cmpPreset];
      if (!preset) return;
      edit(() => {
        const st = getState();
        Object.assign(st.params, preset.params);
        st.color = preset.color;
        st.secondary = preset.secondary;
        st.background = preset.background;
        st.comp = validateComposite({
          ...(st.comp || COMPOSITE_DEFAULTS),
          ...preset.comp,
          preset: btn.dataset.cmpPreset,
          glareMute: false, gradeMute: false, lensMute: false
        });
        st.edits = [...new Set([...(st.edits || []), 'exposure', 'contrast', 'saturation', 'bloom', 'background'])];
      });
      syncUI();
      say(`${preset.label} look applied. Fine-tune any node in the graph.`);
    });
  }

  // Wire param sliders (stored in state.params)
  for (const wrap of controlsPane.querySelectorAll('[data-cs]')) {
    const key = wrap.dataset.cs;
    const input = wrap.querySelector('input');
    input.addEventListener('input', () => {
      const v = Number(input.value);
      edit(() => {
        const st = getState();
        st.params[key] = v;
        if (st.comp) st.comp.preset = 'custom';
        touchEdit(key);
      }, { coalesce: true });
      syncUI();
    });
  }

  // Wire comp sliders (stored in state.comp)
  for (const wrap of controlsPane.querySelectorAll('[data-cc]')) {
    const key = wrap.dataset.cc;
    const input = wrap.querySelector('input');
    input.addEventListener('input', () => {
      const v = Number(input.value);
      edit(() => {
        const st = getState();
        st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), [key]: v, preset: 'custom' });
        touchEdit(key.startsWith('glare') ? 'bloom' : key.startsWith('vig') ? 'vignette' : 'exposure');
      }, { coalesce: true });
      syncUI();
    });
  }

  // Wire select controls
  for (const sel of controlsPane.querySelectorAll('[data-cparam]')) {
    sel.addEventListener('change', () => {
      const key = sel.dataset.cparam;
      edit(() => {
        const st = getState();
        st.params[key] = Number(sel.value);
        touchEdit(key);
      });
      syncUI();
      say(`Switched hero subject to ${sel.selectedOptions[0].textContent}.`);
    });
  }
  for (const sel of controlsPane.querySelectorAll('[data-ccomp]')) {
    sel.addEventListener('change', () => {
      const key = sel.dataset.ccomp;
      edit(() => {
        const st = getState();
        st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), [key]: sel.value });
        if (key === 'backdrop') touchEdit('background');
      });
      syncUI();
      say(`${key === 'pass' ? 'Render pass' : 'Backdrop'}: ${sel.selectedOptions[0].textContent}.`);
    });
  }

  // Wire segmented buttons
  for (const btn of controlsPane.querySelectorAll('[data-ccomp-btn]')) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.ccompBtn, val = btn.dataset.val;
      edit(() => {
        const st = getState();
        st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), [key]: val });
        if (['glareType', 'viewTransform'].includes(key)) touchEdit(key === 'glareType' ? 'bloom' : 'exposure');
      });
      syncUI();
    });
  }

  // Wire color pickers
  for (const inp of controlsPane.querySelectorAll('[data-ccol]')) {
    inp.addEventListener('input', () => {
      const key = inp.dataset.ccol;
      edit(() => {
        const st = getState();
        st[key] = inp.value;
        touchEdit(key);
      }, { coalesce: true });
      syncUI();
    });
  }
  for (const inp of controlsPane.querySelectorAll('[data-ccomp-col]')) {
    inp.addEventListener('input', () => {
      const key = inp.dataset.ccompCol;
      edit(() => {
        const st = getState();
        st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), [key]: inp.value });
        touchEdit(key === 'bgSecondary' ? 'background' : 'bloom');
      }, { coalesce: true });
      syncUI();
    });
  }

  // Wire quick reset buttons
  controlsPane.querySelector('[data-reset-glare]').addEventListener('click', () => {
    edit(() => {
      const st = getState();
      st.params.bloom = 0.28;
      st.comp = validateComposite({
        ...(st.comp || COMPOSITE_DEFAULTS),
        glareType: 'dual', glareThreshold: 0.82, glareSize: 0.55, glareTint: '#ffd9a8', glareMute: false
      });
    });
    syncUI();
    say('Glare node reset.');
  });
  controlsPane.querySelector('[data-reset-wheels]').addEventListener('click', () => {
    edit(() => {
      const st = getState();
      st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), lift: [0, 0, 0], gamma: [0, 0, 0], gain: [0, 0, 0] });
    });
    syncUI();
    say('Lift, Gamma and Gain wheels zeroed.');
  });

  // Wire quick compare bar
  controlsPane.querySelector('[data-cmp-quick-wipe]').addEventListener('click', () => {
    edit(() => {
      const st = getState();
      const next = st.comp?.compare === 'wipe' ? 'off' : 'wipe';
      st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), compare: next });
    });
    syncUI();
    say(getState().comp.compare === 'wipe' ? 'A/B Wipe active. Drag the handle across the frame.' : 'Showing graded output.');
  });
  controlsPane.querySelector('[data-cmp-quick-raw]').addEventListener('click', () => {
    edit(() => {
      const st = getState();
      const next = st.comp?.compare === 'raw' ? 'off' : 'raw';
      st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), compare: next });
    });
    syncUI();
    say(getState().comp.compare === 'raw' ? 'Comparing raw ungraded render.' : 'Showing graded output.');
  });
  controlsPane.querySelector('[data-cmp-reset-viewer]').addEventListener('click', () => {
    edit(() => {
      const st = getState();
      st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), viewerNode: 'composite', compare: 'off' });
    });
    syncUI();
    say('Viewer routed to final Composite output.');
  });

  // Wire node graph Mute & Viewer routing buttons
  for (const mb of nodeBar.querySelectorAll('[data-mute]')) {
    mb.addEventListener('click', () => {
      const flag = mb.dataset.mute + 'Mute';
      edit(() => {
        const st = getState();
        const c = validateComposite(st.comp);
        c[flag] = !c[flag];
        st.comp = c;
      });
      syncUI();
      const label = { glare: 'Glare', grade: 'Color Balance', lens: 'Lens FX' }[mb.dataset.mute];
      say(`${label} node ${getState().comp[flag] ? 'muted (bypassed)' : 'active'}.`);
    });
  }
  for (const vb of nodeBar.querySelectorAll('[data-viewer-node]')) {
    vb.addEventListener('click', () => {
      const node = vb.dataset.viewerNode;
      edit(() => {
        const st = getState();
        st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), viewerNode: node });
      });
      syncUI();
      const nice = { render: 'Render Layers (raw)', glare: 'Glare', grade: 'Color Balance', lens: 'Lens FX', composite: 'Composite (final)' }[node];
      say(`Viewer routed to ${nice}. Saved PNG always exports Composite.`);
    });
  }

  // Wire Lift/Gamma/Gain color wheels
  for (const wheel of controlsPane.querySelectorAll('[data-wheel]')) {
    const key = wheel.dataset.wheel;
    let dragging = false;
    const applyPtr = (e) => {
      const rect = wheel.getBoundingClientRect();
      const dx = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2 - 4);
      const dy = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2 - 4);
      const rgb = wheelOffsetToRgb(dx, dy);
      edit(() => {
        const st = getState();
        st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), [key]: rgb, preset: 'custom' });
        touchEdit('contrast');
      }, { coalesce: true });
      drawColorWheel(wheel, rgb);
    };
    wheel.addEventListener('pointerdown', (e) => {
      dragging = true;
      wheel.setPointerCapture(e.pointerId);
      applyPtr(e);
    });
    wheel.addEventListener('pointermove', (e) => { if (dragging) applyPtr(e); });
    const stop = () => { dragging = false; };
    wheel.addEventListener('pointerup', stop);
    wheel.addEventListener('pointercancel', stop);
    wheel.addEventListener('dblclick', () => {
      edit(() => {
        const st = getState();
        st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), [key]: [0, 0, 0] });
      });
      syncUI();
      say(`${key[0].toUpperCase() + key.slice(1)} wheel reset.`);
    });
  }

  // Wire draggable A/B wipe handle across the viewport
  const wipeHandle = hud.querySelector('[data-cmp-wipe-handle]');
  let wiping = false;
  const setWipeFromClientX = (clientX) => {
    const rect = view.getBoundingClientRect();
    const t = Math.max(0.03, Math.min(0.97, (clientX - rect.left) / Math.max(1, rect.width)));
    const st = getState();
    st.comp = validateComposite({ ...(st.comp || COMPOSITE_DEFAULTS), wipe: t, compare: 'wipe' });
    wipeHandle.style.left = `${(t * 100).toFixed(2)}%`;
    markDirty();
  };
  wipeHandle.addEventListener('pointerdown', (e) => {
    wiping = true;
    e.stopPropagation();
    wipeHandle.setPointerCapture(e.pointerId);
    setWipeFromClientX(e.clientX);
  });
  wipeHandle.addEventListener('pointermove', (e) => {
    if (!wiping) return;
    e.stopPropagation();
    setWipeFromClientX(e.clientX);
  });
  wipeHandle.addEventListener('pointerup', (e) => { wiping = false; e.stopPropagation(); });
  wipeHandle.addEventListener('pointercancel', () => { wiping = false; });

  // Histogram overlay toggle
  const scopeFloat = hud.querySelector('[data-cmp-scope-float]');
  const scopeCanvas = hud.querySelector('[data-cmp-scope]');
  const scopeMeta = hud.querySelector('[data-cmp-scope-meta]');
  let showScope = true;
  controlsPane.querySelector('[data-cmp-scope-toggle]').addEventListener('change', (e) => {
    showScope = e.target.checked;
    scopeFloat.hidden = !showScope;
    if (showScope) markDirty();
  });

  // Sync UI controls from state (called after undo/redo/preset/open/edit)
  function syncUI() {
    const st = getState();
    st.comp = validateComposite(st.comp);
    const p = st.params, c = st.comp;

    // Presets active highlight
    for (const b of presetStrip.querySelectorAll('[data-cmp-preset]')) {
      b.setAttribute('aria-pressed', String(c.preset === b.dataset.cmpPreset));
    }
    // Selects
    controlsPane.querySelector('[data-cparam="subject"]').value = String(Math.round(p.subject || 0));
    controlsPane.querySelector('[data-ccomp="pass"]').value = c.pass;
    controlsPane.querySelector('[data-ccomp="backdrop"]').value = c.backdrop;

    // Param sliders
    const fmtMap = {
      light: v => `${Math.round(v)}°`,
      exposure: v => `${Number(v).toFixed(2)}×`,
      contrast: v => Number(v).toFixed(2),
      saturation: v => Number(v).toFixed(2),
      warmth: v => (v >= 0 ? '+' : '') + Number(v).toFixed(2),
      vignette: v => `${Math.round(v * 100)}%`,
      bloom: v => `${Math.round(v * 100)}%`
    };
    const setRangeFill = (inp) => {
      const min = Number(inp.min || 0), max = Number(inp.max || 1), val = Number(inp.value || 0);
      const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
      inp.style.setProperty('--p', `${pct.toFixed(1)}%`);
    };
    for (const wrap of controlsPane.querySelectorAll('[data-cs]')) {
      const k = wrap.dataset.cs, v = p[k] ?? 0;
      const inp = wrap.querySelector('input');
      inp.value = String(v);
      setRangeFill(inp);
      wrap.querySelector('output').textContent = (fmtMap[k] || (x => String(x)))(v);
    }

    // Comp sliders
    const cFmt = {
      keyElevation: v => `${Math.round(v)}°`,
      keyIntensity: v => Number(v).toFixed(1),
      rimIntensity: v => Number(v).toFixed(1),
      glareThreshold: v => Number(v).toFixed(2),
      glareSize: v => `${Math.round(v * 100)}%`,
      dofAmount: v => `${Math.round(v * 100)}%`,
      dofFocus: v => `${Number(v).toFixed(1)}m`,
      vignetteFeather: v => `${Math.round(v * 100)}%`,
      ca: v => `${Math.round(v * 100)}%`,
      grain: v => `${Math.round(v * 200)}%`
    };
    for (const wrap of controlsPane.querySelectorAll('[data-cc]')) {
      const k = wrap.dataset.cc, v = c[k] ?? 0;
      const inp = wrap.querySelector('input');
      inp.value = String(v);
      setRangeFill(inp);
      wrap.querySelector('output').textContent = (cFmt[k] || (x => String(x)))(v);
    }

    // Segmented toggles
    for (const btn of controlsPane.querySelectorAll('[data-ccomp-btn]')) {
      btn.setAttribute('aria-pressed', String(c[btn.dataset.ccompBtn] === btn.dataset.val));
    }

    // Color inputs
    controlsPane.querySelector('[data-ccol="color"]').value = st.color;
    controlsPane.querySelector('[data-ccol="secondary"]').value = st.secondary;
    controlsPane.querySelector('[data-ccol="background"]').value = st.background;
    controlsPane.querySelector('[data-ccomp-col="bgSecondary"]').value = c.bgSecondary;
    controlsPane.querySelector('[data-ccomp-col="glareTint"]').value = c.glareTint;

    // Color wheels
    for (const w of controlsPane.querySelectorAll('[data-wheel]')) {
      drawColorWheel(w, c[w.dataset.wheel] || [0, 0, 0]);
    }

    // Node graph live labels, mute states & Viewer badge
    const passNames = { combined: 'Combined', depth: 'Z-Depth', alpha: 'Alpha', normal: 'Normal', clay: 'Clay' };
    const nodeNames = { render: 'Render Layers', glare: 'Glare', grade: 'Color Balance', lens: 'Lens FX', composite: 'Composite' };
    const xformNames = { agx: 'AgX', aces: 'ACES', standard: 'sRGB' };
    const glareNames = { fog: 'Fog', streaks: 'Streaks', dual: 'Dual' };
    nodeBar.querySelector('[data-node-sub="render"]').textContent = passNames[c.pass] || 'Combined';
    nodeBar.querySelector('[data-node-sub="glare"]').textContent = c.glareMute ? 'MUTED' : `${glareNames[c.glareType]} · ${Math.round((p.bloom ?? 0) * 100)}%`;
    nodeBar.querySelector('[data-node-sub="grade"]').textContent = c.gradeMute ? 'MUTED' : `${xformNames[c.viewTransform]} · ${(p.exposure ?? 1).toFixed(1)}×`;
    nodeBar.querySelector('[data-node-sub="lens"]').textContent = c.lensMute ? 'MUTED' : `Vig ${Math.round((p.vignette ?? 0) * 100)}%`;

    for (const n of ['glare', 'grade', 'lens']) {
      const el = nodeBar.querySelector(`[data-node="${n}"]`);
      el.classList.toggle('is-muted', Boolean(c[n + 'Mute']));
      const mb = el.querySelector(`[data-mute="${n}"]`);
      mb.setAttribute('aria-pressed', String(Boolean(c[n + 'Mute'])));
    }
    for (const vb of nodeBar.querySelectorAll('[data-viewer-node]')) {
      vb.setAttribute('aria-pressed', String(c.viewerNode === vb.dataset.viewerNode));
    }
    nodeBar.querySelector('[data-cmp-viewer-name]').textContent = nodeNames[c.viewerNode] || 'Composite';

    // HUD pills & compare overlays
    const viewerPill = hud.querySelector('[data-cmp-viewer-pill]');
    const isPeeking = c.viewerNode !== 'composite';
    viewerPill.textContent = isPeeking
      ? `VIEWER: ${nodeNames[c.viewerNode].toUpperCase()} (PREVIEW)`
      : `COMPOSITE · ${xformNames[c.viewTransform]}`;
    viewerPill.classList.toggle('is-peek', isPeeking);
    hud.querySelector('[data-cmp-pass-pill]').textContent = (passNames[c.pass] || 'Combined').toUpperCase();

    const guideEl = hud.querySelector('[data-cmp-guide]');
    guideEl.hidden = c.guide === 'none';
    guideEl.dataset.mode = c.guide;

    const isWipe = c.compare === 'wipe';
    wipeHandle.hidden = !isWipe;
    wipeHandle.style.left = `${(c.wipe * 100).toFixed(2)}%`;
    const wLabels = hud.querySelector('[data-cmp-wipe-labels]');
    wLabels.hidden = !isWipe;
    hud.querySelector('[data-cmp-wipe-right]').textContent = isPeeking ? nodeNames[c.viewerNode].toUpperCase() : 'GRADED';

    controlsPane.querySelector('[data-cmp-quick-wipe]').setAttribute('aria-pressed', String(isWipe));
    controlsPane.querySelector('[data-cmp-quick-raw]').setAttribute('aria-pressed', String(c.compare === 'raw'));
  }

  // Lighting updater invoked on every rebuild
  function syncLights() {
    const st = getState();
    const c = validateComposite(st.comp);
    const angle = (st.params.light ?? 42) * Math.PI / 180;
    const elev = (c.keyElevation ?? 38) * Math.PI / 180;
    const dist = 9.5;
    sceneKit.light.position.set(
      Math.cos(angle) * Math.cos(elev) * dist,
      Math.max(1.2, Math.sin(elev) * dist),
      Math.sin(angle) * Math.cos(elev) * dist
    );
    sceneKit.light.intensity = c.keyIntensity ?? 2.8;
    rimLight.position.set(
      -Math.cos(angle) * 5.8,
      4.6,
      -Math.sin(angle) * 5.8
    );
    rimLight.intensity = c.rimIntensity ?? 1.7;
  }

  let frameCounter = 0;
  function renderFrame() {
    syncLights();
    const st = getState();
    const pass = st.comp?.pass || 'combined';
    shadowCatcher.visible = pass === 'combined' || pass === 'clay';
    const time = (performance.now() * 0.001) % 100;
    const needScope = showScope && ((frameCounter++ % 3) === 0 || st.comp?.grain < 0.01);
    const pixels = pipeline.render(sceneKit.scene, sceneKit.camera, st, time, { updateScope: needScope });
    shadowCatcher.visible = true;
    if (pixels) drawHistogram(scopeCanvas, pixels, scopeMeta);
  }

  function captureCompositeBlob(cb) {
    syncLights();
    const st = getState();
    // Always render the clean FINAL Composite output (no wipe line, no preview peek)
    pipeline.render(sceneKit.scene, sceneKit.camera, st, 0.123, { forceCompositeOutput: true, updateScope: false });
    sceneKit.renderer.domElement.toBlob(cb, 'image/png');
    // Immediately restore live interactive view on screen
    markDirty();
  }

  syncUI();

  return {
    render: renderFrame,
    syncUI,
    syncLights,
    captureBlob: captureCompositeBlob,
    dispose() {
      pipeline.dispose();
      shadowCatcher.geometry.dispose();
      shadowCatcher.material.dispose();
    }
  };
}
