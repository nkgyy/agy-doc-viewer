import React, { useState } from 'react';

interface ImageViewerProps {
  fileName: string;
  dataUrl: string;
  mimeType: string;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({ fileName, dataUrl, mimeType }) => {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [checker, setChecker] = useState(true);

  return (
    <div className="viewer-column">
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <span className="muted">{mimeType}</span>
        </div>
        <div className="toolbar-group">
          <button className="btn-sm" onClick={() => setZoom((z) => Math.max(0.2, z - 0.2))}>
            −
          </button>
          <span className="muted zoom-label">{Math.round(zoom * 100)}%</span>
          <button className="btn-sm" onClick={() => setZoom((z) => Math.min(5, z + 0.2))}>
            +
          </button>
          <button className="btn-sm" onClick={() => { setZoom(1); setRotation(0); }}>
            Reset
          </button>
          <button className="btn-sm" onClick={() => setRotation((r) => (r + 90) % 360)}>
            Rotate
          </button>
          <button
            className={`btn-sm ${checker ? 'active' : ''}`}
            onClick={() => setChecker((v) => !v)}
          >
            Grid
          </button>
        </div>
      </div>

      <div className={`image-stage ${checker ? 'checker-bg' : ''}`}>
        <img
          src={dataUrl}
          alt={fileName}
          style={{
            transform: `scale(${zoom}) rotate(${rotation}deg)`,
            transition: 'transform 0.15s ease',
            maxWidth: zoom === 1 ? '100%' : 'none',
            maxHeight: zoom === 1 ? '100%' : 'none',
          }}
        />
      </div>
    </div>
  );
};
