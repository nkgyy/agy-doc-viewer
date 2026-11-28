import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import * as pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs';
import type { Translations } from '../i18n';

// Run PDF.js worker inline in main thread so it works under strict default-src 'none' CSP
(globalThis as unknown as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;

interface PdfViewerProps {
  fileName: string;
  bytes: Uint8Array | null;
  loadingProgress?: string | null;
  t: Translations;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({ fileName, bytes, loadingProgress, t }) => {
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.25);
  const [fitWidth, setFitWidth] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  useEffect(() => {
    if (!bytes) {
      setPdfDoc(null);
      setNumPages(0);
      return;
    }
    let cancelled = false;
    setError(null);
    const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          doc.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage(1);
        setPageInput('1');
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
      loadingTask.destroy();
    };
  }, [bytes]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;
      setRendering(true);
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled) return;

        let targetScale = scale;
        if (fitWidth && containerRef.current) {
          const baseViewport = page.getViewport({ scale: 1 });
          const availWidth = Math.max(240, containerRef.current.clientWidth - 48);
          targetScale = Math.min(2.5, Math.max(0.5, availWidth / baseViewport.width));
        }

        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale: targetScale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (!cancelled && (err as { name?: string })?.name !== 'RenderingCancelledException') {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, currentPage, scale, fitWidth]);

  const goToPage = (p: number) => {
    const clamped = Math.max(1, Math.min(numPages || 1, p));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
  };

  if (loadingProgress) {
    return (
      <div className="viewer-empty">
        <div className="spinner" />
        <p>{loadingProgress}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="viewer-empty error">
        <p>{t.pdfRenderFailed(fileName, error)}</p>
      </div>
    );
  }

  return (
    <div className="viewer-column">
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <button
            className="btn-sm"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            title={t.prevPage}
          >
            {t.prevPage}
          </button>
          <form
            className="page-jump"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (!isNaN(parsed)) goToPage(parsed);
            }}
          >
            <input
              type="text"
              className="page-input"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="Page number"
            />
            <span className="muted">/ {numPages || '—'}</span>
          </form>
          <button
            className="btn-sm"
            disabled={currentPage >= numPages}
            onClick={() => goToPage(currentPage + 1)}
            title={t.nextPage}
          >
            {t.nextPage}
          </button>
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
              setScale((s) => Math.max(0.5, Number((s - 0.2).toFixed(2))));
            }}
          >
            −
          </button>
          <span className="muted zoom-label">{fitWidth ? t.auto : `${Math.round(scale * 100)}%`}</span>
          <button
            className="btn-sm"
            onClick={() => {
              setFitWidth(false);
              setScale((s) => Math.min(3, Number((s + 0.2).toFixed(2))));
            }}
          >
            +
          </button>
        </div>
      </div>

      <div className="pdf-stage" ref={containerRef}>
        {rendering && <div className="pdf-rendering-pill">{t.rendering}</div>}
        <canvas ref={canvasRef} className="pdf-canvas" />
      </div>
    </div>
  );
};
