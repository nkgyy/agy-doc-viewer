export type FileCategory =
  | 'pdf'
  | 'word'
  | 'excel'
  | 'pptx'
  | 'markdown'
  | 'image'
  | 'text'
  | 'unknown';

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: string;
  ext: string;
  category: FileCategory;
}

export interface DirectoryListing {
  currentDir: string;
  parentDir: string | null;
  entries: FileEntry[];
  quickPaths: { label: string; path: string }[];
}

export interface RecentItem {
  path: string;
  name: string;
  category: FileCategory;
  openedAt: string;
}

export interface OutlineItem {
  level: number;
  text: string;
  id: string;
}

export interface SlideData {
  index: number;
  title: string;
  paragraphs: string[];
  notes: string;
}

export type ParsedDocument =
  | {
      kind: 'pdf';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      chunked: boolean;
      base64?: string;
      chunkSize?: number;
      totalChunks?: number;
      textPreview: string;
    }
  | {
      kind: 'word';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      html: string;
      wordCount: number;
      outline: OutlineItem[];
      warnings: string[];
      textPreview: string;
    }
  | {
      kind: 'excel';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      sheetNames: string[];
      activeSheet: string;
      rows: (string | number | boolean | null)[][];
      totalRows: number;
      totalCols: number;
      rowOffset: number;
      rowLimit: number;
      merges: { s: { r: number; c: number }; e: { r: number; c: number } }[];
      textPreview: string;
    }
  | {
      kind: 'pptx';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      slides: SlideData[];
      totalSlides: number;
      textPreview: string;
    }
  | {
      kind: 'markdown';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      raw: string;
      html: string;
      outline: OutlineItem[];
      lineCount: number;
      textPreview: string;
    }
  | {
      kind: 'image';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      mimeType: string;
      dataUrl: string;
      textPreview: string;
    }
  | {
      kind: 'text';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      content: string;
      language: string;
      lineCount: number;
      truncated: boolean;
      textPreview: string;
    }
  | {
      kind: 'unsupported';
      filePath: string;
      fileName: string;
      sizeBytes: number;
      ext: string;
      reason: string;
      textPreview: string;
    };

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function categoryBadge(cat: FileCategory): { label: string; color: string } {
  switch (cat) {
    case 'pdf':
      return { label: 'PDF', color: '#ef4444' };
    case 'word':
      return { label: 'DOC', color: '#2563eb' };
    case 'excel':
      return { label: 'XLS', color: '#16a34a' };
    case 'pptx':
      return { label: 'PPT', color: '#ea580c' };
    case 'markdown':
      return { label: 'MD', color: '#7c3aed' };
    case 'image':
      return { label: 'IMG', color: '#0891b2' };
    case 'text':
      return { label: 'TXT', color: '#64748b' };
    default:
      return { label: 'FILE', color: '#94a3b8' };
  }
}
