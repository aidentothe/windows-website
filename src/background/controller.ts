import { System } from '../system/System';
import type { BackgroundConfig } from '../system/types';
import type { BackgroundHandle, BackgroundProvider } from './providers/types';
import { createVanta } from './basic/vanta';
import { DitherProvider } from './cool/dither';
import { createFaulty } from './faulty';
import { createLiquid } from './liquid';

const PROVIDERS: Record<string, BackgroundProvider> = {
  vanta: { create: createVanta },
  dither: DitherProvider,
  faulty: {
    // Faulty shader supports live option updates via setOptions
    create: async (el, cfg) => {
      const h = await createFaulty(el, cfg);
      return (h as unknown) as BackgroundHandle | null;
    },
  },
  liquid: {
    create: async (el, cfg) => {
      const h = await createLiquid(el, cfg);
      if (!h) return null;
      // Liquid currently doesn't expose dynamic uniforms setter; keep no-op
      return {
        destroy: h.destroy,
        resize: h.resize,
        setOptions: () => {},
      } satisfies BackgroundHandle;
    },
  },
};

export class BackgroundController {
  private root: HTMLElement;
  private handle: (BackgroundHandle | null) = null;
  private stopListening?: () => void;
  private onResize?: () => void;
  private onViewportResize?: () => void;
  private resizeRaf: number | null = null;
  private lastCfg?: BackgroundConfig;
  private ro?: ResizeObserver;
  private dprTimer?: number;
  private lastDpr?: number;

  constructor(root: HTMLElement) {
    this.root = root;
    this.apply(System.get().background);
    this.stopListening = System.on('change:background', () => this.apply(System.get().background));
    // Throttle resize events to animation frames; Vanta's resize can be heavy
    const doResize = () => {
      if (this.resizeRaf != null) return;
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = null;
        this.handle?.resize?.();
      });
    };
    this.onResize = doResize;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', doResize);
    // iOS Safari URL bar expands/collapses without firing window.resize.
    if (window.visualViewport) {
      this.onViewportResize = () => doResize();
      window.visualViewport.addEventListener('resize', this.onViewportResize);
      window.visualViewport.addEventListener('scroll', this.onViewportResize, { passive: true });
    }
    // React to container size changes (desktop window resizes, CSS changes)
    if ('ResizeObserver' in window) {
      this.ro = new ResizeObserver(() => doResize());
      this.ro.observe(this.root);
    }
    // Detect devicePixelRatio changes (Mac display scaling / zoom)
    this.lastDpr = window.devicePixelRatio || 1;
    this.dprTimer = window.setInterval(() => {
      const cur = window.devicePixelRatio || 1;
      if (cur !== this.lastDpr) {
        this.lastDpr = cur;
        doResize();
      }
    }, 750);
    // Kick a couple of delayed resizes to settle after mount/assets load
    setTimeout(doResize, 50);
    setTimeout(doResize, 400);
  }

  private async apply(cfg: BackgroundConfig) {
    // If disabled or plain CSS, tear down any effect and bail.
    if (!cfg.enabled || cfg.provider === 'none') {
      this.handle?.destroy?.();
      this.handle = null;
      this.lastCfg = cfg;
      return;
    }

    // If we already have a handle and the provider/effect are unchanged,
    // prefer updating options in-place to avoid expensive re-inits.
    const canUpdateInPlace =
      this.handle &&
      this.lastCfg &&
      this.lastCfg.provider === cfg.provider &&
      (this.lastCfg.effect ?? 'waves') === (cfg.effect ?? 'waves');

    if (canUpdateInPlace) {
      try {
        this.handle!.setOptions?.(cfg.options ?? {});
        this.lastCfg = cfg;
        return;
      } catch {
        // Fallback to full re-create if provider doesn't support live updates
      }
    }

    // Else fully recreate the effect
    try {
      this.handle?.destroy?.();
    } catch (error) {
      console.warn('Error destroying background handle:', error);
    }
    this.handle = null;
    
    const provider = PROVIDERS[cfg.provider];
    if (!provider) return;
    
    try {
      this.handle = await provider.create(this.root, cfg);
      this.lastCfg = cfg;
    } catch (error) {
      console.error('Error creating background provider:', error);
      this.handle = null;
    }
  }

  destroy() {
    this.stopListening?.();
    try {
      this.handle?.destroy?.();
    } catch (error) {
      console.warn('Error destroying background handle in controller destroy:', error);
    }
    this.handle = null;
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize || (() => {}));
    if (this.onViewportResize && window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this.onViewportResize);
      window.visualViewport.removeEventListener('scroll', this.onViewportResize);
    }
    try { this.ro?.disconnect(); } catch {}
    if (this.dprTimer) window.clearInterval(this.dprTimer);
    if (this.resizeRaf != null) cancelAnimationFrame(this.resizeRaf);
  }
}
