import type { BackgroundConfig } from '../../system/types';

export type BackgroundHandle = {
  destroy: () => void;
  resize: () => void;
  setOptions: (o: Record<string, unknown>) => void;
};

export type BackgroundProvider = {
  create: (el: HTMLElement, cfg: BackgroundConfig) => Promise<BackgroundHandle | null> | (BackgroundHandle | null);
};

