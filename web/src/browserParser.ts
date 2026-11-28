import mammoth from 'mammoth/mammoth.browser';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { extractXlsxStyles, type ExcelCellStyle, type WorkbookStyleMap } from './excelStyles';

export interface SlideRun {
  text: string;
  fontFamily?: string;
  fontSizePt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
}

export interface SlideParagraph {
  runs: SlideRun[];
  align?: 'left' | 'center' | 'right' | 'justify';
}

export interface RichSlideData {
  index: number;
  title: string;
  paragraphs: SlideParagraph[];
  notes: string;
}

export interface ParsedExcelWorkbook {
  kind: 'excel';
  fileName: string;
  sizeBytes: number;
  sheetNames: string[];
  workbook: XLSX.WorkBook;
  styles: WorkbookStyleMap;
  textPreview: string;
}

export interface ParsedWordDoc {
  kind: 'word';
  fileName: string;
  sizeBytes: number;
  bytes: Uint8Array;
  wordCount: number;
  textPreview: string;
}

export interface ParsedPdfDoc {
  kind: 'pdf';
  fileName: string;
  sizeBytes: number;
  bytes: Uint8Array;
  textPreview: string;
}

export interface ParsedPptxDoc {
  kind: 'pptx';
  fileName: string;
  sizeBytes: number;
  slides: RichSlideData[];
  totalSlides: number;
  textPreview: string;
}

export interface ParsedUnsupportedDoc {
  kind: 'unsupported';
  fileName: string;
  sizeBytes: number;
  reason: string;
  textPreview: string;
}

export type ClientParsedDocument =
  | ParsedPdfDoc
  | ParsedWordDoc
  | ParsedExcelWorkbook
  | ParsedPptxDoc
  | ParsedUnsupportedDoc;

export interface ExcelCellData {
  display: string;
  raw: string | number | boolean | null;
  isNumber: boolean;
  style?: ExcelCellStyle;
  rowSpan?: number;
  colSpan?: number;
  hidden?: boolean;
}

export interface SheetPageData {
  activeSheet: string;
  rows: ExcelCellData[][];
  colWidths: number[];
  rowHeights: (number | undefined)[];
  totalRows: number;
  totalCols: number;
  rowOffset: number;
  rowLimit: number;
}

function getExt(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

function formatFallbackValue(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) {
    return isNaN(v.getTime()) ? '' : v.toISOString().slice(0, 19).replace('T', ' ');
  }
  return String(v);
}

export function extractSheetPage(
  workbook: XLSX.WorkBook,
  styles: WorkbookStyleMap,
  sheetName: string,
  rowOffset = 0,
  rowLimit = 300,
): SheetPageData {
  const activeSheet = workbook.SheetNames.includes(sheetName)
    ? sheetName
    : workbook.SheetNames[0] ?? '';
  const sheet = activeSheet ? workbook.Sheets[activeSheet] : undefined;
  if (!sheet || !sheet['!ref']) {
    return {
      activeSheet,
      rows: [],
      colWidths: [],
      rowHeights: [],
      totalRows: 0,
      totalCols: 0,
      rowOffset: 0,
      rowLimit,
    };
  }

  const range = XLSX.utils.decode_range(sheet['!ref']);
  const totalRows = range.e.r - range.s.r + 1;
  const totalCols = Math.min(200, range.e.c - range.s.c + 1);
  const safeOffset = Math.max(0, rowOffset);
  const startR = range.s.r + safeOffset;
  const endR = Math.min(range.e.r, startR + rowLimit - 1);

  const sheetStyles = styles[activeSheet] ?? {};

  // Build merge lookup maps
  const mergeStart = new Map<string, { rowSpan: number; colSpan: number }>();
  const mergeCovered = new Set<string>();
  for (const m of sheet['!merges'] ?? []) {
    const rSpan = m.e.r - m.s.r + 1;
    const cSpan = m.e.c - m.s.c + 1;
    mergeStart.set(`${m.s.r}:${m.s.c}`, { rowSpan: rSpan, colSpan: cSpan });
    for (let r = m.s.r; r <= m.e.r; r++) {
      for (let c = m.s.c; c <= m.e.c; c++) {
        if (r !== m.s.r || c !== m.s.c) {
          mergeCovered.add(`${r}:${c}`);
        }
      }
    }
  }

  // Column widths in px
  const rawCols = sheet['!cols'] ?? [];
  const colWidths: number[] = [];
  for (let c = 0; c < totalCols; c++) {
    const colInfo = rawCols[range.s.c + c];
    if (colInfo?.wpx) {
      colWidths.push(Math.max(40, Math.min(480, Math.round(colInfo.wpx))));
    } else if (colInfo?.wch) {
      colWidths.push(Math.max(40, Math.min(480, Math.round(colInfo.wch * 8 + 16))));
    } else {
      colWidths.push(110);
    }
  }

  const rawRows = sheet['!rows'] ?? [];
  const rowHeights: (number | undefined)[] = [];
  const rows: ExcelCellData[][] = [];

  for (let r = startR; r <= endR; r++) {
    const rInfo = rawRows[r];
    if (rInfo?.hpx) {
      rowHeights.push(Math.max(20, Math.round(rInfo.hpx)));
    } else if (rInfo?.hpt) {
      rowHeights.push(Math.max(20, Math.round(rInfo.hpt * 1.333)));
    } else {
      rowHeights.push(undefined);
    }

    const rowCells: ExcelCellData[] = [];
    for (let c = range.s.c; c < range.s.c + totalCols; c++) {
      const key = `${r}:${c}`;
      if (mergeCovered.has(key)) {
        rowCells.push({ display: '', raw: null, isNumber: false, hidden: true });
        continue;
      }
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[addr] as XLSX.CellObject | undefined;
      const display = cell
        ? typeof cell.w === 'string'
          ? cell.w
          : formatFallbackValue(cell.v)
        : '';
      const raw =
        cell && (typeof cell.v === 'string' || typeof cell.v === 'number' || typeof cell.v === 'boolean')
          ? cell.v
          : cell?.v instanceof Date
            ? display
            : null;
      const merge = mergeStart.get(key);
      rowCells.push({
        display,
        raw,
        isNumber: cell?.t === 'n',
        style: sheetStyles[key],
        rowSpan: merge?.rowSpan,
        colSpan: merge?.colSpan,
      });
    }
    rows.push(rowCells);
  }

  return {
    activeSheet,
    rows,
    colWidths,
    rowHeights,
    totalRows,
    totalCols,
    rowOffset: safeOffset,
    rowLimit,
  };
}

function parsePptxParagraphs(xmlStr: string): SlideParagraph[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'application/xml');
  const pNodes = Array.from(doc.getElementsByTagName('a:p'));
  const paragraphs: SlideParagraph[] = [];

  for (const pNode of pNodes) {
    const pPr = pNode.getElementsByTagName('a:pPr')[0];
    const algnAttr = pPr?.getAttribute('algn');
    const align: SlideParagraph['align'] =
      algnAttr === 'ctr'
        ? 'center'
        : algnAttr === 'r'
          ? 'right'
          : algnAttr === 'just'
            ? 'justify'
            : algnAttr === 'l'
              ? 'left'
              : undefined;

    const runs: SlideRun[] = [];
    for (const child of Array.from(pNode.children)) {
      if (child.tagName !== 'a:r') continue;
      const tNode = child.getElementsByTagName('a:t')[0];
      const text = tNode?.textContent ?? '';
      if (!text) continue;

      const rPr = child.getElementsByTagName('a:rPr')[0];
      const run: SlideRun = { text };
      if (rPr) {
        const sz = rPr.getAttribute('sz');
        if (sz) {
          const pt = parseInt(sz, 10) / 100;
          if (!isNaN(pt) && pt > 0) run.fontSizePt = pt;
        }
        if (rPr.getAttribute('b') === '1' || rPr.getAttribute('b') === 'true') run.bold = true;
        if (rPr.getAttribute('i') === '1' || rPr.getAttribute('i') === 'true') run.italic = true;
        const u = rPr.getAttribute('u');
        if (u && u !== 'none') run.underline = true;

        const latin = rPr.getElementsByTagName('a:latin')[0]?.getAttribute('typeface');
        const ea = rPr.getElementsByTagName('a:ea')[0]?.getAttribute('typeface');
        const fontNames = [ea, latin].filter((f) => f && !f.startsWith('+'));
        if (fontNames.length > 0) run.fontFamily = fontNames.join(', ');

        const srgb = rPr.getElementsByTagName('a:srgbClr')[0]?.getAttribute('val');
        if (srgb && srgb.length === 6) run.color = `#${srgb}`;
      }
      runs.push(run);
    }

    const joined = runs.map((r) => r.text).join('').trim();
    if (joined) {
      paragraphs.push({ runs, align });
    }
  }
  return paragraphs;
}

export async function parseFileInBrowser(
  fileName: string,
  bytes: Uint8Array,
): Promise<ClientParsedDocument> {
  const ext = getExt(fileName);
  const sizeBytes = bytes.byteLength;

  if (ext === '.pdf') {
    return {
      kind: 'pdf',
      fileName,
      sizeBytes,
      bytes,
      textPreview: `PDF document: ${fileName} (${(sizeBytes / 1024).toFixed(1)} KB)`,
    };
  }

  if (ext === '.docx') {
    const arrayBuffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    let rawText = '';
    try {
      const textRes = await mammoth.extractRawText({ arrayBuffer });
      rawText = textRes.value.trim();
    } catch {
      rawText = '';
    }
    const wordCount = rawText ? rawText.split(/\s+/).length : 0;
    return {
      kind: 'word',
      fileName,
      sizeBytes,
      bytes,
      wordCount,
      textPreview: rawText.slice(0, 4000),
    };
  }

  if (['.xlsx', '.xls', '.xlsm', '.xlsb', '.ods', '.csv', '.tsv'].includes(ext)) {
    const [workbook, styles] = await Promise.all([
      Promise.resolve(XLSX.read(bytes, { type: 'array', cellDates: true, cellStyles: true })),
      ext === '.xlsx' || ext === '.xlsm' ? extractXlsxStyles(bytes) : Promise.resolve({}),
    ]);
    const firstSheet = workbook.SheetNames[0] ?? '';
    const page = extractSheetPage(workbook, styles, firstSheet, 0, 30);
    const previewLines = page.rows
      .map((r) => r.map((c) => c.display).join('\t'))
      .join('\n');
    return {
      kind: 'excel',
      fileName,
      sizeBytes,
      sheetNames: workbook.SheetNames,
      workbook,
      styles,
      textPreview: `Spreadsheet ${fileName} [${firstSheet}] (${page.totalRows} rows x ${page.totalCols} cols)\n${previewLines}`.slice(
        0,
        4000,
      ),
    };
  }

  if (ext === '.pptx') {
    const zip = await JSZip.loadAsync(bytes);
    const slideFiles = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        return na - nb;
      });

    const slides: RichSlideData[] = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const slideXml = await zip.files[slideFiles[i]].async('string');
      const paragraphs = parsePptxParagraphs(slideXml);

      const slideNum = slideFiles[i].match(/slide(\d+)\.xml/i)?.[1];
      let notes = '';
      if (slideNum) {
        const noteEntry = zip.files[`ppt/notesSlides/notesSlide${slideNum}.xml`];
        if (noteEntry) {
          const noteXml = await noteEntry.async('string');
          const noteParas = parsePptxParagraphs(noteXml);
          notes = noteParas
            .map((p) => p.runs.map((r) => r.text).join('').trim())
            .filter((t) => t && t !== slideNum)
            .join('\n');
        }
      }

      const firstText = paragraphs[0]?.runs.map((r) => r.text).join('').trim();
      slides.push({
        index: i + 1,
        title: firstText || `Slide ${i + 1}`,
        paragraphs,
        notes,
      });
    }

    const preview = slides
      .map(
        (s) =>
          `Slide ${s.index}: ${s.title}\n${s.paragraphs
            .slice(1)
            .map((p) => p.runs.map((r) => r.text).join(''))
            .join('\n')}`,
      )
      .join('\n\n')
      .slice(0, 4000);

    return {
      kind: 'pptx',
      fileName,
      sizeBytes,
      slides,
      totalSlides: slides.length,
      textPreview: preview,
    };
  }

  return {
    kind: 'unsupported',
    fileName,
    sizeBytes,
    reason: `Unsupported file format (${ext || 'unknown'}).`,
    textPreview: `Unsupported file: ${fileName}`,
  };
}
