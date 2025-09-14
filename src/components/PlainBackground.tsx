import { useEffect, useState } from 'react';
import { System } from '../system/System';
import type { BackgroundConfig } from '../system/types';

export default function PlainBackground() {
  const [cfg, setCfg] = useState<BackgroundConfig>(System.get().background);

  useEffect(() => System.on('change:background', (sys) => setCfg(sys.background)), []);

  useEffect(() => {
    if (!cfg.enabled || cfg.provider !== 'none') return;
    const css = String((cfg.options as any)?.css || '');
    const prev = document.body.style.background;
    if (css) document.body.style.background = css;
    return () => {
      document.body.style.background = prev;
    };
  }, [cfg]);

  return null;
}

