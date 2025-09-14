import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Tabs98, { Tab } from './Tabs98';

type BrowserTab = {
  id: string;
  url: string;
};

function normalizeUrl(input: string): string {
  const s = input.trim();
  if (!s) return 'about:home';
  if (s.startsWith('about:')) return s; // special pages
  if (/^https?:\/\//i.test(s)) return s; // http/https
  // Treat bare words as https URLs
  return `https://${s}`;
}

function resolveSpecial(url: string): string {
  if (url === 'about:home') return '/bio.html';
  return url;
}

function labelFor(url: string): string {
  if (url === 'about:home') return 'Home';
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function MiniBrowser98({ initial = 'about:home' }: { initial?: string }) {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    { id: crypto.randomUUID(), url: normalizeUrl(initial) },
  ]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [addr, setAddr] = useState<string>(tabs[0].url);
  const [frameStatus, setFrameStatus] = useState<Record<string, 'loading' | 'loaded' | 'blocked'>>({
    [tabs[0].id]: 'loading',
  });

  // Keep a ref of iframe elements by tab id for any checks we need
  const iframeRefs = useRef(new Map<string, HTMLIFrameElement | null>());

  const applyAddress = (e?: FormEvent) => {
    e?.preventDefault?.();
    setTabs((prev) => {
      const next = [...prev];
      const updated = { ...next[activeIdx], url: normalizeUrl(addr) };
      next[activeIdx] = updated;
      // Mark this tab as loading when URL changes
      setFrameStatus((fs) => ({ ...fs, [updated.id]: 'loading' }));
      return next;
    });
  };

  const addTab = (preset?: string) => {
    const nu = normalizeUrl(preset ?? 'about:home');
    setTabs((prev) => {
      const newTab = { id: crypto.randomUUID(), url: nu };
      const next = [...prev, newTab];
      setActiveIdx(next.length - 1);
      setAddr(nu);
      setFrameStatus((fs) => ({ ...fs, [newTab.id]: 'loading' }));
      return next;
    });
  };

  const closeTab = (i: number) => {
    setTabs((prev) => {
      if (prev.length === 1) return prev; // keep at least one
      const next = prev.slice();
      const [removed] = next.splice(i, 1);
      // Cleanup iframe ref and status for the closed tab
      iframeRefs.current.delete(removed.id);
      setFrameStatus(({ [removed.id]: _, ...rest }) => rest);
      const newActive = i >= next.length ? next.length - 1 : i;
      setActiveIdx(newActive);
      setAddr(next[newActive].url);
      return next;
    });
  };

  // Detect blocked iframes on load: if navigation was blocked by X-Frame-Options,
  // the frame typically remains at about:blank (same-origin), so its document is accessible
  // and empty. If cross-origin content loads, attempting to access its document will throw.
  const handleLoad = (id: string) => (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    const frame = e.currentTarget;
    try {
      const doc = frame.contentDocument;
      // If we can read the doc and it's still about:blank/empty, assume blocked
      if (doc && doc.location?.href === 'about:blank' && (doc.body?.childElementCount ?? 0) === 0) {
        setFrameStatus((fs) => ({ ...fs, [id]: 'blocked' }));
        return;
      }
    } catch {
      // Cross-origin loaded fine
      setFrameStatus((fs) => ({ ...fs, [id]: 'loaded' }));
      return;
    }
    // Same-origin page that actually loaded content
    setFrameStatus((fs) => ({ ...fs, [id]: 'loaded' }));
  };

  // As a safety net, if a tab remains in 'loading' for a while, treat it as blocked
  useEffect(() => {
    const timers = tabs.map((t) => {
      return setTimeout(() => {
        setFrameStatus((fs) => {
          if (fs[t.id] === 'loading') {
            return { ...fs, [t.id]: 'blocked' };
          }
          return fs;
        });
      }, 4000);
    });
    return () => { timers.forEach(clearTimeout); };
  }, [tabs.map((t) => t.id + '|' + t.url).join('|')]);

  const tabsForUi = useMemo<Tab[]>(() => tabs.map((t, i) => ({
    id: t.id,
    label: (
      <span style={{ display: 'inline-flex', alignItems: 'center' }}>
        <span className="tab-title">{labelFor(t.url)}</span>
        <span
          role="button"
          tabIndex={0}
          className="tab-close"
          aria-label="Close tab"
          onClick={(ev) => { ev.stopPropagation(); closeTab(i); }}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              ev.stopPropagation();
              closeTab(i);
            }
          }}
        >
          ×
        </span>
      </span>
    ),
    content: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <form className="field-row" onSubmit={applyAddress} style={{ gap: 6 }}>
          <input
            type="text"
            value={addr}
            onChange={(e) => setAddr(e.target.value)}
            spellCheck={false}
            aria-label="Address bar"
            placeholder="about:home or https://example.com"
            style={{ flex: 1, minWidth: 0 }}
          />
          <button className="default" type="submit">Go</button>
          <button type="button" onClick={() => addTab('about:home')}>New Tab</button>
        </form>
        <div style={{ position: 'relative', height: 300, border: '1px inset #000', background: '#fff' }}>
          <iframe
            ref={(el) => { iframeRefs.current.set(t.id, el); }}
            key={t.url}
            title={`tab-${i}`}
            src={resolveSpecial(t.url)}
            style={{ width: '100%', height: '100%', border: 'none' }}
            sandbox="allow-scripts allow-forms allow-popups"
            referrerPolicy="no-referrer"
            onLoad={handleLoad(t.id)}
          />
          {frameStatus[t.id] === 'blocked' && (
            <div
              role="status"
              aria-live="polite"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                background: 'rgba(255,255,255,0.9)',
                color: '#000',
                textAlign: 'center',
              }}
            >
              <div style={{ maxWidth: 420, lineHeight: 1.4 }}>
                <strong>Embedding not permitted</strong>
                <div style={{ marginTop: 6 }}>
                  This site prevents being displayed inside an iframe (X-Frame-Options / CSP).
                </div>
                <div style={{ marginTop: 10 }}>
                  <a href={resolveSpecial(t.url)} target="_blank" rel="noreferrer noopener">
                    Open in a new tab
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* status bar removed to avoid redundancy; window footer can show status */}
      </div>
    ),
  })), [tabs, addr]);

  return (
    <div>
      <Tabs98 tabs={tabsForUi} initial={activeIdx} />
    </div>
  );
}
