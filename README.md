# 98.css Hello, world! (React + TypeScript + Vite)

A tiny Windows‑98‑style “Hello, world!” app using React, TypeScript, and Vite.

## Prerequisites

- Node.js 18+ (or 20+) and npm

## Install & run

```bash
npm install
npm run dev
# open the URL Vite prints (usually http://localhost:5173)
```

## Build for production

```bash
npm run build
npm run preview # serve the built app locally
```

## Styling (98.css)

- 98.css is loaded via CDN in `index.html` for simplicity:
  `<link rel="stylesheet" href="https://unpkg.com/98.css" />`
- If you prefer npm instead of a CDN:
  1) `npm i 98.css`
  2) Replace the `<link>` with: `<link rel="stylesheet" href="/node_modules/98.css/dist/98.css">`
     or import it in code: `import '98.css/dist/98.css'` (in `src/main.tsx`).

## Customize

- Edit `src/App.tsx` to add more Win98 controls (buttons, checkboxes, tabs, table view, etc.).
- Adjust `src/index.css` for page layout while keeping the authentic look.

## Backgrounds (Vanta, Dither) + System Settings

- Global system settings live at `window.System` (typed `SystemSettings`).
- Backgrounds are modular via a simple config object.
- Presets live in `src/config/backgrounds.ts`.
- Providers supported: `vanta`, `dither`, or `none` (plain CSS solid/gradient backgrounds).

Quick switch in code:

```ts
import { System } from './system/System';
import { backgroundPresets } from './config/backgrounds';

System.set({ background: backgroundPresets['matrix.net'] });
```

Add your own preset by appending to `backgroundPresets`:

```ts
export const backgroundPresets = {
  'my.birds': {
    provider: 'vanta',
    enabled: true,
    effect: 'birds',
    options: { color: 0xff8844, backgroundColor: 0x101018 }
  }
};
```

Notes:
- Effects are lazy-loaded. THREE is bundled and provided to Vanta internally.
- Settings persist to `localStorage` across reloads.
- The `<VantaBackground />` component mounts a full-screen container; windows render above it.
- A UI is available under the "System Settings" window to toggle provider, pick effect, tweak options, and apply presets.

### Plain backgrounds (solid/gradient)

- Use presets under `plain.*` (e.g. `plain.solidTeal`, `plain.gradientSunset`).
- A `PlainBackground` helper sets `document.body.style.background` to the preset’s `options.css`.

### Subtle ornaments (Magnet Lines)

- A minimal “magnet lines” overlay appears only for plain CSS backgrounds (not for Vanta/Dither).
- Color auto-picks a complementary tone from the page background with basic contrast guard.
- Component: `src/components/visuals/MagnetLines.tsx` (CSS in the same folder).
- Wrapper: `src/components/BackgroundOrnaments.tsx` handles conditional rendering + color.

Usage:

```tsx
import MagnetLines from './components/visuals/MagnetLines';

<MagnetLines
  size="sm"
  rows={9}
  columns={9}
  containerSize="56vmin"
  lineColor="#efefef"
  baseAngle={-6}
  style={{ margin: 'auto' }}
/>
```

### Cubes (reactbits-inspired)

- Component: `src/components/visuals/Cubes.tsx` (CSS in the same folder).
- Props: `gridSize`, `maxAngle`, `radius`, `borderStyle`, `faceColor`, `rippleColor`, `rippleSpeed`, `autoAnimate`, `rippleOnClick`, etc.

Usage:

```tsx
import Cubes from './components/visuals/Cubes';

<div style={{ height: 360, position: 'relative' }}>
  <Cubes gridSize={8} maxAngle={60} radius={4} borderStyle="2px dashed #5227FF" faceColor="#1a1a2e" rippleColor="#ff6b6b" rippleSpeed={1.5} />
</div>
```

## Advanced Editors (Settings window)

- Vanta JSON editor: edit raw `background.options` as JSON. Apply/Reset buttons included.
- shadcn/ui JSON editor: edit raw `System.shadcn` configuration for future integration.
- shadcn theme controls: quick pickers for `primary`, `accent`, and `radius` (preview-only; not wired to this Win98 UI).

## Draggable Windows

- Reusable component at `src/components/Window98.tsx`:
  - Props: `id`, `title`, `initial={{x,y}}`, `width`, `zIndex`, `active`, `onFocus(id)`, `onRequestFront(id)`, `onClose(id)`, `status`, `showMinimize`, `showMaximize`, `showHelp`.
  - Drag by the title bar; supports minimize and maximize; brings itself to front on focus.
  - Use within a relatively positioned container (see `.desktop` in `src/index.css`).

## Dock + Clock

- Bottom dock lives in `src/components/Dock98.tsx`.
- Start menu: `src/components/StartMenu98.tsx` — toggled from the left “Start” button.
  - You can customize the list by passing `items` from `App.tsx`.
- System tray: `src/components/SystemTray98.tsx` — shows quick icons + the clock.
  - The clock (`src/components/Clock98.tsx`) uses the browser’s locale and time zone (or pass a specific `timeZone`).
  - Updates every second (or minute if you pass `showSeconds={false}`) and reacts to time zone changes.

### Start Menu actions (demo)

- Components, Explorer, System Settings, Profile, About 98.css — opens or focuses the corresponding window.
- Show Desktop — minimizes all open windows.
- Restore All — restores all minimized windows.
- Shut Down… — placeholder alert in this demo.
