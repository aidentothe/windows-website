import { CSSProperties, PropsWithChildren, useEffect, useMemo, useRef, useState } from 'react';

export type Window98Props = PropsWithChildren<{
  id: string;
  title: string;
  initial: { x: number; y: number };
  width?: number | string;
  zIndex?: number;
  active?: boolean;
  onFocus?: (id: string) => void;
  onRequestFront?: (id: string) => void;
  onClose?: (id: string) => void;
  onMinimizeChange?: (id: string, minimized: boolean) => void;
  status?: React.ReactNode;
  showMinimize?: boolean;
  showMaximize?: boolean;
  showHelp?: boolean;
  minimized?: boolean; // controlled minimized
}>; 

type Pos = { x: number; y: number };

export default function Window98(props: Window98Props) {
  const {
    id,
    title,
    initial,
    width = 360,
    zIndex = 1,
    active = true,
    onFocus,
    onRequestFront,
    onClose,
    onMinimizeChange,
    status,
    showMinimize = true,
    showMaximize = true,
    showHelp = false,
    minimized: minimizedProp,
    children,
  } = props;

  const rootRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Pos>(initial);
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState<Pos>({ x: 0, y: 0 });
  const [maximized, setMaximized] = useState(false);
  const [minimizedState, setMinimizedState] = useState(false);
  const minimized = minimizedProp ?? minimizedState;
  const prevBeforeMax = useRef<{ pos: Pos; width: CSSProperties['width'] } | null>(null);

  // Clamp within the viewport (desktop container)
  const clampToViewport = (x: number, y: number) => {
    const el = rootRef.current;
    const parent = el?.offsetParent as HTMLElement | null;
    if (!el || !parent) return { x, y };
    const maxX = Math.max(0, parent.clientWidth - el.offsetWidth);
    const maxY = Math.max(0, parent.clientHeight - el.offsetHeight);
    return { x: Math.min(Math.max(0, x), maxX), y: Math.min(Math.max(0, y), maxY) };
  };

  // Start drag on title bar
  const onPointerDownTitle = (e: React.PointerEvent) => {
    if (maximized) return; // don't drag maximized
    const el = rootRef.current;
    if (!el) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const rect = el.getBoundingClientRect();
    setOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setDragging(true);
    onFocus?.(id);
    onRequestFront?.(id);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const parent = rootRef.current?.offsetParent as HTMLElement | null;
    if (!parent) return;
    const parentRect = parent.getBoundingClientRect();
    const x = e.clientX - parentRect.left - offset.x;
    const y = e.clientY - parentRect.top - offset.y;
    setPos(clampToViewport(x, y));
  };

  const onPointerUp = () => setDragging(false);

  useEffect(() => {
    if (!dragging) return;
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp, { once: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [dragging]);

  const toggleMaximize = () => {
    const el = rootRef.current;
    const parent = el?.offsetParent as HTMLElement | null;
    if (!el || !parent) return;
    if (!maximized) {
      prevBeforeMax.current = { pos, width };
      setPos({ x: 8, y: 8 });
    } else if (prevBeforeMax.current) {
      setPos(prevBeforeMax.current.pos);
    }
    setMaximized((m) => !m);
    setMinimized(false);
    onFocus?.(id);
    onRequestFront?.(id);
  };

  const toggleMinimize = () => {
    const next = !minimized;
    if (minimizedProp === undefined) setMinimizedState(next);
    onMinimizeChange?.(id, next);
    setMaximized(false);
    onFocus?.(id);
  };

  const close = () => onClose?.(id);

  const style = useMemo<CSSProperties>(() => {
    const base: CSSProperties = {
      position: 'absolute',
      left: pos.x,
      top: pos.y,
      zIndex,
      width: maximized ? 'calc(100% - 16px)' : width,
      userSelect: dragging ? 'none' : undefined,
      display: minimized ? 'none' : undefined,
    };
    return base;
  }, [pos, zIndex, width, dragging, maximized, minimized]);

  return (
    <div
      ref={rootRef}
      className="window draggable-window"
      data-window-id={id}
      style={style}
      onMouseDown={() => {
        onFocus?.(id);
        onRequestFront?.(id);
      }}
    >
      <div
        className={`title-bar${active ? '' : ' inactive'}`}
        onPointerDown={onPointerDownTitle}
        style={{ cursor: maximized ? 'default' : 'move' }}
      >
        <div className="title-bar-text">{title}</div>
        <div className="title-bar-controls">
          {showMinimize && (
            <button aria-label="Minimize" className="minimize" onClick={toggleMinimize} />
          )}
          {showMaximize && (
            <button
              aria-label={maximized ? 'Restore' : 'Maximize'}
              className={maximized ? 'restore' : 'maximize'}
              onClick={toggleMaximize}
            />
          )}
          {showHelp && <button aria-label="Help" className="help" />}
          <button aria-label="Close" className="close" onClick={close} />
        </div>
      </div>

      {!minimized && <div className="window-body">{children}</div>}

      {!minimized && status && (
        <footer className="status-bar">
          {Array.isArray(status)
            ? status.map((s, i) => (
                <p key={i} className="status-bar-field">
                  {s}
                </p>
              ))
            : (
                <p className="status-bar-field">{status}</p>
              )}
        </footer>
      )}
    </div>
  );
}
