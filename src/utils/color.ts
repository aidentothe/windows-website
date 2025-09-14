// Lightweight color parsing + complementary color helpers

export type RGB = { r: number; g: number; b: number };

const clamp = (v: number, min = 0, max = 255) => Math.min(max, Math.max(min, v));

export function hexToRgb(hex: string): RGB | null {
  const m = hex.trim().toLowerCase().match(/^#([\da-f]{3}|[\da-f]{6})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const num = parseInt(h, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbStrToRgb(rgb: string): RGB | null {
  const m = rgb.match(/rgba?\(([^)]+)\)/i);
  if (!m) return null;
  const [r, g, b] = m[1]
    .split(',')
    .slice(0, 3)
    .map((v) => clamp(parseFloat(v)));
  if ([r, g, b].some((x) => Number.isNaN(x))) return null;
  return { r, g, b };
}

export function parseFirstColor(input: string): string | null {
  if (!input) return null;
  // Try hex first
  const hex = input.match(/#[0-9a-fA-F]{3,6}/);
  if (hex) return hex[0];
  // Try rgb/rgba
  const rgb = input.match(/rgba?\([^\)]+\)/i);
  if (rgb) return rgb[0];
  return null;
}

export function extractAllColors(input: string): string[] {
  if (!input) return [];
  const hexes = input.match(/#[0-9a-fA-F]{3,6}/g) ?? [];
  const rgbs = input.match(/rgba?\([^\)]+\)/gi) ?? [];
  return [...hexes, ...rgbs];
}

export function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hue2rgb(p: number, q: number, t: number) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  h = ((h % 360) + 360) % 360; // normalize
  s /= 100; l /= 100;
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h / 360 + 1 / 3);
    g = hue2rgb(p, q, h / 360);
    b = hue2rgb(p, q, h / 360 - 1 / 3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

export function rgbToHex({ r, g, b }: RGB): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function parseCssColor(input: string): RGB | null {
  input = input.trim();
  if (input.startsWith('#')) return hexToRgb(input);
  if (input.startsWith('rgb')) return rgbStrToRgb(input);
  return null;
}

export function relativeLuminance({ r, g, b }: RGB): number {
  const f = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const R = f(r), G = f(g), B = f(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function contrastRatio(a: RGB, b: RGB): number {
  const L1 = relativeLuminance(a);
  const L2 = relativeLuminance(b);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Compute a complementary line color suited for subtle overlays on top of the given bg
export function complementaryLineColor(bg: string, opts?: { contrastBoost?: number; lightnessClamp?: [number, number] }): string {
  const { contrastBoost = 6, lightnessClamp = [25, 85] } = opts || {};
  const rgb = parseCssColor(bg);
  if (!rgb) return '#ffffffa6'.slice(0, 7); // fallback hex
  let { h, s, l } = rgbToHsl(rgb);
  h = (h + 180) % 360; // complementary hue
  s = Math.min(60, s + 10);
  l = Math.min(lightnessClamp[1], Math.max(lightnessClamp[0], l + (l > 50 ? -contrastBoost : contrastBoost)));
  let out = hslToRgb(h, s, l);
  // Ensure minimum contrast ~3:1 vs base
  if (contrastRatio(out, rgb) < 3) {
    l = l > 50 ? Math.max(lightnessClamp[0], l - 12) : Math.min(lightnessClamp[1], l + 12);
    out = hslToRgb(h, s, l);
  }
  return rgbToHex(out);
}

// Try to infer a base color from the page background (solid or gradient)
export function detectPageBaseColor(): string | null {
  if (typeof window === 'undefined') return null;
  const cs = getComputedStyle(document.body);
  const bgImg = cs.backgroundImage || cs.background;
  const colors = extractAllColors(bgImg);
  if (colors.length >= 2) {
    // Average first two colors as a rough gradient midpoint
    const a = parseCssColor(colors[0]);
    const b = parseCssColor(colors[1]);
    if (a && b) {
      const avg: RGB = { r: Math.round((a.r + b.r) / 2), g: Math.round((a.g + b.g) / 2), b: Math.round((a.b + b.b) / 2) };
      return rgbToHex(avg);
    }
  }
  const first = parseFirstColor(bgImg);
  if (first) return first;
  const bg = cs.backgroundColor;
  const fallback = parseFirstColor(bg);
  return fallback;
}
