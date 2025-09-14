import { useEffect, useRef, useState } from 'react';
import Dock98 from './components/Dock98';
import SystemTray98 from './components/SystemTray98';
import Window98 from './components/Window98';
import AboutMe from './components/AboutMe';
import AboutMeMobile from './components/mobile/aboutme-mobile';
// import Notepad98 from './components/Notepad98';
import Terminal98 from './components/Terminal98';

export default function App() {
  // Read CSS spacing vars so desktop windows align with layout
  const [edgePx, setEdgePx] = useState<number>(32);
  const [mbPx, setMbPx] = useState<number>(8);
  useEffect(() => {
    const readVars = () => {
      const cs = getComputedStyle(document.documentElement);
      const raw = cs.getPropertyValue('--edge') || '32px';
      const n = parseFloat(raw);
      setEdgePx(Number.isFinite(n) ? n : 32);
      const mbRaw = cs.getPropertyValue('--mb') || '8px';
      const m = parseFloat(mbRaw);
      setMbPx(Number.isFinite(m) ? m : 8);
    };
    readVars();
    window.addEventListener('resize', readVars);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', readVars);
    return () => {
      window.removeEventListener('resize', readVars);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', readVars);
    };
  }, []);
  // Simple mobile detection by viewport width
  const [isMobile, setIsMobile] = useState<boolean>(() => typeof window !== 'undefined' ? window.matchMedia('(max-width: 640px)').matches : false);
  const mobileOuterRef = useRef<HTMLDivElement | null>(null);
  const mobileInnerRef = useRef<HTMLDivElement | null>(null);
  const [mobileScale, setMobileScale] = useState<number>(1);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener?.('change', onChange);
    // Fallback for older browsers
    // @ts-ignore
    mq.addListener?.(onChange);
    return () => {
      mq.removeEventListener?.('change', onChange);
      // @ts-ignore
      mq.removeListener?.(onChange);
    };
  }, []);

  // Lock body scroll on mobile and scale content to fit below dock
  useEffect(() => {
    if (!isMobile) {
      document.body.classList.remove('no-vert-scroll');
      setMobileScale(1);
      return;
    }
    document.body.classList.add('no-vert-scroll');

    const measureAndScale = () => {
      const inner = mobileInnerRef.current;
      if (!inner) return;
      const dock = document.querySelector('.dock-shell.window') as HTMLElement | null;
      const dockH = dock?.offsetHeight ?? 64;
      // Expose the dock height to CSS as the single source of truth
      document.documentElement.style.setProperty('--dock-h', `${dockH}px`);
      const vh = window.innerHeight;
      const available = Math.max(0, vh - dockH - 12 /* small buffer */);
      // Measure natural content height
      inner.style.transform = 'none';
      const contentH = inner.scrollHeight;
      const scale = Math.min(1, available > 0 && contentH > 0 ? available / contentH : 1);
      setMobileScale(scale);
      // Apply transform via style; outer will center it
      inner.style.transform = `scale(${scale})`;
      inner.style.transformOrigin = 'top center';
    };

    measureAndScale();
    window.addEventListener('resize', measureAndScale);
    const id = window.setInterval(measureAndScale, 800); // handle late font/image loads
    return () => {
      window.removeEventListener('resize', measureAndScale);
      window.clearInterval(id);
    };
  }, [isMobile]);

  // Demo signals (CPU tick)
  const [cpu, setCpu] = useState(14);
  useEffect(() => {
    const id = setInterval(() => setCpu(Math.floor(8 + Math.random() * 42)), 1200);
    return () => clearInterval(id);
  }, []);

  // Window management
  const [aboutVisible, setAboutVisible] = useState<boolean>(true);
  const [aboutMinimized, setAboutMinimized] = useState<boolean>(false);
  const [musicVisible, setMusicVisible] = useState<boolean>(false);
  const [musicMinimized, setMusicMinimized] = useState<boolean>(false);
  const [terminalVisible, setTerminalVisible] = useState<boolean>(false);
  const [terminalMinimized, setTerminalMinimized] = useState<boolean>(false);
  const [notepadVisible, setNotepadVisible] = useState<boolean>(false);
  const [notepadMinimized, setNotepadMinimized] = useState<boolean>(false);
  const [activeId, setActiveId] = useState<string>('about');
  const [zAbout, setZAbout] = useState<number>(10);
  const [zMusic, setZMusic] = useState<number>(9);
  const [zTerminal, setZTerminal] = useState<number>(8);
  const [zNotepad, setZNotepad] = useState<number>(7);
  const zCounter = useRef(10);
  const bringToFront = (id: 'about' | 'music' | 'terminal' | 'notepad') => {
    const next = ++zCounter.current;
    if (id === 'about') setZAbout(next);
    else if (id === 'music') setZMusic(next);
    else if (id === 'terminal') setZTerminal(next);
    else setZNotepad(next);
  };

  const openOrFocusAbout = () => {
    setAboutVisible(true);
    setAboutMinimized(false);
    setActiveId('about');
    bringToFront('about');
  };

  const openOrFocusMusic = () => {
    setMusicVisible(true);
    setMusicMinimized(false);
    setActiveId('music');
    bringToFront('music');
  };

  const openOrFocusTerminal = () => {
    setTerminalVisible(true);
    setTerminalMinimized(false);
    setActiveId('terminal');
    bringToFront('terminal');
  };

  const openOrFocusNotepad = () => {
    setNotepadVisible(true);
    setNotepadMinimized(false);
    setActiveId('notepad');
    bringToFront('notepad');
  };

  // Mobile-only simplified view
  if (isMobile) {
    return (
      <div style={{
        height: '100vh',
        background: '#000',
        color: '#fff',
        position: 'relative',
        zIndex: 9999,
        padding: '20px',
        overflowY: 'auto'
      }}>
        <AboutMeMobile />
      </div>
    );
  }

  return (
    <div className="app">
      <div className="desktop" style={{ position: 'relative', minHeight: '70vh' }}>
        {aboutVisible && (
          <Window98
            id="about"
            title="About Me"
            initial={{ x: 0, y: 0 }}
            width={Math.min(720, window.innerWidth - 64)}
            zIndex={zAbout}
            active={activeId === 'about'}
            onFocus={() => setActiveId('about')}
            onRequestFront={() => bringToFront('about')}
            onClose={() => setAboutVisible(false)}
            minimized={aboutMinimized}
            onMinimizeChange={(_, m) => setAboutMinimized(m)}
          >
            <AboutMe />
          </Window98>
        )}

        {musicVisible && (
          <Window98
            id="music"
            title="Spotify Playlist"
            initial={{ x: mbPx + 48, y: mbPx + 48 }}
            width={520}
            zIndex={zMusic}
            active={activeId === 'music'}
            onFocus={() => setActiveId('music')}
            onRequestFront={() => bringToFront('music')}
            onClose={() => setMusicVisible(false)}
            minimized={musicMinimized}
            onMinimizeChange={(_, m) => setMusicMinimized(m)}
          >
            <div style={{ width: '100%', maxWidth: 640 }}>
              <iframe
                data-testid="embed-iframe"
                title="Spotify Playlist"
                style={{ borderRadius: 12, width: '100%' }}
                src="https://open.spotify.com/embed/playlist/7wKjoadBifDg6krz8lbdFm?utm_source=generator&theme=0"
                width="100%"
                height="352"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            </div>
          </Window98>
        )}

        {terminalVisible && (
          <Window98
            id="terminal"
            title="Terminal"
            initial={{ x: mbPx + 24, y: mbPx + 16 }}
            width={640}
            zIndex={zTerminal}
            active={activeId === 'terminal'}
            onFocus={() => setActiveId('terminal')}
            onRequestFront={() => bringToFront('terminal')}
            onClose={() => setTerminalVisible(false)}
            minimized={terminalMinimized}
            onMinimizeChange={(_, m) => setTerminalMinimized(m)}
            status="Type 'help' for commands"
          >
            <Terminal98 />
          </Window98>
        )}

        {/* Notepad window temporarily disabled
        {notepadVisible && (
          <Window98
            id="notepad"
            title="Notepad"
            initial={{ x: 120, y: 64 }}
            width={820}
            zIndex={zNotepad}
            active={activeId === 'notepad'}
            onFocus={() => setActiveId('notepad')}
            onRequestFront={() => bringToFront('notepad')}
            onClose={() => setNotepadVisible(false)}
            minimized={notepadMinimized}
            onMinimizeChange={(_, m) => setNotepadMinimized(m)}
            status="/projects"
          >
            <Notepad98 />
          </Window98>
        )}
        */}
      </div>

      <Dock98
        items={[]}
        onItemClick={(id) => {
          if (id === 'about') {
            if (!aboutVisible) {
              openOrFocusAbout();
            } else {
              // toggle minimize if already visible
              setAboutMinimized((m) => !m);
              setActiveId('about');
              bringToFront('about');
            }
          }
          if (id === 'music') {
            if (!musicVisible) {
              openOrFocusMusic();
            } else {
              setMusicMinimized((m) => !m);
              setActiveId('music');
              bringToFront('music');
            }
          }
          if (id === 'terminal') {
            if (!terminalVisible) {
              openOrFocusTerminal();
            } else {
              setTerminalMinimized((m) => !m);
              setActiveId('terminal');
              bringToFront('terminal');
            }
          }
          if (id === 'notepad') {
            if (!notepadVisible) {
              openOrFocusNotepad();
            } else {
              setNotepadMinimized((m) => !m);
              setActiveId('notepad');
              bringToFront('notepad');
            }
          }
        }}
        left={
          <div className="start98" role="group" aria-label="Quick launch">
            <button className="start-btn" onClick={openOrFocusAbout}>About</button>
            <button className="start-btn" onClick={openOrFocusMusic}>Music</button>
            <button className="start-btn" onClick={openOrFocusTerminal}>Terminal</button>
            {/** Notepad temporarily hidden */}
            {/* <button className="start-btn" onClick={openOrFocusNotepad}>Notepad</button> */}
          </div>
        }
        right={<SystemTray98 cpu={cpu} onOpenAbout={openOrFocusAbout} />}
      />
    </div>
  );
}
