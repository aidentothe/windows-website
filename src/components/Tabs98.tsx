import { PropsWithChildren, ReactNode, useId, useState } from 'react';

export type Tab = { id?: string; label: ReactNode; content: ReactNode };

export default function Tabs98({ tabs, initial = 0, multirows = false }: PropsWithChildren<{ tabs: Tab[]; initial?: number; multirows?: boolean }>) {
  const [idx, setIdx] = useState(initial);
  const baseId = useId();

  return (
    <div className="tabs98">
      <menu role="tablist" className={multirows ? 'multirows' : undefined}>
        {tabs.map((t, i) => (
          <li
            key={t.id ?? i}
            role="tab"
            aria-selected={i === idx}
            onClick={() => setIdx(i)}
            aria-controls={`${baseId}-panel-${i}`}
          >
            {t.label}
          </li>
        ))}
      </menu>
      <section role="tabpanel" id={`${baseId}-panel-${idx}`} style={{ marginTop: 8 }}>
        {tabs[idx]?.content}
      </section>
    </div>
  );
}

