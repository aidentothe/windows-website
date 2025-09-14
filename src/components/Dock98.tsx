import { ReactNode } from 'react';

export type DockItem = {
  id: string;
  title: string;
  active: boolean;
  minimized: boolean;
  visible: boolean; // not closed
};

export default function Dock98({
  items,
  onItemClick,
  left,
  right,
}: {
  items: DockItem[];
  onItemClick: (id: string) => void;
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="dock-shell window" aria-label="Taskbar Container">
      <div className="dock98 status-bar" role="toolbar" aria-label="Taskbar">
        <div className="dock-left">
          {left}
        </div>
        <div className="dock-tasks" aria-live="polite">
          {items.map((i) => (
            <button
              key={i.id}
              className={`task-btn ${i.active ? 'default' : ''}`}
              aria-pressed={i.active}
              title={i.title + (i.minimized ? ' (Minimized)' : '')}
              onClick={() => onItemClick(i.id)}
            >
              {i.title}
            </button>
          ))}
        </div>
        <div className="dock-right">
          {right}
        </div>
      </div>
    </div>
  );
}
