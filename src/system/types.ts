export type VantaEffectName =
  | 'waves'
  | 'birds'
  | 'cells'
  | 'fog'
  | 'globe'
  | 'halo'
  | 'net'
  | 'rings'
  | 'topology'
  | 'trunk'
  | 'clouds'
  | 'clouds2';

export type BackgroundConfig = {
  provider: 'vanta' | 'faulty' | 'dither' | 'liquid' | 'none';
  effect?: VantaEffectName;
  options?: Record<string, unknown>;
  enabled: boolean;
  pixelated?: boolean;
};

export type SystemConfig = {
  background: BackgroundConfig;
  shadcn: ShadcnConfig;
};

export type SystemEventName = `change:${keyof SystemConfig}` | 'change';

export type ShadcnTheme = {
  radius?: number; // 0..1 suggested
  primary?: string; // hex color e.g. #0ea5e9
  accent?: string;  // hex color e.g. #22c55e
};

export type ShadcnConfig = {
  enabled: boolean;
  theme?: ShadcnTheme;
  components?: Record<string, unknown>; // arbitrary per-component overrides
};
