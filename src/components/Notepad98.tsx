import { useEffect, useMemo, useRef, useState } from 'react';
import './Notepad98.css';

type ProjectIndex = {
  projects: Array<{
    id: string;
    name?: string;
    files: string[];
  }>;
};

function detectLang(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
      return 'js';
    case 'json':
      return 'json';
    case 'html':
    case 'htm':
      return 'html';
    case 'css':
      return 'css';
    case 'md':
      return 'md';
    default:
      return 'txt';
  }
}

// Extremely small, regex-based highlighter for demo purposes only
function highlight(code: string, lang: string): string {
  let html = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (lang === 'js') {
    // comments
    html = html.replace(/(^|\s)(\/\/.*$)/gm, (m, p1, p2) => `${p1}<span class="tok-comment">${p2}</span>`);
    html = html.replace(/\/\*[\s\S]*?\*\//g, (m) => `<span class="tok-comment">${m}</span>`);
    // strings
    html = html.replace(/([`'"])((?:\\.|(?!\1).)*)\1/g, (m) => `<span class="tok-string">${m}</span>`);
    // numbers
    html = html.replace(/\b(0x[\da-fA-F]+|\d+\.?\d*)\b/g, (m) => `<span class="tok-number">${m}</span>`);
    // keywords
    const kw = /(\b)(async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|false|finally|for|function|if|implements|import|in|instanceof|interface|let|new|null|private|protected|public|return|super|switch|static|this|throw|true|try|typeof|var|void|while|with|yield)(\b)/g;
    html = html.replace(kw, (m, a, b, c) => `${a}<span class="tok-kw">${b}</span>${c}`);
  } else if (lang === 'json') {
    html = html.replace(/("(?:\\.|[^"])*")\s*:/g, (m, p1) => `<span class="tok-key">${p1}</span>:`);
    html = html.replace(/("(?:\\.|[^"])*")/g, (m) => `<span class="tok-string">${m}</span>`);
    html = html.replace(/\b(true|false|null)\b/g, (m) => `<span class="tok-kw">${m}</span>`);
    html = html.replace(/\b(\d+\.?\d*)\b/g, (m) => `<span class="tok-number">${m}</span>`);
  } else if (lang === 'html') {
    html = html.replace(/(&lt;!--[\s\S]*?--&gt;)/g, (m) => `<span class="tok-comment">${m}</span>`);
    html = html.replace(/(&lt;\/?)([a-zA-Z0-9-]+)([^&]*?)(\/?&gt;)/g, (m, p1, p2, p3, p4) => `${p1}<span class="tok-tag">${p2}</span><span class="tok-attr">${p3}</span>${p4}`);
    html = html.replace(/("(?:\\.|[^"])*")/g, (m) => `<span class="tok-string">${m}</span>`);
  } else if (lang === 'css') {
    html = html.replace(/\/\*[\s\S]*?\*\//g, (m) => `<span class="tok-comment">${m}</span>`);
    html = html.replace(/([a-z-]+)(\s*:\s*)([^;]+)(;?)/gi, (m, p1, p2, p3, p4) => `<span class="tok-prop">${p1}</span>${p2}<span class="tok-number">${p3}</span>${p4}`);
  } else if (lang === 'md') {
    html = html.replace(/(^|\s)\#\s(.+)$/gm, (m, p1, p2) => `${p1}<span class="tok-kw"># ${p2}</span>`);
    html = html.replace(/`([^`]+)`/g, (m, p1) => `<span class="tok-string">\`${p1}\`</span>`);
  }

  return html;
}

function useFetchText(url: string | null) {
  const [text, setText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    if (!url) return;
    setLoading(true); setError(null);
    fetch(url)
      .then(r => {
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
        return r.text();
      })
      .then(t => { if (mounted) setText(t); })
      .catch(e => { if (mounted) setError(String(e)); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [url]);
  return { text, setText, loading, error };
}

// Directory tree utilities for rendering nested file structure
type DirNode = { name: string; dirs: Record<string, DirNode>; files: { name: string; path: string }[] };

function buildDirTree(paths: string[]): DirNode {
  const root: DirNode = { name: '', dirs: {}, files: [] };
  for (const full of paths) {
    const parts = full.split('/').filter(Boolean);
    if (parts.length === 0) continue;
    let node = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      if (isLast) {
        node.files.push({ name: part, path: full });
      } else {
        node.dirs[part] = node.dirs[part] || { name: part, dirs: {}, files: [] };
        node = node.dirs[part];
      }
    }
  }
  return root;
}

function renderDirItems(node: DirNode, pid: string, activePath: string | null, onSelect: (path: string) => void) {
  const dirNames = Object.keys(node.dirs).sort((a, b) => a.localeCompare(b));
  const fileItems = [...node.files].sort((a, b) => a.name.localeCompare(b.name));
  const items: JSX.Element[] = [];
  // Direct files first
  for (const f of fileItems) {
    items.push(
      <li key={f.path}>
        <button
          className={`link ${activePath === f.path ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); onSelect(f.path); }}
        >
          {f.name}
        </button>
      </li>
    );
  }
  // Then directories
  for (const dn of dirNames) {
    const child = node.dirs[dn];
    items.push(
      <li key={`dir:${pid}:${dn}`}>
        <details>
          <summary>{dn}</summary>
          <ul>
            {renderDirItems(child, pid, activePath, onSelect)}
          </ul>
        </details>
      </li>
    );
  }
  return items;
}

export default function Notepad98() {
  const [indexData, setIndexData] = useState<ProjectIndex | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);

  const [projectId, setProjectId] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);

  // Extra, in-memory imported projects (via folder/file picker)
  const [extraProjects, setExtraProjects] = useState<ProjectIndex['projects']>([]);
  // Map of projectId -> filename -> content for local imports
  const localStoreRef = useRef<Record<string, Record<string, string>>>({});

  const fileUrl = useMemo(() =>
    projectId && filename && !projectId.startsWith('local:')
      ? `/projects/${projectId}/${filename}`
      : null,
    [projectId, filename]
  );

  const { text, setText, loading, error } = useFetchText(fileUrl);

  const lang = useMemo(() => filename ? detectLang(filename) : 'txt', [filename]);
  const highlighted = useMemo(() => highlight(text, lang), [text, lang]);

  const preRef = useRef<HTMLPreElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const syncScroll = () => {
    if (!preRef.current || !taRef.current) return;
    preRef.current.scrollTop = taRef.current.scrollTop;
    preRef.current.scrollLeft = taRef.current.scrollLeft;
  };

  useEffect(() => {
    fetch('/projects/index.json')
      .then(r => {
        if (!r.ok) throw new Error('Missing /projects/index.json');
        return r.json();
      })
      .then((j: ProjectIndex) => setIndexData(j))
      .catch((e) => setIndexError(String(e)));
  }, []);

  const onDownload = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename || 'untitled.txt';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(a.href);
    a.remove();
  };

  const onSaveLocal = () => {
    const key = `notepad:${projectId || 'local'}:${filename || 'untitled'}`;
    localStorage.setItem(key, text);
    alert('Saved to localStorage. This does not modify files under /public.');
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dirInputRef = useRef<HTMLInputElement>(null);
  const onPickLocal = () => { fileInputRef.current?.click(); };
  const onPickFolder = () => { dirInputRef.current?.click(); };

  const onLocalFileChosen: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const txt = await f.text();
      // If this looks like a project index, import it as the sidebar
      if (/\.json$/i.test(f.name)) {
        try {
          const j = JSON.parse(txt);
          if (j && Array.isArray(j.projects)) {
            setIndexData(j as ProjectIndex);
            setIndexError(null);
            setProjectId(null);
            setFilename(null);
            setText('');
            return;
          }
        } catch {
          // fall through to treat as plain file
        }
      }
      // Otherwise treat as a new single-file local project
      const pid = `local:${crypto.randomUUID()}`;
      localStoreRef.current[pid] = { [f.name]: txt };
      setExtraProjects((prev) => [...prev, { id: pid, name: 'Local File', files: [f.name] }]);
      setProjectId(pid);
      setFilename(f.name);
      setText(txt);
    } finally {
      // allow picking the same file again later
      e.target.value = '';
    }
  };

  const onLocalFolderChosen: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      // Derive a project name from the first file's relative path
      // webkitRelativePath example: "my-project/src/index.ts"
      const firstPath = (files[0] as any).webkitRelativePath || files[0].name;
      const rootName = firstPath.split('/')[0] || 'Local Project';
      const pid = `local:${crypto.randomUUID()}`;
      const store: Record<string, string> = {};
      // Read all files and store contents keyed by path relative to root
      await Promise.all(files.map(async (file) => {
        const rel: string = (file as any).webkitRelativePath || file.name;
        const pathInProject = rel.split('/').slice(1).join('/') || file.name; // drop root dir
        const txt = await file.text();
        store[pathInProject] = txt;
      }));
      localStoreRef.current[pid] = store;
      const fileList = Object.keys(store).sort();
      setExtraProjects((prev) => [...prev, { id: pid, name: rootName, files: fileList }]);
      // Select the first file
      const firstFile = fileList[0] || null;
      setProjectId(pid);
      setFilename(firstFile);
      if (firstFile) setText(store[firstFile]);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="notepad98">
      <div className="np-sidebar window" aria-label="Projects">
        <div className="np-sidebar-head">Projects</div>
        {!indexData && !indexError && (<div className="np-empty">Loading index...</div>)}
        {indexError && (
          <div className="np-error">
            Could not load /projects/index.json
            <br />
            Create it under public/projects/index.json
          </div>
        )}
        {(indexData || extraProjects.length > 0) && (
          <div className="np-tree">
            <ul className="tree-view" aria-label="Projects tree">
              {[...(indexData?.projects || []), ...extraProjects].map((p) => (
                <li key={p.id}>
                  <details
                    open={projectId === p.id}
                    onToggle={(e) => {
                      const isOpen = (e.currentTarget as HTMLDetailsElement).open;
                      setProjectId(isOpen ? p.id : null);
                    }}
                  >
                    <summary>{p.name || `Project ${p.id}`}</summary>
                    <ul aria-label={`Files in ${p.name || p.id}`}>
                      {renderDirItems(
                        buildDirTree(p.files),
                        p.id,
                        projectId === p.id ? filename : null,
                        (path) => {
                          setProjectId(p.id);
                          setFilename(path);
                          if (p.id.startsWith('local:')) {
                            const txt = localStoreRef.current[p.id]?.[path];
                            if (typeof txt === 'string') setText(txt);
                          }
                        }
                      )}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="np-main">
        <div className="np-toolbar status-bar">
          <div className="left">
            <strong>{projectId ? `/${projectId}/` : ''}{filename || 'No file selected'}</strong>
            {loading && <span style={{ marginLeft: 8 }}>(loading)</span>}
            {error && <span className="np-error" style={{ marginLeft: 8 }}>{error}</span>}
          </div>
          <div className="right">
            <button onClick={onSaveLocal}>Save Local</button>
            <button onClick={onPickLocal}>Load From Computer</button>
            <button onClick={onPickFolder}>Import Folder</button>
            <button onClick={onDownload}>Download</button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.js,.ts,.tsx,.jsx,.json,.html,.css,*/*"
              style={{ display: 'none' }}
              onChange={onLocalFileChosen}
            />
            <input
              ref={dirInputRef}
              type="file"
              style={{ display: 'none' }}
              webkitdirectory="true"
              multiple
              onChange={onLocalFolderChosen}
            />
          </div>
        </div>

        <div className="np-editor">
          <pre className="np-pre" aria-hidden ref={preRef}><code dangerouslySetInnerHTML={{ __html: highlighted + '\n' }} /></pre>
          <textarea
            ref={taRef}
            className="np-textarea"
            spellCheck={false}
            value={text}
            onScroll={syncScroll}
            onChange={(e) => setText(e.target.value)}
            placeholder={filename ? '' : 'Select a file from the left...'}
          />
        </div>

        <div className="np-hint">
          Note: This is a static site editor. Saving modifies localStorage or downloads a file. To persist to /public, update files in your repo.
        </div>
      </div>
    </div>
  );
}
