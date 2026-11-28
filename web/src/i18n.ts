export type Lang = 'zh' | 'en';

export interface Translations {
  appTitle: string;
  langToggle: string;
  langToggleTitle: string;
  reload: string;
  reloadTitle: string;
  attachToChat: string;
  attachToChatTitle: string;
  attached: string;
  summarizeWithAi: string;
  summarizePrompt: (fileName: string) => string;
  dismiss: string;
  loadingFile: (fileName: string) => string;
  waitingForFile: string;
  connecting: string;
  cannotPreview: (fileName: string) => string;
  // PDF
  prevPage: string;
  nextPage: string;
  fitWidth: string;
  auto: string;
  rendering: string;
  pdfRenderFailed: (fileName: string, err: string) => string;
  // Word
  wordsCount: (count: number) => string;
  outline: string;
  notesCount: (count: number) => string;
  // Excel
  filterRowsPlaceholder: string;
  freezeRow1: string;
  rowsRange: (start: number, end: number, total: number, cols: number) => string;
  emptySheet: string;
  // PPTX
  prevSlide: string;
  nextSlide: string;
  slideCounter: (current: number, total: number) => string;
  slideBadge: (index: number) => string;
  speakerNotes: string;
  noSlides: string;
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  en: {
    appTitle: 'Document Viewer',
    langToggle: '中文',
    langToggleTitle: 'Switch to Chinese (切换到中文)',
    reload: 'Reload',
    reloadTitle: 'Reload file',
    attachToChat: 'Attach to Chat',
    attachToChatTitle: 'Attach current document preview to your next chat message',
    attached: 'Attached',
    summarizeWithAi: 'Summarize with AI',
    summarizePrompt: (fileName) =>
      `Please summarize the document "${fileName}" that I am viewing in the side pane.`,
    dismiss: 'Dismiss',
    loadingFile: (fileName) => `Loading ${fileName}...`,
    waitingForFile: 'Waiting for file from Antigravity...',
    connecting: 'Connecting to Antigravity...',
    cannotPreview: (fileName) => `Cannot Preview ${fileName}`,
    prevPage: 'Prev',
    nextPage: 'Next',
    fitWidth: 'Fit Width',
    auto: 'Auto',
    rendering: 'Rendering...',
    pdfRenderFailed: (fileName, err) => `Failed to render PDF (${fileName}): ${err}`,
    wordsCount: (count) => `${count.toLocaleString()} words`,
    outline: 'Outline',
    notesCount: (count) => `${count} note(s)`,
    filterRowsPlaceholder: 'Filter visible rows...',
    freezeRow1: 'Freeze Row 1',
    rowsRange: (start, end, total, cols) =>
      `Rows ${start}–${end} of ${total.toLocaleString()} · ${cols} cols`,
    emptySheet: 'This sheet is empty.',
    prevSlide: 'Prev Slide',
    nextSlide: 'Next Slide',
    slideCounter: (current, total) => `Slide ${current} / ${total}`,
    slideBadge: (index) => `Slide ${index}`,
    speakerNotes: 'Speaker Notes',
    noSlides: 'No slides found in this presentation.',
  },
  zh: {
    appTitle: '文档预览',
    langToggle: 'EN',
    langToggleTitle: '切换为英文 (Switch to English)',
    reload: '重新加载',
    reloadTitle: '重新加载文件',
    attachToChat: '附加到对话',
    attachToChatTitle: '将当前文档内容附加到下一条对话消息中',
    attached: '已附加',
    summarizeWithAi: 'AI 总结',
    summarizePrompt: (fileName) => `请总结我正在右侧边栏查看的文档「${fileName}」。`,
    dismiss: '关闭',
    loadingFile: (fileName) => `正在加载 ${fileName}...`,
    waitingForFile: '等待从 Antigravity 打开文件...',
    connecting: '正在连接 Antigravity...',
    cannotPreview: (fileName) => `无法预览 ${fileName}`,
    prevPage: '上一页',
    nextPage: '下一页',
    fitWidth: '适应宽度',
    auto: '自适应',
    rendering: '渲染中...',
    pdfRenderFailed: (fileName, err) => `PDF 渲染失败 (${fileName})：${err}`,
    wordsCount: (count) => `${count.toLocaleString()} 词`,
    outline: '大纲',
    notesCount: (count) => `${count} 条提示`,
    filterRowsPlaceholder: '筛选当前页内容...',
    freezeRow1: '冻结首行',
    rowsRange: (start, end, total, cols) =>
      `第 ${start}–${end} 行（共 ${total.toLocaleString()} 行）· ${cols} 列`,
    emptySheet: '当前工作表为空。',
    prevSlide: '上一页',
    nextSlide: '下一页',
    slideCounter: (current, total) => `第 ${current} / ${total} 页`,
    slideBadge: (index) => `第 ${index} 页`,
    speakerNotes: '演讲者备注',
    noSlides: '此演示文稿中未找到幻灯片。',
  },
};

export function detectDefaultLang(hostLocale?: string): Lang {
  const loc = (hostLocale || (typeof navigator !== 'undefined' ? navigator.language : '') || '').toLowerCase();
  return loc.startsWith('zh') ? 'zh' : 'en';
}
