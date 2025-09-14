import { useRef, useEffect, useState } from 'react';
import './MagnetLines.css';

export type MagnetLinesProps = {
  rows?: number;
  columns?: number;
  containerSize?: string;
  lineColor?: string;
  lineWidth?: string;
  lineHeight?: string;
  baseAngle?: number;
  size?: 'sm' | 'md' | 'lg';
  fadeOnIdle?: boolean;
  fullPage?: boolean;
  cellSize?: number; // approximate spacing in px when fullPage
  className?: string;
  style?: React.CSSProperties;
};

export default function MagnetLines({
  rows = 9,
  columns = 9,
  containerSize = '70vmin',
  lineColor = '#efefef',
  lineWidth = '0.5vmin',
  lineHeight = '4vmin',
  baseAngle = -8,
  size = 'sm',
  fadeOnIdle = true,
  fullPage = false,
  cellSize = 84,
  className = '',
  style = {},
}: MagnetLinesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [grid, setGrid] = useState<{ rows: number; columns: number }>({ rows, columns });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const compute = () => {
      if (!fullPage) {
        setGrid({ rows, columns });
        return;
      }
      const rect = el.getBoundingClientRect();
      const cols = Math.max(3, Math.round(rect.width / cellSize));
      const rws = Math.max(3, Math.round(rect.height / cellSize));
      setGrid({ rows: rws, columns: cols });
    };
    compute();
    const onResize = () => compute();
    window.addEventListener('resize', onResize);
    let ro: ResizeObserver | null = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(compute);
      ro.observe(el);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [fullPage, rows, columns, cellSize]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const items = container.querySelectorAll('span');

    const onPointerMove = (pointer: { x: number; y: number }) => {
      items.forEach((item) => {
        const rect = item.getBoundingClientRect();
        const centerX = rect.x + rect.width / 2;
        const centerY = rect.y + rect.height / 2;

        const b = pointer.x - centerX;
        const a = pointer.y - centerY;
        const c = Math.sqrt(a * a + b * b) || 1;
        const r = ((Math.acos(b / c) * 180) / Math.PI) * (pointer.y > centerY ? 1 : -1);

        (item as HTMLElement).style.setProperty('--rotate', `${r}deg`);
      });
    };

    const prefersReduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const handleMove = (ev: PointerEvent | MouseEvent) => {
      if (prefersReduce) return;
      if (fadeOnIdle) container.classList.remove('idle');
      onPointerMove({ x: ev.clientX, y: ev.clientY });
      if (fadeOnIdle) {
        clearTimeout((container as any)._idleTimer);
        (container as any)._idleTimer = setTimeout(() => container.classList.add('idle'), 1800);
      }
    };
    window.addEventListener('pointermove', handleMove);

    if (items.length) {
      const middleIndex = Math.floor(items.length / 2);
      const rect = (items[middleIndex] as HTMLElement).getBoundingClientRect();
      onPointerMove({ x: rect.x, y: rect.y });
    }

    return () => {
      window.removeEventListener('pointermove', handleMove);
      clearTimeout((container as any)._idleTimer);
    };
  }, []);

  const total = grid.rows * grid.columns;

  // Size presets (used only if specific lineWidth/lineHeight not overridden)
  const sizeDefaults = {
    sm: { w: '0.45vmin', h: '3.6vmin' },
    md: { w: '0.6vmin', h: '5vmin' },
    lg: { w: '0.8vmin', h: '6.5vmin' },
  } as const;
  const w = lineWidth || sizeDefaults[size].w;
  const h = lineHeight || sizeDefaults[size].h;

  const spans = Array.from({ length: total }, (_, i) => (
    <span
      key={i}
      style={{
        // @ts-expect-error -- CSS var for transform
        '--rotate': `${baseAngle}deg`,
        backgroundColor: lineColor,
        width: w,
        height: h,
        opacity: 0.5,
      }}
    />
  ));

  return (
    <div
      ref={containerRef}
      className={`magnetLines-container ${className}`}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${grid.columns}, 1fr)`,
        gridTemplateRows: `repeat(${grid.rows}, 1fr)`,
        width: fullPage ? '100%' : containerSize,
        height: fullPage ? '100%' : containerSize,
        ...style,
      }}
      aria-hidden
    >
      {spans}
    </div>
  );
}
