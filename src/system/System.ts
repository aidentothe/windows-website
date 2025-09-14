import { SystemConfig } from './types';

const STORAGE_KEY = 'system/settings/v1';

type Listener = (cfg: SystemConfig) => void;

export class SystemSettings extends EventTarget {
  private cfg: SystemConfig;

  constructor(initial?: Partial<SystemConfig>) {
    super();
    const saved = this.load();
    const base = {
      background: {
        provider: 'none',
        enabled: false,
      },
      shadcn: {
        enabled: false,
        theme: { radius: 0.5, primary: '#0ea5e9', accent: '#22c55e' },
        components: {},
      },
    } as SystemConfig;
    const mergedBackground = {
      ...base.background,
      ...(saved?.background ?? {}),
      ...(initial?.background ?? {}),
    };
    const mergedShadcn = {
      ...base.shadcn,
      ...(saved?.shadcn ?? {}),
      ...(initial?.shadcn ?? {}),
    };
    this.cfg = ({
      ...base,
      ...(saved ?? {}),
      ...(initial ?? {}),
      background: mergedBackground,
      shadcn: mergedShadcn,
    }) as SystemConfig;
  }

  get(): SystemConfig {
    return this.cfg;
  }

  set(next: Partial<SystemConfig>) {
    const prev = this.cfg;
    this.cfg = {
      ...prev,
      ...next,
      background: { ...prev.background, ...next.background },
      shadcn: { ...prev.shadcn, ...next.shadcn },
    };
    this.dispatchEvent(new Event('change'));
    if (next.background !== undefined) this.dispatchEvent(new Event('change:background'));
    if (next.shadcn !== undefined) this.dispatchEvent(new Event('change:shadcn'));
    this.save();
  }

  on(event: string, fn: Listener) {
    const handler = () => fn(this.cfg);
    this.addEventListener(event, handler);
    return () => this.removeEventListener(event, handler);
  }

  private save() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cfg));
    } catch {}
  }

  private load(): Partial<SystemConfig> | undefined {
    try {
      if (typeof localStorage === 'undefined') return undefined;
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : undefined;
    } catch {
      return undefined;
    }
  }
}

export const System = new SystemSettings();

declare global {
  interface Window { System: SystemSettings }
}

if (typeof window !== 'undefined') {
  // @ts-ignore
  window.System = System;
}
