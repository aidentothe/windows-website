import React from 'react';
import ReactDOM from 'react-dom/client';
import type { BackgroundConfig } from '../../system/types';
import type { BackgroundHandle, BackgroundProvider } from '../providers/types';
import Dither from '../../components/visuals/Dither';

function render(el: HTMLElement, cfg: BackgroundConfig) {
  const opts = (cfg.options ?? {}) as any;
  const root = ReactDOM.createRoot(el);
  root.render(
    <div style={{ position: 'fixed', inset: 0 }}>
      <Dither
        waveColor={opts.waveColor ?? [0.5, 0.5, 0.5]}
        disableAnimation={opts.disableAnimation ?? false}
        enableMouseInteraction={opts.enableMouseInteraction ?? true}
        mouseRadius={opts.mouseRadius ?? 0.3}
        colorNum={opts.colorNum ?? 4}
        waveAmplitude={opts.waveAmplitude ?? 0.3}
        waveFrequency={opts.waveFrequency ?? 3}
        waveSpeed={opts.waveSpeed ?? 0.05}
        pixelSize={opts.pixelSize ?? 2}
      />
    </div>
  );
  return root;
}

export const DitherProvider: BackgroundProvider = {
  async create(el: HTMLElement, cfg: BackgroundConfig): Promise<BackgroundHandle | null> {
    let currentRoot = render(el, cfg);
    let currentConfig = cfg;
    
    return {
      destroy: () => {
        try {
          currentRoot.unmount();
        } catch (error) {
          console.warn('Error unmounting dither root:', error);
        }
      },
      resize: () => {},
      setOptions: (o) => {
        // Properly unmount the existing root before creating a new one
        try {
          currentRoot.unmount();
        } catch (error) {
          console.warn('Error unmounting dither root during setOptions:', error);
        }
        
        currentConfig = { ...currentConfig, options: { ...(currentConfig.options ?? {}), ...o } } as BackgroundConfig;
        currentRoot = render(el, currentConfig);
      },
    };
  },
};

