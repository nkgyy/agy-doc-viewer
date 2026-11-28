import React, { useEffect, useRef, useState } from 'react';
import { renderAsync } from 'docx-preview';
import type { Translations } from '../i18n';

interface WordViewerProps {
  bytes: Uint8Array;
  wordCount: number;
  t: Translations;
}

export const WordViewer: React.FC<WordViewerProps> = ({ bytes, wordCount, t }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const styleRef = useRef<HTMLDivElement>(null);

  const [fitWidth, setFitWidth] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [autoZoom, setAutoZoom] = useState(1);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    const bodyEl = bodyRef.current;
    const styleEl = styleRef.current;
    if (!bodyEl || !styleEl) return;

    let cancelled = false;
    setRenderError(null);
    bodyEl.innerHTML = '';
    styleEl.innerHTML = '';

    const arrayBuffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;

    renderAsync(arrayBuffer, bodyEl, styleEl, {
      className: 'docx',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      useBase64URL: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
    })
      .then(() => {
        if (cancelled) return;
        computeFitScale();
      })
      .catch((err) => {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bytes]);

  const computeFitScale = () => {
    const stage = stageRef.current;
    const body = bodyRef.current;
    if (!stage || !body) return;
    const section = body.querySelector('section.docx') as HTMLElement | null;
    if (!section) return;
    const pageWidth = section.offsetWidth || 794;
    const availWidth = Math.max(260, stage.clientWidth - 36);
    const next = Math.min(1.15, Math.max(0.45, availWidth / pageWidth));
    setAutoZoom(Number(next.toFixed(2)));
  };

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => computeFitScale());
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  const effectiveZoom = fitWidth ? autoZoom : zoom;

  return (
    <div className="viewer-column">
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <span className="muted">{t.wordsCount(wordCount)}</span>
        </div>
        <div className="toolbar-group">
          <button
            className={`btn-sm ${fitWidth ? 'active' : ''}`}
            onClick={() => setFitWidth((v) => !v)}
          >
            {t.fitWidth}
          </button>
          <button
            className="btn-sm"
            onClick={() => {
              setFitWidth(false);
              setZoom((s) => Math.max(0.5, Number((s - 0.1).toFixed(2))));
            }}
          >
            −
          </button>
          <span className="muted zoom-label">
            {fitWidth ? `${Math.round(autoZoom * 100)}%` : `${Math.round(zoom * 100)}%`}
          </span>
          <button
            className="btn-sm"
            onClick={() => {
              setFitWidth(false);
              setZoom((s) => Math.min(2.2, Number((s + 0.1).toFixed(2))));
            }}
          >
            +
          </button>
        </div>
      </div>

      {renderError && (
        <div className="error-banner">
          <span>{renderError}</span>
        </div>
      )}

      <div className="docx-stage" ref={stageRef}>
        <div ref={styleRef} />
        <div
          className="docx-zoom-box"
          style={{ zoom: effectiveZoom } as React.CSSProperties}
          ref={bodyRef}
        />
      </div>
    </div>
  );
};
