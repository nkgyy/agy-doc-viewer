import React, { useState } from 'react';
import type { RichSlideData } from '../browserParser';
import type { Translations } from '../i18n';

interface PptxViewerProps {
  slides: RichSlideData[];
  t: Translations;
}

export const PptxViewer: React.FC<PptxViewerProps> = ({ slides, t }) => {
  const [current, setCurrent] = useState(0);
  const slide = slides[current];

  if (slides.length === 0) {
    return (
      <div className="viewer-empty">
        <p>{t.noSlides}</p>
      </div>
    );
  }

  return (
    <div className="viewer-column">
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <button
            className="btn-sm"
            disabled={current <= 0}
            onClick={() => setCurrent((i) => Math.max(0, i - 1))}
          >
            {t.prevSlide}
          </button>
          <span className="muted">{t.slideCounter(current + 1, slides.length)}</span>
          <button
            className="btn-sm"
            disabled={current >= slides.length - 1}
            onClick={() => setCurrent((i) => Math.min(slides.length - 1, i + 1))}
          >
            {t.nextSlide}
          </button>
        </div>
      </div>

      <div className="pptx-layout">
        <aside className="pptx-thumbs">
          {slides.map((s, idx) => (
            <button
              key={s.index}
              className={`pptx-thumb ${idx === current ? 'active' : ''}`}
              onClick={() => setCurrent(idx)}
            >
              <span className="pptx-thumb-num">{s.index}</span>
              <span className="pptx-thumb-title">{s.title}</span>
            </button>
          ))}
        </aside>

        <div className="pptx-stage">
          <div className="slide-card">
            <div className="slide-badge">{t.slideBadge(slide.index)}</div>
            <div className="slide-body">
              {slide.paragraphs.map((p, pIdx) => (
                <p
                  key={pIdx}
                  className={pIdx === 0 ? 'slide-para-first' : 'slide-para'}
                  style={{ textAlign: p.align }}
                >
                  {p.runs.map((run, rIdx) => (
                    <span
                      key={rIdx}
                      style={{
                        fontFamily: run.fontFamily,
                        fontSize: run.fontSizePt ? `${run.fontSizePt}pt` : undefined,
                        fontWeight: run.bold ? 700 : undefined,
                        fontStyle: run.italic ? 'italic' : undefined,
                        textDecoration: run.underline ? 'underline' : undefined,
                        color: run.color,
                      }}
                    >
                      {run.text}
                    </span>
                  ))}
                </p>
              ))}
            </div>
          </div>
          {slide.notes && (
            <div className="slide-notes">
              <div className="slide-notes-label">{t.speakerNotes}</div>
              <p style={{ whiteSpace: 'pre-wrap' }}>{slide.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
