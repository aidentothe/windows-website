import { ReactNode, useEffect, useRef, useState } from 'react';

export type StartItem =
  | { type?: 'item'; id: string; label: ReactNode; onSelect: () => void }
  | { type: 'divider'; id: string };

export default function StartMenu98({ items, label = 'Start' }: { items: StartItem[]; label?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current) return;
      if (rootRef.current.contains(e.target as Node)) return; // inside
      setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  return (
    <div className="start98" ref={rootRef}>
      <button
        className={`start-btn ${open ? 'default' : ''}`}
        aria-pressed={open}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
      </button>
      {open && (
        <div className="start-menu-panel window" role="menu">
          <div className="window-body" style={{ padding: 0 }}>
            <ul className="start-menu-list" style={{ margin: 0, padding: 4, listStyle: 'none' }}>
              {items.map((it) => (
                it.type === 'divider' ? (
                  <li key={it.id} className="start-menu-divider" aria-hidden>
                    <hr />
                  </li>
                ) : (
                  <li key={it.id} role="menuitem">
                    <button
                      className="start-menu-item"
                      onClick={() => {
                        setOpen(false);
                        it.onSelect();
                      }}
                    >
                      {it.label}
                    </button>
                  </li>
                )
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
