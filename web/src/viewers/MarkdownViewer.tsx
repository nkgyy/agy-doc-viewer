import React, { useState } from 'react';
import type { OutlineItem } from '../types';

interface MarkdownViewerProps {
  raw: string;
  html: string;
  outline: OutlineItem[];
  lineCount: number;
}

export const MarkdownViewer: React.FC<MarkdownViewerProps> = ({
  raw,
  html,
  outline,
  lineCount,
}) => {
  const [mode, setMode] = useState<'preview' | 'raw'>('preview');

  return (
    <div className="viewer-column">
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <button
            className={`btn-sm ${mode === 'preview' ? 'active' : ''}`}
            onClick={() => setMode('preview')}
          >
            Preview
          </button>
          <button
            className={`btn-sm ${mode === 'raw' ? 'active' : ''}`}
            onClick={() => setMode('raw')}
          >
            Source ({lineCount} lines)
          </button>
        </div>
        {outline.length > 0 && <span className="muted">{outline.length} headings</span>}
      </div>

      {mode === 'preview' ? (
        <div className="prose-scroll">
          <article className="doc-page prose" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      ) : (
        <div className="code-scroll">
          <pre className="code-block">{raw}</pre>
        </div>
      )}
    </div>
  );
};
