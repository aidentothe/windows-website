import * as THREE from 'three';
import { VANTA_EFFECT_LOADERS } from './effects';
import type { BackgroundConfig } from '../../system/types';
import type { BackgroundHandle } from '../providers/types';

export async function createVanta(el: HTMLElement, cfg: BackgroundConfig): Promise<BackgroundHandle | null> {
  const effect = cfg.effect ?? 'waves';
  const load = VANTA_EFFECT_LOADERS[effect];
  if (!load) return null;

  const init = await load();

  // Initialize during an idle period to avoid blocking initial interactions.
  await new Promise<void>((resolve) => {
    const cb = () => resolve();
    // Prefer requestIdleCallback if available; fallback to rAF
    if (typeof (globalThis as any).requestIdleCallback === 'function') {
      (globalThis as any).requestIdleCallback(cb, { timeout: 250 });
    } else {
      requestAnimationFrame(() => cb());
    }
  });

  // Cap devicePixelRatio during init/resize to reduce GPU cost on HiDPI displays.
  const withLowDPR = <T>(fn: () => T): T => {
    const prev = (window as any).devicePixelRatio;
    try {
      (window as any).devicePixelRatio = Math.min(1.0, prev || 1);
      return fn();
    } finally {
      (window as any).devicePixelRatio = prev;
    }
  };

  const instance = withLowDPR(() => init({ el, THREE, pixelated: (cfg as any).pixelated, ...cfg.options }));

  return {
    destroy: () => instance?.destroy?.(),
    resize: () => withLowDPR(() => instance?.resize?.()),
    setOptions: (o) => instance?.setOptions?.(o),
  };
}
