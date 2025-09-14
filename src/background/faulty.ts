import { Renderer, Program, Mesh, Color, Triangle } from 'ogl';
import type { BackgroundConfig } from '../system/types';

export type FaultyHandle = {
  destroy: () => void;
  resize: () => void;
  setOptions: (o: Record<string, unknown>) => void;
};

const vertexShader = `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShader = `
precision mediump float;

varying vec2 vUv;

uniform float iTime;
uniform vec3  iResolution;
uniform float uScale;

uniform vec2  uGridMul;
uniform float uDigitSize;
uniform float uScanlineIntensity;
uniform float uGlitchAmount;
uniform float uFlickerAmount;
uniform float uNoiseAmp;
uniform float uChromaticAberration;
uniform float uDither;
uniform float uCurvature;
uniform vec3  uTint;
uniform vec2  uMouse;
uniform float uMouseStrength;
uniform float uUseMouse;
uniform float uPageLoadProgress;
uniform float uUsePageLoadAnimation;
uniform float uBrightness;

float time;

float hash21(vec2 p){
  p = fract(p * 234.56);
  p += dot(p, p + 34.56);
  return fract(p.x * p.y);
}

float noise(vec2 p)
{
  return sin(p.x * 10.0) * sin(p.y * (3.0 + sin(time * 0.090909))) + 0.2; 
}

mat2 rotate(float angle)
{
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

float fbm(vec2 p)
{
  p *= 1.1;
  float f = 0.0;
  float amp = 0.5 * uNoiseAmp;
  
  mat2 modify0 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify0 * p * 2.0;
  amp *= 0.454545;
  
  mat2 modify1 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify1 * p * 2.0;
  amp *= 0.454545;
  
  mat2 modify2 = rotate(time * 0.08);
  f += amp * noise(p);
  
  return f;
}

float pattern(vec2 p, out vec2 q, out vec2 r) {
  vec2 offset1 = vec2(1.0);
  vec2 offset0 = vec2(0.0);
  mat2 rot01 = rotate(0.1 * time);
  mat2 rot1 = rotate(0.1);
  
  q = vec2(fbm(p + offset1), fbm(rot01 * p + offset1));
  r = vec2(fbm(rot1 * q + offset0), fbm(q + offset0));
  return fbm(p + r);
}

float digit(vec2 p){
    vec2 grid = uGridMul * 15.0;
    vec2 s = floor(p * grid) / grid;
    p = p * grid;
    vec2 q, r;
    float intensity = pattern(s * 0.1, q, r) * 1.3 - 0.03;
    
    if(uUseMouse > 0.5){
        vec2 mouseWorld = uMouse * uScale;
        float distToMouse = distance(s, mouseWorld);
        float mouseInfluence = exp(-distToMouse * 8.0) * uMouseStrength * 10.0;
        intensity += mouseInfluence;
        
        float ripple = sin(distToMouse * 20.0 - iTime * 5.0) * 0.1 * mouseInfluence;
        intensity += ripple;
    }
    
    if(uUsePageLoadAnimation > 0.5){
        float cellRandom = fract(sin(dot(s, vec2(12.9898, 78.233))) * 43758.5453);
        float cellDelay = cellRandom * 0.8;
        float cellProgress = clamp((uPageLoadProgress - cellDelay) / 0.2, 0.0, 1.0);
        
        float fadeAlpha = smoothstep(0.0, 1.0, cellProgress);
        intensity *= fadeAlpha;
    }
    
    p = fract(p);
    p *= uDigitSize;
    
    float px5 = p.x * 5.0;
    float py5 = (1.0 - p.y) * 5.0;
    float x = fract(px5);
    float y = fract(py5);
    
    float i = floor(py5) - 2.0;
    float j = floor(px5) - 2.0;
    float n = i * i + j * j;
    float f = n * 0.0625;
    
    float isOn = step(0.1, intensity - f);
    float brightness = isOn * (0.2 + y * 0.8) * (0.75 + x * 0.25);
    
    return step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0) * brightness;
}

float onOff(float a, float b, float c)
{
  return step(c, sin(iTime + a * cos(iTime * b))) * uFlickerAmount;
}

float displace(vec2 look)
{
    float y = look.y - mod(iTime * 0.25, 1.0);
    float window = 1.0 / (1.0 + 50.0 * y * y);
    return sin(look.y * 20.0 + iTime) * 0.0125 * onOff(4.0, 2.0, 0.8) * (1.0 + cos(iTime * 60.0)) * window;
}

vec3 getColor(vec2 p){
    
    float bar = step(mod(p.y + time * 20.0, 1.0), 0.2) * 0.4 + 1.0;
    bar *= uScanlineIntensity;
    
    float displacement = displace(p);
    p.x += displacement;

    if (uGlitchAmount != 1.0) {
      float extra = displacement * (uGlitchAmount - 1.0);
      p.x += extra;
    }

    float middle = digit(p);
    
    const float off = 0.002;
    float sum = digit(p + vec2(-off, -off)) + digit(p + vec2(0.0, -off)) + digit(p + vec2(off, -off)) +
                digit(p + vec2(-off, 0.0)) + digit(p + vec2(0.0, 0.0)) + digit(p + vec2(off, 0.0)) +
                digit(p + vec2(-off, off)) + digit(p + vec2(0.0, off)) + digit(p + vec2(off, off));
    
    vec3 baseColor = vec3(0.9) * middle + sum * 0.1 * vec3(1.0) * bar;
    return baseColor;
}

vec2 barrel(vec2 uv){
  vec2 c = uv * 2.0 - 1.0;
  float r2 = dot(c, c);
  c *= 1.0 + uCurvature * r2;
  return c * 0.5 + 0.5;
}

void main() {
    time = iTime * 0.333333;
    vec2 uv = vUv;

    if(uCurvature != 0.0){
      uv = barrel(uv);
    }
    
    vec2 p = uv * uScale;
    vec3 col = getColor(p);

    if(uChromaticAberration != 0.0){
      vec2 ca = vec2(uChromaticAberration) / iResolution.xy;
      col.r = getColor(p + ca).r;
      col.b = getColor(p - ca).b;
    }

    col *= uTint;
    col *= uBrightness;

    if(uDither > 0.0){
      float rnd = hash21(gl_FragCoord.xy);
      col += (rnd - 0.5) * (uDither * 0.003922);
    }

    gl_FragColor = vec4(col, 1.0);
}
`;

function hexToRgbFloat(input: string | number | undefined): [number, number, number] {
  if (typeof input === 'number') {
    const r = ((input >> 16) & 255) / 255;
    const g = ((input >> 8) & 255) / 255;
    const b = (input & 255) / 255;
    return [r, g, b];
  }
  const hex = (input ?? '#ffffff').toString().replace('#', '').trim();
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
  const num = parseInt(full, 16) >>> 0;
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return [r, g, b];
}

export async function createFaulty(el: HTMLElement, cfg: BackgroundConfig): Promise<FaultyHandle | null> {
  const opts = (cfg.options ?? {}) as any;

  // Options with sensible defaults
  let scale: number = opts.scale ?? 1.0;
  let gridMul: [number, number] = opts.gridMul ?? [2, 1];
  let digitSize: number = opts.digitSize ?? 1.5;
  let timeScale: number = opts.timeScale ?? 0.3;
  let pause: boolean = opts.pause ?? false;
  let scanlineIntensity: number = opts.scanlineIntensity ?? 0.3;
  let glitchAmount: number = opts.glitchAmount ?? 1;
  let flickerAmount: number = opts.flickerAmount ?? 1;
  let noiseAmp: number = opts.noiseAmp ?? 0;
  let chromaticAberration: number = opts.chromaticAberration ?? 0;
  let dither: number = typeof opts.dither === 'boolean' ? (opts.dither ? 1 : 0) : (opts.dither ?? 0);
  let curvature: number = opts.curvature ?? 0.2;
  let tint = opts.tint ?? '#ffffff';
  let mouseReact: boolean = opts.mouseReact ?? true;
  let mouseStrength: number = opts.mouseStrength ?? 0.2;
  let dpr: number = Math.min(opts.dpr ?? (window.devicePixelRatio || 1), 2);
  let pageLoadAnimation: boolean = opts.pageLoadAnimation ?? true;
  let brightness: number = opts.brightness ?? 1;

  const renderer = new Renderer({ dpr });
  const gl = renderer.gl;
  if (cfg.pixelated) {
    (gl.canvas.style as any).imageRendering = 'pixelated';
  }
  gl.clearColor(0, 0, 0, 1);

  const geometry = new Triangle(gl);

  const tintVec = hexToRgbFloat(tint);

  const program = new Program(gl, {
    vertex: vertexShader,
    fragment: fragmentShader,
    uniforms: {
      iTime: { value: 0 },
      iResolution: {
        value: new Color(gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height)
      },
      uScale: { value: scale },

      uGridMul: { value: new Float32Array(gridMul) },
      uDigitSize: { value: digitSize },
      uScanlineIntensity: { value: scanlineIntensity },
      uGlitchAmount: { value: glitchAmount },
      uFlickerAmount: { value: flickerAmount },
      uNoiseAmp: { value: noiseAmp },
      uChromaticAberration: { value: chromaticAberration },
      uDither: { value: dither },
      uCurvature: { value: curvature },
      uTint: { value: new Color(tintVec[0], tintVec[1], tintVec[2]) },
      uMouse: { value: new Float32Array([0.5, 0.5]) },
      uMouseStrength: { value: mouseStrength },
      uUseMouse: { value: mouseReact ? 1 : 0 },
      uPageLoadProgress: { value: pageLoadAnimation ? 0 : 1 },
      uUsePageLoadAnimation: { value: pageLoadAnimation ? 1 : 0 },
      uBrightness: { value: brightness },
    }
  });

  const mesh = new Mesh(gl, { geometry, program });

  function resize() {
    renderer.setSize(el.offsetWidth, el.offsetHeight);
    program.uniforms.iResolution.value = new Color(
      gl.canvas.width,
      gl.canvas.height,
      gl.canvas.width / gl.canvas.height
    );
  }

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(el);
  resize();

  el.appendChild(gl.canvas);

  let raf = 0;
  let frozenTime = 0;
  let loadAnimationStart = 0;
  let timeOffset = Math.random() * 100;
  let mouse = { x: 0.5, y: 0.5 };
  let smoothMouse = { x: 0.5, y: 0.5 };

  function onMouseMove(e: MouseEvent) {
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    mouse = { x, y };
  }

  if (mouseReact) el.addEventListener('mousemove', onMouseMove);

  const update = (t: number) => {
    raf = requestAnimationFrame(update);

    if (pageLoadAnimation && loadAnimationStart === 0) loadAnimationStart = t;

    if (!pause) {
      const elapsed = (t * 0.001 + timeOffset) * timeScale;
      program.uniforms.iTime.value = elapsed;
      frozenTime = elapsed;
    } else {
      program.uniforms.iTime.value = frozenTime;
    }

    if (pageLoadAnimation && loadAnimationStart > 0) {
      const animationDuration = 2000;
      const animationElapsed = t - loadAnimationStart;
      const progress = Math.min(animationElapsed / animationDuration, 1);
      program.uniforms.uPageLoadProgress.value = progress;
    }

    if (mouseReact) {
      const dampingFactor = 0.08;
      smoothMouse.x += (mouse.x - smoothMouse.x) * dampingFactor;
      smoothMouse.y += (mouse.y - smoothMouse.y) * dampingFactor;
      const mouseUniform = program.uniforms.uMouse.value as Float32Array;
      mouseUniform[0] = smoothMouse.x;
      mouseUniform[1] = smoothMouse.y;
    }

    renderer.render({ scene: mesh });
  };
  raf = requestAnimationFrame(update);

  return {
    destroy: () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      if (mouseReact) el.removeEventListener('mousemove', onMouseMove);
      if (gl.canvas.parentElement === el) el.removeChild(gl.canvas);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    resize,
    setOptions: (o) => {
      const next = { ...opts, ...o } as any;
      opts.scale = scale = next.scale ?? scale;
      opts.gridMul = gridMul = next.gridMul ?? gridMul;
      opts.digitSize = digitSize = next.digitSize ?? digitSize;
      opts.timeScale = timeScale = next.timeScale ?? timeScale;
      opts.pause = pause = next.pause ?? pause;
      opts.scanlineIntensity = scanlineIntensity = next.scanlineIntensity ?? scanlineIntensity;
      opts.glitchAmount = glitchAmount = next.glitchAmount ?? glitchAmount;
      opts.flickerAmount = flickerAmount = next.flickerAmount ?? flickerAmount;
      opts.noiseAmp = noiseAmp = next.noiseAmp ?? noiseAmp;
      opts.chromaticAberration = chromaticAberration = next.chromaticAberration ?? chromaticAberration;
      opts.dither = dither = typeof next.dither === 'boolean' ? (next.dither ? 1 : 0) : (next.dither ?? dither);
      opts.curvature = curvature = next.curvature ?? curvature;
      opts.tint = tint = next.tint ?? tint;
      opts.mouseReact = mouseReact = next.mouseReact ?? mouseReact;
      opts.mouseStrength = mouseStrength = next.mouseStrength ?? mouseStrength;
      opts.pageLoadAnimation = pageLoadAnimation = next.pageLoadAnimation ?? pageLoadAnimation;
      opts.brightness = brightness = next.brightness ?? brightness;

      program.uniforms.uScale.value = scale;
      (program.uniforms.uGridMul.value as Float32Array)[0] = gridMul[0];
      (program.uniforms.uGridMul.value as Float32Array)[1] = gridMul[1];
      program.uniforms.uDigitSize.value = digitSize;
      program.uniforms.uScanlineIntensity.value = scanlineIntensity;
      program.uniforms.uGlitchAmount.value = glitchAmount;
      program.uniforms.uFlickerAmount.value = flickerAmount;
      program.uniforms.uNoiseAmp.value = noiseAmp;
      program.uniforms.uChromaticAberration.value = chromaticAberration;
      program.uniforms.uDither.value = dither;
      program.uniforms.uCurvature.value = curvature;
      const tv = hexToRgbFloat(tint);
      program.uniforms.uTint.value = new Color(tv[0], tv[1], tv[2]);
      program.uniforms.uMouseStrength.value = mouseStrength;
      program.uniforms.uUseMouse.value = mouseReact ? 1 : 0;
      program.uniforms.uUsePageLoadAnimation.value = pageLoadAnimation ? 1 : 0;
      program.uniforms.uBrightness.value = brightness;
    }
  };
}

