import { useEffect, useRef, useState } from 'react';

type Photo = { src: string; caption?: string };

export default function AboutMe() {
  const summerPhotos: Photo[] = [
    { src: '/1.png', caption: 'Workshop — Cupertino robotics' },
    { src: '/2.png', caption: 'SF — weekend build sprint' },
    { src: '/3.png', caption: 'Notes on agentic workflows' },
  ];
  const galleryPhotos: Photo[] = [
    { src: '/watch.jpeg' },
    { src: '/swiss.jpeg' },
    { src: '/dog.jpeg' },
    { src: '/euro.jpeg' },
    { src: '/me.jpeg' },
  ];
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [openSet, setOpenSet] = useState<'summer' | 'gallery' | null>(null);
  const [singlePhoto, setSinglePhoto] = useState<Photo | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Reset zoom when switching or closing
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [openIdx, openSet, singlePhoto]);

  const currentList = singlePhoto
    ? [singlePhoto]
    : openSet === 'gallery'
      ? galleryPhotos
      : summerPhotos;

  // (download removed by request)

  return (
    <div
      className="about-clean"
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        const a = target?.closest('a') as HTMLAnchorElement | null;
        if (!a) return;
        const href = a.getAttribute('href') || '';
        // Intercept links to specific images to open in the viewer
        if (/^\/?(1|2)\.(jpeg|jpg|png|webp)$/.test(href)) {
          e.preventDefault();
          setSinglePhoto({ src: href.startsWith('/') ? href : `/${href}` });
          setOpenSet(null);
          setOpenIdx(0);
        }
      }}
    >
      <h1>Aiden Huang</h1>
      <p className="subtitle">you are very lost • find god</p>

      <p>
        Grew up in the Bay Area doing competitive math (5× AIME) and programming
        (USACO Platinum). Got suspended in middle school for hacking the grading
        system; didn’t get caught in high school. 
      </p>

      <p>
        Started boosting Clash Royale accounts at 10. Began trading crypto at 13
        and made my first $100k on Polymarket at 16. I took a break from entre to work on deep tech at ETH Zürich and LLM pipelines at Harvard
        and Nous Research.
      </p>

      <p>
        This past summer I spent weekdays in SF working with founders from the
        OpenAI Startup Fund, and weekends in Cupertino coaching high‑school
        robotics and mentoring a small cohort of consumer founders from my school
        {' '}<span className="photo-links">[
          <a href="#1" onClick={(e) => { e.preventDefault(); setOpenSet('summer'); setOpenIdx(0); }}>1</a>·
          <a href="#2" onClick={(e) => { e.preventDefault(); setOpenSet('summer'); setOpenIdx(1); }}>2</a>·
          <a href="#3" onClick={(e) => { e.preventDefault(); setOpenSet('summer'); setOpenIdx(2); }}>3</a>
        ]</span>.
      </p>

      <div className="gallery98">
        {galleryPhotos.map((p, i) => (
          <div key={i} className="gallery98-item">
            <img src={p.src} alt={`Gallery ${i + 1}`} />
          </div>
        ))}
      </div>

      {openIdx != null && (
        <div className="photo9" role="dialog" aria-label={`Photo ${openIdx + 1}`}>
          <div className="photo9-bar">
            <strong>Photo {openIdx + 1}</strong>
            <div className="spacer" />
            <button className="photo9-btn" onClick={() => { setOpenIdx(null); setSinglePhoto(null); }} aria-label="Close">×</button>
          </div>
          <div className="photo9-body">
            <div
              className="photo9-canvas"
              ref={canvasRef}
              onWheel={(e) => {
                e.preventDefault();
                const dir = e.deltaY < 0 ? 1 : -1;
                setZoom((z) => {
                  const next = Math.min(3, Math.max(1, z + dir * 0.15));
                  if (next === 1) setOffset({ x: 0, y: 0 });
                  return next;
                });
              }}
              onPointerDown={(e) => {
                if (zoom <= 1) return;
                const el = canvasRef.current;
                if (!el) return;
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
                dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
              }}
              onPointerMove={(e) => {
                if (!dragStart.current || zoom <= 1) return;
                const dx = e.clientX - dragStart.current.x;
                const dy = e.clientY - dragStart.current.y;
                setOffset({ x: dragStart.current.ox + dx, y: dragStart.current.oy + dy });
              }}
              onPointerUp={() => { dragStart.current = null; }}
              onDoubleClick={() => {
                setZoom((z) => (z > 1 ? 1 : 2));
                if (zoom <= 1) setOffset({ x: 0, y: 0 });
              }}
              >
                <div
                  className={`photo9-imgwrap${zoom > 1 ? ' zoomed' : ''}`}
                  style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
                >
                <img src={(currentList)[openIdx].src} alt={`Photo ${openIdx + 1}`} />
                </div>
              </div>
          </div>
          <div className="photo9-ctrls">
            {currentList.length > 1 && (
              <>
                <button className="photo9-btn" onClick={() => setOpenIdx((i) => (i! + (currentList.length) - 1) % (currentList.length))} aria-label="Previous">◀</button>
                <button className="photo9-btn" onClick={() => setOpenIdx((i) => (i! + 1) % (currentList.length))} aria-label="Next">▶</button>
              </>
            )}
            <span style={{ width: 6 }} />
            <button className="photo9-btn" onClick={() => setZoom((z) => Math.max(1, z - 0.15))} aria-label="Zoom Out">−</button>
            <button className="photo9-btn" onClick={() => setZoom((z) => Math.min(3, z + 0.15))} aria-label="Zoom In">+</button>
            <button className="photo9-btn" onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }} aria-label="Fit">Fit</button>
            {/* download removed by request */}
          </div>
        </div>
      )}

      <h2>Now</h2>
      <ul>
        <li>More personal ways for friends to share music.</li>
        <li>Computer‑use agents that finish B2B workflows end‑to‑end.</li>
      </ul>
      <p>
        <a
          href="/AidenHuang_BerkeleyResume.pdf"
          target="_blank"
          rel="noopener"
          style={{ textDecoration: 'underline' }}
        >
          resume
        </a>
        {' '}
        <a
          href="mailto:aidenhuang.pro@gmail.com"
          style={{ textDecoration: 'underline' }}
        >
          email
        </a>
      </p>
    </div>
  );
}
