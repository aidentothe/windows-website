import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import VantaBackground from './components/VantaBackground';
import PlainBackground from './components/PlainBackground';
import BackgroundOrnaments from './components/BackgroundOrnaments';
import { System } from './system/System';
import { backgroundPresets } from './config/backgrounds';

// Enable React Scan in development to highlight unnecessary renders
if (import.meta.env.DEV) {
  // Lazy-load to avoid bundling in production
  import('react-scan').then(({ scan }) => {
    try {
      scan({ enabled: true });
    } catch (err) {
      // no-op: react-scan is optional and dev-only
      console.warn('[react-scan] failed to initialize', err);
    }
  });
}

// Initialize default system config (first run only)
const initialCfg = System.get();
if (initialCfg.background.provider === 'none' && !initialCfg.background.enabled) {
  System.set({ background: backgroundPresets['cool.reactbitsDither'] });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <VantaBackground />
    <PlainBackground />
    <BackgroundOrnaments />
    <App />
  </React.StrictMode>
);
