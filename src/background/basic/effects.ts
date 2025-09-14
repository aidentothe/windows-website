import type { VantaEffectName } from '../../system/types';

type Loader = () => Promise<defaultExport>;
type defaultExport = (opts: any) => { setOptions?: (o: any) => void; resize?: () => void; destroy?: () => void };

export const VANTA_EFFECT_LOADERS: Record<VantaEffectName, Loader> = {
  waves: () => import('vanta/dist/vanta.waves.min').then(m => m.default),
  birds: () => import('vanta/dist/vanta.birds.min').then(m => m.default),
  cells: () => import('vanta/dist/vanta.cells.min').then(m => m.default),
  fog: () => import('vanta/dist/vanta.fog.min').then(m => m.default),
  globe: () => import('vanta/dist/vanta.globe.min').then(m => m.default),
  halo: () => import('vanta/dist/vanta.halo.min').then(m => m.default),
  net: () => import('vanta/dist/vanta.net.min').then(m => m.default),
  rings: () => import('vanta/dist/vanta.rings.min').then(m => m.default),
  topology: () => import('vanta/dist/vanta.topology.min').then(m => m.default),
  trunk: () => import('vanta/dist/vanta.trunk.min').then(m => m.default),
  clouds: () => import('vanta/dist/vanta.clouds.min').then(m => m.default),
  clouds2: () => import('vanta/dist/vanta.clouds2.min').then(m => m.default),
};
