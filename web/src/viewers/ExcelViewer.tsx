import React, { useMemo, useState } from 'react';
import type { Translations } from '../i18n';
import type { ExcelCellData } from '../browserParser';

interface ExcelViewerProps {
  sheetNames: string[];
  activeSheet: string;
  rows: ExcelCellData[][];
  colWidths: number[];
  rowHeights: (number | undefined)[];
  totalRows: number;
  totalCols: number;
  rowOffset: number;
  rowLimit: number;
  t: Translations;
  onSelectSheet: (sheetName: string) => void;
  onChangePage: (rowOffset: number) => void;
}

function colIndexToLetter(index: number): string {
  let n = index;
  let s = '';
  while (n >= 0) {
    s = String.fromCharCode((n % 26) + 65) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
}

export const ExcelViewer: React.FC<ExcelViewerProps> = ({
  sheetNames,
  activeSheet,
  rows,
  colWidths,
  rowHeights,
  totalRows,
  totalCols,
  rowOffset,
  rowLimit,
  t,
  onSelectSheet,
  onChangePage,
}) => {
  const [filter, setFilter] = useState('');
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number; value: string } | null>(
    null,
  );
  const [freezeHeader, setFreezeHeader] = useState(true);

  const filteredRows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) {
      return rows.map((row, idx) => ({
        row,
        origIndex: rowOffset + idx,
        height: rowHeights[idx],
      }));
    }
    return rows
      .map((row, idx) => ({
        row,
        origIndex: rowOffset + idx,
        height: rowHeights[idx],
      }))
      .filter(({ row }) =>
        row.some((cell) => !cell.hidden && cell.display.toLowerCase().includes(q)),
      );
  }, [rows, rowHeights, filter, rowOffset]);

  const hasPrev = rowOffset > 0;
  const hasNext = rowOffset + rowLimit < totalRows;
  const shownEnd = Math.min(totalRows, rowOffset + rows.length);

  return (
    <div className="viewer-column">
      <div className="viewer-toolbar">
        <div className="toolbar-group">
          <input
            type="text"
            className="search-input"
            placeholder={t.filterRowsPlaceholder}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <button
            className={`btn-sm ${freezeHeader ? 'active' : ''}`}
            onClick={() => setFreezeHeader((v) => !v)}
          >
            {t.freezeRow1}
          </button>
        </div>

        <div className="toolbar-group">
          <span className="muted">
            {t.rowsRange(totalRows === 0 ? 0 : rowOffset + 1, shownEnd, totalRows, totalCols)}
          </span>
          {(hasPrev || hasNext) && (
            <>
              <button
                className="btn-sm"
                disabled={!hasPrev}
                onClick={() => onChangePage(Math.max(0, rowOffset - rowLimit))}
              >
                {t.prevPage}
              </button>
              <button
                className="btn-sm"
                disabled={!hasNext}
                onClick={() => onChangePage(rowOffset + rowLimit)}
              >
                {t.nextPage}
              </button>
            </>
          )}
        </div>
      </div>

      {selectedCell && (
        <div className="formula-bar">
          <span className="cell-ref">
            {colIndexToLetter(selectedCell.c)}
            {selectedCell.r + 1}
          </span>
          <span className="cell-val">{selectedCell.value}</span>
        </div>
      )}

      <div className="excel-scroll">
        {totalRows === 0 ? (
          <div className="viewer-empty">
            <p>{t.emptySheet}</p>
          </div>
        ) : (
          <table className="excel-table">
            <colgroup>
              <col style={{ width: '44px' }} />
              {colWidths.map((w, idx) => (
                <col key={idx} style={{ width: `${w}px` }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th className="row-num-col">#</th>
                {Array.from({ length: totalCols }, (_, c) => (
                  <th key={c}>{colIndexToLetter(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map(({ row, origIndex, height }, i) => {
                const isFirstRow = freezeHeader && origIndex === 0;
                return (
                  <tr
                    key={`${origIndex}-${i}`}
                    className={isFirstRow ? 'excel-header-row' : ''}
                    style={height ? { height: `${height}px` } : undefined}
                  >
                    <td className="row-num-col">{origIndex + 1}</td>
                    {row.map((cell, c) => {
                      if (cell.hidden) return null;
                      const isSelected = selectedCell?.r === origIndex && selectedCell?.c === c;
                      const st = cell.style;
                      const inlineStyle: React.CSSProperties = {
                        fontFamily: st?.fontFamily,
                        fontSize: st?.fontSize,
                        fontWeight: st?.fontWeight,
                        fontStyle: st?.fontStyle,
                        textDecoration: st?.textDecoration,
                        color: st?.color,
                        backgroundColor: st?.backgroundColor,
                        textAlign: st?.textAlign ?? (cell.isNumber ? 'right' : undefined),
                        verticalAlign: st?.verticalAlign,
                        whiteSpace: st?.whiteSpace,
                      };
                      return (
                        <td
                          key={c}
                          rowSpan={cell.rowSpan}
                          colSpan={cell.colSpan}
                          className={`${cell.isNumber ? 'num-cell' : ''} ${isSelected ? 'selected-cell' : ''}`}
                          style={inlineStyle}
                          onClick={() =>
                            setSelectedCell({ r: origIndex, c, value: cell.display })
                          }
                          title={cell.display}
                        >
                          {cell.display}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {sheetNames.length > 1 && (
        <div className="sheet-tabs">
          {sheetNames.map((name) => (
            <button
              key={name}
              className={`sheet-tab ${name === activeSheet ? 'active' : ''}`}
              onClick={() => {
                setSelectedCell(null);
                setFilter('');
                onSelectSheet(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
