import React, { useMemo, useState } from 'react';

interface CodeTextViewerProps {
  content: string;
  language: string;
  lineCount: number;
  truncated: boolean;
}

export const CodeTextViewer: React.FC<CodeTextViewerProps> = ({
  content,
  language,
  lineCount,
  truncated,
}) => {
  const [wrap, setWrap] = useState(true);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => content.split(/\r?\n/), [content]);
  const q = search.trim().toLowerCase();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div className="viewer-column">
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <input
            type="text"
            className="search-input"
            placeholder="Find in file..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="muted">
            {language.toUpperCase()} · {lineCount.toLocaleString()} lines
            {truncated ? ' (truncated)' : ''}
          </span>
        </div>
        <div className="toolbar-group">
          <button className={`btn-sm ${wrap ? 'active' : ''}`} onClick={() => setWrap((w) => !w)}>
            Wrap
          </button>
          <button className="btn-sm" onClick={handleCopy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="code-scroll">
        <table className={`code-table ${wrap ? 'wrap-lines' : ''}`}>
          <tbody>
            {lines.map((line, i) => {
              const matched = q.length > 0 && line.toLowerCase().includes(q);
              return (
                <tr key={i} className={matched ? 'code-match' : ''}>
                  <td className="line-num">{i + 1}</td>
                  <td className="line-text">{line || ' '}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
