import { useEffect, useMemo, useState } from 'react';
import MagnetLines from './visuals/MagnetLines';
import { System } from '../system/System';
import type { BackgroundConfig } from '../system/types';
import { complementaryLineColor, detectPageBaseColor } from '../utils/color';

export default function BackgroundOrnaments() {
  const [cfg, setCfg] = useState<BackgroundConfig>(System.get().background);
  const [cell, setCell] = useState<number>(() => (typeof window !== 'undefined' ? (window.innerWidth <= 640 ? 64 : window.innerWidth <= 1024 ? 84 : 96) : 96));
  const [lineColor, setLineColor] = useState<string>(() => {
    const base = detectPageBaseColor();
    return complementaryLineColor(base || '#0aa');
  });

  useEffect(() => {
    return System.on('change:background', (sys) => {
      setCfg(sys.background);
      const base = detectPageBaseColor();
      if (base) setLineColor(complementaryLineColor(base));
    });
  }, []);

  // Scale ornament density based on viewport size
  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setCell(w <= 480 ? 56 : w <= 640 ? 64 : w <= 1024 ? 84 : 104);
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, []);

  const showMagnet = useMemo(
    () => cfg.enabled && cfg.provider === 'none',
    [cfg]
  );

  if (!showMagnet) return null;
  return (
    <div id="ornaments" aria-hidden>
      <MagnetLines
        size="sm"
        fullPage
        cellSize={cell}
        lineColor={lineColor}
        lineWidth="0.45vmin"
        lineHeight="3.6vmin"
        baseAngle={-6}
        // Subtle overlay
        style={{ opacity: 0.55 }}
      />
    </div>
  );
}
