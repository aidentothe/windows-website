type Photo = { src: string; caption?: string };

export default function AboutMeMobile() {
  const galleryPhotos: Photo[] = [
    { src: '/watch.jpeg' },
    { src: '/swiss.jpeg' },
    { src: '/dog.jpeg' },
    { src: '/euro.jpeg' },
    { src: '/sf.jpeg' },
    { src: '/me.jpeg' },
  ];

  return (
    <div className="about-clean">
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
          <a href="/1.png" target="_blank" rel="noopener">1</a>·
          <a href="/2.png" target="_blank" rel="noopener">2</a>·
          <a href="/3.png" target="_blank" rel="noopener">3</a>
        ]</span>.
      </p>

      <div className="gallery98" aria-label="Photo gallery">
        {galleryPhotos.map((p, i) => (
          <div key={i} className="gallery98-item">
            <img src={p.src} alt={`Gallery ${i + 1}`} />
          </div>
        ))}
      </div>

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
