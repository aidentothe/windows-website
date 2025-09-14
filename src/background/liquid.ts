import { Mesh, Program, Renderer, Triangle, Color } from 'ogl';
import type { BackgroundConfig } from '../system/types';

export type LiquidHandle = {
  destroy: () => void;
  resize: () => void;
} | null;

function hexToRgbFloat(input: string | number | undefined): [number, number, number] {
  if (typeof input === 'number') {
    const r = ((input >> 16) & 255) / 255;
    const g = ((input >> 8) & 255) / 255;
    const b = (input & 255) / 255;
    return [r, g, b];
  }
  if (!input) return [0.1, 0.1, 0.1];
  const hex = String(input).replace('#', '').trim();
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
  const num = parseInt(full, 16) >>> 0;
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return [r, g, b];
}

export async function createLiquid(el: HTMLElement, cfg: BackgroundConfig): Promise<LiquidHandle> {
  const opts = (cfg.options ?? {}) as any;

  const baseColor = Array.isArray(opts.baseColor) ? opts.baseColor as [number, number, number] : hexToRgbFloat(opts.baseColor ?? '#1a1a1a');
  const speed: number = opts.speed ?? 0.2;
  const amplitude: number = opts.amplitude ?? 0.3;
  const frequencyX: number = opts.frequencyX ?? 3;
  const frequencyY: number = opts.frequencyY ?? 3;
  const interactive: boolean = opts.interactive ?? true;
  // Performance-related knobs (sane defaults)
  const maxDpr: number = opts.maxDpr ?? 1.5; // lower pixel density than 2 for large canvases
  const dpr: number = Math.min(opts.dpr ?? (window.devicePixelRatio || 1), maxDpr);
  const fps: number = opts.fps ?? 30; // cap frame rate to reduce GPU load
  const warpIterations: number = Math.max(1, Math.floor(opts.warpIterations ?? 6)); // lower than 9 by default
  const aaSamples: number = Math.floor(opts.aaSamples ?? 1); // 1 (off) or 9 (heavy); default off

  const renderer = new Renderer({ antialias: true, dpr });
  const gl = renderer.gl;
  if (cfg.pixelated) {
    (gl.canvas.style as any).imageRendering = 'pixelated';
  }
  gl.clearColor(1, 1, 1, 1);

  const vertexShader = `
    attribute vec2 position;
    attribute vec2 uv;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  // Build fragment shader with tunable quality
  const fragmentShader = `
    precision highp float;
    uniform float uTime;
    uniform vec3 uResolution;
    uniform vec3 uBaseColor;
    uniform float uAmplitude;
    uniform float uFrequencyX;
    uniform float uFrequencyY;
    uniform vec2 uMouse;
    varying vec2 vUv;

    vec4 renderImage(vec2 uvCoord) {
        vec2 fragCoord = uvCoord * uResolution.xy;
        vec2 uv = (2.0 * fragCoord - uResolution.xy) / min(uResolution.x, uResolution.y);

        // Tunable warp iterations (was 9). Higher = more detail, slower.
        const int WARP_ITER = ${Math.max(1, Math.min(20, warpIterations))};
        for (int i = 1; i <= WARP_ITER; i++){
            float fi = float(i);
            uv.x += uAmplitude / fi * cos(fi * uFrequencyX * uv.y + uTime + uMouse.x * 3.14159);
            uv.y += uAmplitude / fi * cos(fi * uFrequencyY * uv.x + uTime + uMouse.y * 3.14159);
        }

        vec2 diff = (uvCoord - uMouse);
        float dist = length(diff);
        float falloff = exp(-dist * 20.0);
        float ripple = sin(10.0 * dist - uTime * 2.0) * 0.03;
        uv += (diff / (dist + 0.0001)) * ripple * falloff;

        vec3 color = uBaseColor / abs(sin(uTime - uv.y - uv.x));
        return vec4(color, 1.0);
    }

    void main() {
        // Configurable anti-aliasing samples; default to 1 (no supersampling)
        const int AA_SAMPLES = ${aaSamples >= 9 ? 9 : 1};
        if (AA_SAMPLES == 1) {
          gl_FragColor = renderImage(vUv);
          return;
        }
        // 3x3 grid when AA_SAMPLES == 9
        vec4 col = vec4(0.0);
        int samples = 0;
        for (int i = -1; i <= 1; i++){
            for (int j = -1; j <= 1; j++){
                vec2 offset = vec2(float(i), float(j)) * (1.0 / min(uResolution.x, uResolution.y));
                col += renderImage(vUv + offset);
                samples++;
            }
        }
        gl_FragColor = col / float(samples);
    }
  `;

  const geometry = new Triangle(gl);
  const program = new Program(gl, {
    vertex: vertexShader,
    fragment: fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uResolution: {
        value: new Color(gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height)
      },
      uBaseColor: { value: new Float32Array(baseColor) },
      uAmplitude: { value: amplitude },
      uFrequencyX: { value: frequencyX },
      uFrequencyY: { value: frequencyY },
      uMouse: { value: new Float32Array([0, 0]) }
    }
  });

  const mesh = new Mesh(gl, { geometry, program });

  // Track size without forcing layout on every mousemove
  let lastRect = el.getBoundingClientRect();
  function resize() {
    // Avoid reflow by using cached rect updated via ResizeObserver
    const rect = lastRect;
    const scale = 1;
    renderer.setSize(rect.width * scale, rect.height * scale);
    const resUniform = program.uniforms.uResolution.value as Color;
    (resUniform as any).r = gl.canvas.width;
    (resUniform as any).g = gl.canvas.height;
    (resUniform as any).b = gl.canvas.width / gl.canvas.height;
  }

  // Keep rect fresh with ResizeObserver (more precise than window resize)
  const ro = new ResizeObserver(entries => {
    const entry = entries[entries.length - 1];
    if (!entry) return;
    if (entry.contentRect) {
      lastRect = new DOMRect(
        entry.contentRect.x,
        entry.contentRect.y,
        entry.contentRect.width,
        entry.contentRect.height
      );
    } else {
      lastRect = el.getBoundingClientRect();
    }
    resize();
  });
  ro.observe(el);
  resize();

  function handleMouseMove(event: MouseEvent) {
    const rect = lastRect;
    const x = (event.clientX - rect.left) / rect.width;
    const y = 1 - (event.clientY - rect.top) / rect.height;
    const mouseUniform = program.uniforms.uMouse.value as Float32Array;
    mouseUniform[0] = x;
    mouseUniform[1] = y;
  }

  function handleTouchMove(event: TouchEvent) {
    if (event.touches.length > 0) {
      const touch = event.touches[0];
      const rect = lastRect;
      const x = (touch.clientX - rect.left) / rect.width;
      const y = 1 - (touch.clientY - rect.top) / rect.height;
      const mouseUniform = program.uniforms.uMouse.value as Float32Array;
      mouseUniform[0] = x;
      mouseUniform[1] = y;
    }
  }

  if (interactive) {
    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('touchmove', handleTouchMove);
  }

  let animationId = 0;
  let lastFrame = performance.now();
  const interval = fps > 0 ? (1000 / fps) : 0;
  let paused = false;
  const onVis = () => { paused = typeof document !== 'undefined' && document.hidden; };
  document.addEventListener('visibilitychange', onVis);
  onVis();

  function update(t: number) {
    animationId = requestAnimationFrame(update);
    if (paused) return;
    const now = t || performance.now();
    if (interval > 0 && (now - lastFrame) < interval) return; // FPS cap
    lastFrame = now;
    (program.uniforms.uTime as any).value = now * 0.001 * speed;
    renderer.render({ scene: mesh });
  }
  animationId = requestAnimationFrame(update);

  el.appendChild(gl.canvas);

  return {
    resize,
    destroy: () => {
      cancelAnimationFrame(animationId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      if (interactive) {
        el.removeEventListener('mousemove', handleMouseMove);
        el.removeEventListener('touchmove', handleTouchMove);
      }
      if (gl.canvas.parentElement) gl.canvas.parentElement.removeChild(gl.canvas);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}
