import JSZip from 'jszip';

export interface ExcelCellStyle {
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  fontStyle?: string;
  textDecoration?: string;
  color?: string;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  whiteSpace?: 'normal' | 'nowrap';
}

export type SheetStyleMap = Record<string, ExcelCellStyle>; // key: "r:c" (0-based)
export type WorkbookStyleMap = Record<string, SheetStyleMap>; // key: sheetName

function argbToCss(argb: string | null): string | undefined {
  if (!argb) return undefined;
  const clean = argb.trim().replace(/^#/, '');
  if (clean.length === 8) {
    // AARRGGBB
    const alpha = parseInt(clean.slice(0, 2), 16);
    if (alpha === 0) return undefined;
    return `#${clean.slice(2)}`;
  }
  if (clean.length === 6) {
    return `#${clean}`;
  }
  return undefined;
}

function colRefToIndex(colRef: string): number {
  let idx = 0;
  for (let i = 0; i < colRef.length; i++) {
    idx = idx * 26 + (colRef.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function cellRefToRC(ref: string): { r: number; c: number } | null {
  const m = ref.match(/^([A-Z]+)(\d+)$/i);
  if (!m) return null;
  return {
    r: parseInt(m[2], 10) - 1,
    c: colRefToIndex(m[1].toUpperCase()),
  };
}

function parseColorNode(el: Element | null, themeColors: string[]): string | undefined {
  if (!el) return undefined;
  const rgb = el.getAttribute('rgb');
  if (rgb) return argbToCss(rgb);
  const theme = el.getAttribute('theme');
  if (theme !== null) {
    const idx = parseInt(theme, 10);
    if (!isNaN(idx) && themeColors[idx]) {
      return themeColors[idx];
    }
  }
  return undefined;
}

const DEFAULT_THEME_COLORS = [
  '#ffffff', // 0 lt1
  '#000000', // 1 dk1
  '#e7e6e6', // 2 lt2
  '#44546a', // 3 dk2
  '#4472c4', // 4 accent1
  '#ed7d31', // 5 accent2
  '#a5a5a5', // 6 accent3
  '#ffc000', // 7 accent4
  '#5b9bd5', // 8 accent5
  '#70ad47', // 9 accent6
];

export async function extractXlsxStyles(bytes: Uint8Array): Promise<WorkbookStyleMap> {
  const result: WorkbookStyleMap = {};
  try {
    const zip = await JSZip.loadAsync(bytes);
    const stylesEntry = zip.files['xl/styles.xml'];
    const workbookEntry = zip.files['xl/workbook.xml'];
    const relsEntry = zip.files['xl/_rels/workbook.xml.rels'];
    if (!stylesEntry || !workbookEntry || !relsEntry) return result;

    const parser = new DOMParser();

    // Optional theme colors
    const themeColors = [...DEFAULT_THEME_COLORS];
    const themeEntry = zip.files['xl/theme/theme1.xml'];
    if (themeEntry) {
      const themeDoc = parser.parseFromString(await themeEntry.async('string'), 'application/xml');
      const scheme = themeDoc.getElementsByTagName('a:clrScheme')[0];
      if (scheme) {
        const order = ['a:lt1', 'a:dk1', 'a:lt2', 'a:dk2', 'a:accent1', 'a:accent2', 'a:accent3', 'a:accent4', 'a:accent5', 'a:accent6'];
        order.forEach((tag, i) => {
          const node = scheme.getElementsByTagName(tag)[0];
          const srgb = node?.getElementsByTagName('a:srgbClr')[0]?.getAttribute('val');
          const sys = node?.getElementsByTagName('a:sysClr')[0]?.getAttribute('lastClr');
          const hex = srgb || sys;
          if (hex && hex.length === 6) themeColors[i] = `#${hex}`;
        });
      }
    }

    // Parse xl/styles.xml
    const stylesDoc = parser.parseFromString(await stylesEntry.async('string'), 'application/xml');

    const fonts: Partial<ExcelCellStyle>[] = [];
    const fontsRoot = stylesDoc.getElementsByTagName('fonts')[0];
    if (fontsRoot) {
      for (const fontEl of Array.from(fontsRoot.children)) {
        const st: Partial<ExcelCellStyle> = {};
        const nameEl = fontEl.getElementsByTagName('name')[0];
        if (nameEl?.getAttribute('val')) st.fontFamily = nameEl.getAttribute('val')!;
        const szEl = fontEl.getElementsByTagName('sz')[0];
        if (szEl?.getAttribute('val')) st.fontSize = `${szEl.getAttribute('val')}pt`;
        if (fontEl.getElementsByTagName('b').length > 0) {
          const bVal = fontEl.getElementsByTagName('b')[0].getAttribute('val');
          if (bVal !== '0' && bVal !== 'false') st.fontWeight = '700';
        }
        if (fontEl.getElementsByTagName('i').length > 0) {
          const iVal = fontEl.getElementsByTagName('i')[0].getAttribute('val');
          if (iVal !== '0' && iVal !== 'false') st.fontStyle = 'italic';
        }
        const decorations: string[] = [];
        if (fontEl.getElementsByTagName('u').length > 0) decorations.push('underline');
        if (fontEl.getElementsByTagName('strike').length > 0) decorations.push('line-through');
        if (decorations.length > 0) st.textDecoration = decorations.join(' ');
        const colorEl = fontEl.getElementsByTagName('color')[0];
        const color = parseColorNode(colorEl ?? null, themeColors);
        if (color) st.color = color;
        fonts.push(st);
      }
    }

    const fills: (string | undefined)[] = [];
    const fillsRoot = stylesDoc.getElementsByTagName('fills')[0];
    if (fillsRoot) {
      for (const fillEl of Array.from(fillsRoot.children)) {
        const pat = fillEl.getElementsByTagName('patternFill')[0];
        if (pat && pat.getAttribute('patternType') === 'solid') {
          const fg = pat.getElementsByTagName('fgColor')[0];
          fills.push(parseColorNode(fg ?? null, themeColors));
        } else {
          fills.push(undefined);
        }
      }
    }

    const xfs: ExcelCellStyle[] = [];
    const cellXfsRoot = stylesDoc.getElementsByTagName('cellXfs')[0];
    if (cellXfsRoot) {
      for (const xf of Array.from(cellXfsRoot.children)) {
        const st: ExcelCellStyle = {};
        const fontId = parseInt(xf.getAttribute('fontId') ?? '', 10);
        if (!isNaN(fontId) && fonts[fontId]) {
          Object.assign(st, fonts[fontId]);
        }
        const fillId = parseInt(xf.getAttribute('fillId') ?? '', 10);
        if (!isNaN(fillId) && fills[fillId]) {
          st.backgroundColor = fills[fillId];
        }
        const align = xf.getElementsByTagName('alignment')[0];
        if (align) {
          const h = align.getAttribute('horizontal');
          if (h === 'left' || h === 'center' || h === 'right' || h === 'justify') {
            st.textAlign = h;
          }
          const v = align.getAttribute('vertical');
          if (v === 'top' || v === 'center' || v === 'bottom') {
            st.verticalAlign = v === 'center' ? 'middle' : v;
          }
          if (align.getAttribute('wrapText') === '1' || align.getAttribute('wrapText') === 'true') {
            st.whiteSpace = 'normal';
          }
        }
        xfs.push(st);
      }
    }

    // Map rId -> target path
    const relsDoc = parser.parseFromString(await relsEntry.async('string'), 'application/xml');
    const relMap = new Map<string, string>();
    for (const rel of Array.from(relsDoc.getElementsByTagName('Relationship'))) {
      const id = rel.getAttribute('Id');
      const target = rel.getAttribute('Target');
      if (id && target) {
        const normalized = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.?\//, '')}`;
        relMap.set(id, normalized);
      }
    }

    // Map sheet name -> worksheet XML
    const wbDoc = parser.parseFromString(await workbookEntry.async('string'), 'application/xml');
    for (const sheetEl of Array.from(wbDoc.getElementsByTagName('sheet'))) {
      const name = sheetEl.getAttribute('name');
      const rId =
        sheetEl.getAttribute('r:id') ??
        sheetEl.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      if (!name || !rId) continue;
      const targetPath = relMap.get(rId);
      if (!targetPath || !zip.files[targetPath]) continue;

      const sheetMap: SheetStyleMap = {};
      const sheetXml = await zip.files[targetPath].async('string');
      // Fast regex scan for <c r="A1" ... s="3"> to avoid heavy DOM parsing on huge sheets
      const cellTagRe = /<c\b([^>]*)>/g;
      let match: RegExpExecArray | null;
      while ((match = cellTagRe.exec(sheetXml)) !== null) {
        const attrs = match[1];
        const sMatch = attrs.match(/\bs="(\d+)"/);
        if (!sMatch) continue;
        const sIdx = parseInt(sMatch[1], 10);
        const st = xfs[sIdx];
        if (!st || Object.keys(st).length === 0) continue;
        const rMatch = attrs.match(/\br="([A-Z]+\d+)"/i);
        if (!rMatch) continue;
        const rc = cellRefToRC(rMatch[1]);
        if (rc) {
          sheetMap[`${rc.r}:${rc.c}`] = st;
        }
      }
      result[name] = sheetMap;
    }
  } catch {
    // Gracefully fall back to unstyled SheetJS rendering for non-xlsx formats (xls/csv/ods)
  }
  return result;
}
