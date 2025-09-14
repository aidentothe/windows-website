import { useEffect, useMemo, useRef, useState } from 'react';

type Line = { html: string };

const PROMPT = '<span class="tok-user">visitor</span>@<span class="tok-host">win98</span>:<span class="tok-path">~</span>$';

// Tiny mock FS for demo (customize content for your site)
const FS: Record<string, string> = {
  'ABOUT.txt': `Hi — welcome!\nI'm Your Name, a developer/designer based in Your City.\nI enjoy building delightful UIs and performant web apps.\n\nTry: projects, skills, links, contact, resume\n`,
  'PROJECTS.txt': `Selected projects\n- Project Alpha — A cool thing. https://example.com/alpha\n- Project Beta  — Another cool thing. https://example.com/beta\n`,
  'SKILLS.txt': `Skills\n- TypeScript, React, Node.js\n- Three.js, WebGL basics\n- CSS, Accessibility, Tooling\n`,
  'LINKS.txt': `Links\n- GitHub: https://github.com/aidentothe\n- Twitter: https://x.com/yourhandle\n- LinkedIn: https://linkedin.com/in/yourhandle\n`,
  'CONTACT.txt': `Email: you@example.com\nDMs open on Twitter: @yourhandle\n`,
  // Serve from your site's public folder
  'RESUME.url': `/AidenHuang_BerkeleyResume.pdf`,
  'README.txt': `Welcome to the site terminal.\n\nCommands:\n  help                 Show this help\n  ls                   List available files\n  cat <file>           Show a file (ABOUT.txt, ...)\n  about|projects|skills|links|contact\n                       Quick shortcuts (same as cat)\n  open <target>        Open a link (resume, github, ...)\n  echo <text>          Print text\n  clear                Clear the screen\n  whoami               Print current user\n  uname [-a]           Print system info\n`,
  'hello.js': `// A tiny JS example\nfunction greet(name) {\n  console.log('Hello, ' + name + '!');\n}\n\ngreet('world');\n`,
  'config.json': `{"name":"demo","version":"1.0.0","features":["syntax","fake-fs"]}`,
};

// Named shortcuts for open
const SHORTCUTS: Record<string, string> = {
  resume: FS['RESUME.url'],
  github: 'https://github.com/aidentothe',
  linkedin: 'https://linkedin.com/in/yourhandle',
  twitter: 'https://x.com/yourhandle',
  site: 'https://example.com',
};

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Basic command line highlighter
function highlightCommand(input: string) {
  const parts = input.trim().split(/\s+/);
  if (parts.length === 0) return escapeHtml(input);
  const cmd = parts[0];
  const rest = parts.slice(1).map((t) => {
    if (/^-{1,2}[\w-]+$/.test(t)) return `<span class="tok-flag">${escapeHtml(t)}</span>`;
    if (/^['"].*['"]$/.test(t)) return `<span class="tok-str">${escapeHtml(t)}</span>`;
    if (/^[\/.@~].*/.test(t)) return `<span class="tok-path">${escapeHtml(t)}</span>`;
    return escapeHtml(t);
  });
  return `<span class="tok-cmd">${escapeHtml(cmd)}</span>` + (rest.length ? ' ' + rest.join(' ') : '');
}

// Very small language-ish highlighters
function highlightJs(code: string) {
  const esc = escapeHtml(code);
  return esc
    .replace(/(\/\/.*)$/gm, '<span class="tok-comm">$1</span>')
    .replace(/\b(function|return|if|else|for|while|const|let|var|class|new|try|catch|throw)\b/g, '<span class="tok-kw">$1</span>')
    .replace(/([\'\"]).*?\1/g, '<span class="tok-str">$&</span>')
    .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
}

function highlightJson(code: string) {
  const esc = escapeHtml(code)
    .replace(/\b(true|false|null)\b/g, '<span class="tok-kw">$1</span>')
    .replace(/("[^"\\]*(?:\\.[^"\\]*)*")\s*:/g, '<span class="tok-key">$1</span>:')
    .replace(/(:\s*)("[^"\\]*(?:\\.[^"\\]*)*")/g, '$1<span class="tok-str">$2</span>')
    .replace(/(:\s*)(\d+(?:\.\d+)?)/g, '$1<span class="tok-num">$2</span>');
  return esc;
}

function highlightByExt(name: string, content: string) {
  if (/\.(js|ts|jsx|tsx)$/.test(name)) return highlightJs(content);
  if (/\.(json)$/.test(name)) return highlightJson(content);
  return escapeHtml(content);
}

export default function Terminal98() {
  const [lines, setLines] = useState<Line[]>([
    { html: 'Type <span class="tok-cmd">help</span> to get started.' },
  ]);
  const [input, setInput] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number>(-1);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight });
  }, [lines.length]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const helpText = useMemo(
    () => escapeHtml(FS['README.txt']),
    []
  );

  const run = (raw: string) => {
    const s = raw.trim();
    if (!s) return;
    const [cmd, ...args] = s.split(/\s+/);
    const add = (html: string) => setLines((prev) => [...prev, { html }]);
    add(`${PROMPT} ${highlightCommand(s)}`);

    switch (cmd) {
      case 'help':
        add(`<pre class="term-pre">${helpText}</pre>`);
        break;
      case 'clear':
        setLines([]);
        break;
      case 'echo':
        add(escapeHtml(args.join(' ')) || '&nbsp;');
        break;
      case 'whoami':
        add('<span class="tok-user">visitor</span>');
        break;
      case 'uname':
        if (args[0] === '-a') {
          add('Win98JS 1.0.0 i586 FAUX-TERMINAL');
        } else {
          add('Win98JS');
        }
        break;
      case 'ls': {
        const entries = Object.keys(FS).sort();
        add(entries.map((f) => `<span class="tok-path">${escapeHtml(f)}</span>`).join('  '));
        break;
      }
      case 'cat': {
        const name = args[0];
        if (!name) { add('cat: missing file operand'); break; }
        const content = FS[name];
        if (content == null) { add(`cat: ${escapeHtml(name)}: No such file`); break; }
        const body = highlightByExt(name, content);
        add(`<pre class="term-pre">${body}</pre>`);
        break;
      }
      case 'about':
        add(`<pre class=\"term-pre\">${escapeHtml(FS['ABOUT.txt'])}</pre>`);
        break;
      case 'projects':
        add(`<pre class=\"term-pre\">${escapeHtml(FS['PROJECTS.txt'])}</pre>`);
        break;
      case 'skills':
        add(`<pre class=\"term-pre\">${escapeHtml(FS['SKILLS.txt'])}</pre>`);
        break;
      case 'links':
        add(`<pre class=\"term-pre\">${escapeHtml(FS['LINKS.txt'])}</pre>`);
        break;
      case 'contact':
        add(`<pre class=\"term-pre\">${escapeHtml(FS['CONTACT.txt'])}</pre>`);
        break;
      case 'open': {
        const target = (args[0] || '').toLowerCase();
        if (!target) { add('open: missing target (try: resume, github)'); break; }
        const url = SHORTCUTS[target] || (/^https?:\/\//.test(target) ? target : FS[target.toUpperCase() + '.url']);
        if (!url) { add(`open: unknown target '${escapeHtml(target)}'`); break; }
        try { window.open(url, '_blank', 'noopener'); add(`Opening ${escapeHtml(url)} …`); } catch { add('open: blocked by browser'); }
        break;
      }
      default:
        add(`${escapeHtml(cmd)}: command not found`);
    }
  };

  const submit = () => {
    const s = input;
    if (!s.trim()) return;
    setHist((h) => [...h, s]);
    setHistIdx(-1);
    setInput('');
    run(s);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHistIdx((i) => {
        const next = i < 0 ? hist.length - 1 : Math.max(0, i - 1);
        setInput(hist[next] ?? '');
        return next;
      });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHistIdx((i) => {
        const next = i < 0 ? -1 : Math.min(hist.length - 1, i + 1);
        setInput(next < 0 ? '' : (hist[next] ?? ''));
        return next;
      });
    }
  };

  return (
    <div className="terminal98">
      <div className="term-scroll" ref={scrollerRef} aria-live="polite">
        {lines.map((l, i) => (
          <div key={i} className="term-line" dangerouslySetInnerHTML={{ __html: l.html }} />
        ))}
        <div className="term-live">
          <span className="term-prompt" dangerouslySetInnerHTML={{ __html: PROMPT }} />
          <input
            ref={inputRef}
            className="term-input"
            type="text"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Terminal input"
          />
        </div>
      </div>
    </div>
  );
}
