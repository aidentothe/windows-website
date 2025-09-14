import { useRef, useEffect, type CSSProperties } from 'react';
import { Renderer, Program, Mesh, Triangle } from 'ogl';

import './LiquidChrome.css';

export type LiquidChromeProps = {
  baseColor?: [number, number, number];
  speed?: number;
  amplitude?: number;
  frequencyX?: number;
  frequencyY?: number;
  interactive?: boolean;
  // Performance knobs (optional)
  dpr?: number;
  maxDpr?: number;
  fps?: number;
  warpIterations?: number; // default lower than 9
  aaSamples?: 1 | 9; // 1 (off) or 9 (3x3)
  style?: CSSProperties;
};

export default function LiquidChrome({
  baseColor = [0.1, 0.1, 0.1],
  speed = 0.2,
  amplitude = 0.3,
  frequencyX = 3,
  frequencyY = 3,
  interactive = true,
  dpr,
  maxDpr = 1.5,
  fps = 30,
  warpIterations = 6,
  aaSamples = 1,
  ...props
}: LiquidChromeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const renderer = new Renderer({
      antialias: true,
      dpr: Math.min(dpr ?? (window.devicePixelRatio || 1), maxDpr),
    });
    const gl = renderer.gl;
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

          const int WARP_ITER = ${Math.max(1, Math.min(20, Math.floor(warpIterations)))};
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
          const int AA_SAMPLES = ${aaSamples >= 9 ? 9 : 1};
          if (AA_SAMPLES == 1) {
            gl_FragColor = renderImage(vUv);
            return;
          }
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
          value: new Float32Array([gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height])
        },
        uBaseColor: { value: new Float32Array(baseColor) },
        uAmplitude: { value: amplitude },
        uFrequencyX: { value: frequencyX },
        uFrequencyY: { value: frequencyY },
        uMouse: { value: new Float32Array([0, 0]) }
      }
    });
    const mesh = new Mesh(gl, { geometry, program });

    let lastRect = container.getBoundingClientRect();
    function resize() {
      const rect = lastRect;
      const scale = 1;
      renderer.setSize(rect.width * scale, rect.height * scale);
      const resUniform = program.uniforms.uResolution.value as Float32Array;
      resUniform[0] = gl.canvas.width;
      resUniform[1] = gl.canvas.height;
      resUniform[2] = gl.canvas.width / gl.canvas.height;
    }
    const ro = new ResizeObserver(entries => {
      const entry = entries[entries.length - 1];
      if (entry?.contentRect) {
        lastRect = new DOMRect(
          entry.contentRect.x,
          entry.contentRect.y,
          entry.contentRect.width,
          entry.contentRect.height
        );
      } else {
        lastRect = container.getBoundingClientRect();
      }
      resize();
    });
    ro.observe(container);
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
      container.addEventListener('mousemove', handleMouseMove);
      container.addEventListener('touchmove', handleTouchMove);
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
      if (interval > 0 && (now - lastFrame) < interval) return;
      lastFrame = now;
      (program.uniforms.uTime as any).value = now * 0.001 * speed;
      renderer.render({ scene: mesh });
    }
    animationId = requestAnimationFrame(update);

    container.appendChild(gl.canvas);

    return () => {
      cancelAnimationFrame(animationId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      if (interactive) {
        container.removeEventListener('mousemove', handleMouseMove);
        container.removeEventListener('touchmove', handleTouchMove);
      }
      if (gl.canvas.parentElement) {
        gl.canvas.parentElement.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [baseColor, speed, amplitude, frequencyX, frequencyY, interactive, dpr, maxDpr, fps, warpIterations, aaSamples]);

  return <div ref={containerRef} className="liquidChrome-container" {...props} />;
}
