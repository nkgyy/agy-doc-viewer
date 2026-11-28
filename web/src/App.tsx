import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  App as McpApp,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { categoryBadge, formatBytes } from './types';
import { detectDefaultLang, TRANSLATIONS, type Lang } from './i18n';
import {
  extractSheetPage,
  parseFileInBrowser,
  type ClientParsedDocument,
} from './browserParser';
import { PdfViewer } from './viewers/PdfViewer';
import { WordViewer } from './viewers/WordViewer';
import { ExcelViewer } from './viewers/ExcelViewer';
import { PptxViewer } from './viewers/PptxViewer';

interface FileDescriptor {
  name: string;
  resourceUri: string;
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export default function App() {
  const appRef = useRef<McpApp | null>(null);
  const loadedUriRef = useRef<string | null>(null);
  const pendingFileRef = useRef<FileDescriptor | null>(null);

  const [connected, setConnected] = useState(false);
  const [canMessage, setCanMessage] = useState(false);
  const [canUpdateContext, setCanUpdateContext] = useState(false);
  const [lang, setLang] = useState<Lang>(() => detectDefaultLang());
  const userChoseLangRef = useRef(false);
  const t = TRANSLATIONS[lang];

  const [fileDesc, setFileDesc] = useState<FileDescriptor | null>(null);
  const [doc, setDoc] = useState<ClientParsedDocument | null>(null);
  const [excelSheet, setExcelSheet] = useState<string>('');
  const [excelOffset, setExcelOffset] = useState<number>(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contextAttached, setContextAttached] = useState(false);

  const loadFromHostResource = useCallback(async (file: FileDescriptor, force = false) => {
    const app = appRef.current;
    if (!app) {
      pendingFileRef.current = file;
      return;
    }
    if (!force && loadedUriRef.current === file.resourceUri) {
      return;
    }

    loadedUriRef.current = file.resourceUri;
    setFileDesc(file);
    setLoading(true);
    setError(null);
    setContextAttached(false);

    try {
      // Antigravity intercepts resources/read for antigravity-file:// URIs
      // and returns a base64 blob (or text) directly from the host (max 10 MiB).
      const res = await app.readServerResource({ uri: file.resourceUri });
      const first = res.contents?.[0];
      if (!first) {
        throw new Error('Host returned empty file content.');
      }

      let bytes: Uint8Array;
      if ('blob' in first && typeof first.blob === 'string') {
        bytes = base64ToUint8Array(first.blob);
      } else if ('text' in first && typeof first.text === 'string') {
        bytes = new TextEncoder().encode(first.text);
      } else {
        throw new Error('Unexpected resource content format from host.');
      }

      const parsed = await parseFileInBrowser(file.name, bytes);
      setDoc(parsed);
      if (parsed.kind === 'excel') {
        setExcelSheet(parsed.sheetNames[0] ?? '');
        setExcelOffset(0);
      }
    } catch (err) {
      loadedUriRef.current = null;
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const app = new McpApp({ name: 'Document Viewer', version: '1.1.0' }, {});
    appRef.current = app;

    const handleFilePayload = (maybeFile: unknown) => {
      if (
        maybeFile &&
        typeof maybeFile === 'object' &&
        'name' in maybeFile &&
        'resourceUri' in maybeFile &&
        typeof (maybeFile as FileDescriptor).name === 'string' &&
        typeof (maybeFile as FileDescriptor).resourceUri === 'string'
      ) {
        loadFromHostResource(maybeFile as FileDescriptor);
      }
    };

    // Register handlers before connect() so no host notification is missed
    app.ontoolinput = ({ arguments: args }) => {
      handleFilePayload((args as { file?: unknown } | undefined)?.file);
    };

    app.ontoolresult = (result) => {
      const sc = result.structuredContent as { file?: unknown } | undefined;
      handleFilePayload(sc?.file);
    };

    app.onhostcontextchanged = (ctx) => {
      if (ctx.theme) applyDocumentTheme(ctx.theme);
      if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
      if (ctx.locale && !userChoseLangRef.current) {
        setLang(detectDefaultLang(ctx.locale));
      }
    };

    app
      .connect()
      .then(() => {
        setConnected(true);
        const ctx = app.getHostContext();
        if (ctx?.theme) applyDocumentTheme(ctx.theme);
        if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
        if (ctx?.locale && !userChoseLangRef.current) {
          setLang(detectDefaultLang(ctx.locale));
        }

        const caps = app.getHostCapabilities();
        setCanMessage(Boolean(caps?.message));
        setCanUpdateContext(Boolean(caps?.updateModelContext));

        if (pendingFileRef.current) {
          const queued = pendingFileRef.current;
          pendingFileRef.current = null;
          loadFromHostResource(queued);
        }
      })
      .catch((err) => {
        setError(`Failed to connect to host: ${err instanceof Error ? err.message : String(err)}`);
      });
  }, [loadFromHostResource]);

  const excelPage = useMemo(() => {
    if (!doc || doc.kind !== 'excel') return null;
    return extractSheetPage(doc.workbook, doc.styles, excelSheet, excelOffset, 300);
  }, [doc, excelSheet, excelOffset]);

  const handleAttachContext = async () => {
    if (!doc || !appRef.current) return;
    try {
      await appRef.current.updateModelContext({
        content: [
          {
            type: 'text',
            text: `Currently viewing file: ${doc.fileName}\n\n${doc.textPreview}`,
          },
        ],
      });
      setContextAttached(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAskAi = async () => {
    if (!doc || !appRef.current) return;
    try {
      await appRef.current.sendMessage({
        role: 'user',
        content: [
          {
            type: 'text',
            text: t.summarizePrompt(doc.fileName),
          },
        ],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const toggleLang = () => {
    userChoseLangRef.current = true;
    setLang((prev) => (prev === 'zh' ? 'en' : 'zh'));
  };

  const badge = doc
    ? categoryBadge(doc.kind === 'unsupported' ? 'unknown' : doc.kind)
    : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          {doc && badge ? (
            <div className="doc-title-bar">
              <span className="file-badge" style={{ backgroundColor: badge.color }}>
                {badge.label}
              </span>
              <span className="doc-name" title={doc.fileName}>
                {doc.fileName}
              </span>
              <span className="muted doc-size">{formatBytes(doc.sizeBytes)}</span>
            </div>
          ) : (
            <span className="app-brand">{fileDesc?.name ?? t.appTitle}</span>
          )}
        </div>

        <div className="topbar-right">
          <button
            className="btn-sm"
            onClick={toggleLang}
            title={t.langToggleTitle}
          >
            {t.langToggle}
          </button>
          {fileDesc && (
            <button
              className="btn-sm"
              onClick={() => loadFromHostResource(fileDesc, true)}
              title={t.reloadTitle}
            >
              {t.reload}
            </button>
          )}
          {doc && canUpdateContext && (
            <button
              className={`btn-sm ${contextAttached ? 'active' : ''}`}
              onClick={handleAttachContext}
              title={t.attachToChatTitle}
            >
              {contextAttached ? t.attached : t.attachToChat}
            </button>
          )}
          {doc && canMessage && (
            <button className="btn-sm btn-primary" onClick={handleAskAi}>
              {t.summarizeWithAi}
            </button>
          )}
        </div>
      </header>

      <main className="viewer-main">
        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button className="btn-sm" onClick={() => setError(null)}>
              {t.dismiss}
            </button>
          </div>
        )}

        {loading || (!doc && !error) ? (
          <div className="viewer-empty">
            <div className="spinner" />
            <p className="muted">
              {fileDesc
                ? t.loadingFile(fileDesc.name)
                : connected
                  ? t.waitingForFile
                  : t.connecting}
            </p>
          </div>
        ) : !doc ? null : doc.kind === 'pdf' ? (
          <PdfViewer fileName={doc.fileName} bytes={doc.bytes} t={t} />
        ) : doc.kind === 'word' ? (
          <WordViewer bytes={doc.bytes} wordCount={doc.wordCount} t={t} />
        ) : doc.kind === 'excel' && excelPage ? (
          <ExcelViewer
            sheetNames={doc.sheetNames}
            activeSheet={excelPage.activeSheet}
            rows={excelPage.rows}
            colWidths={excelPage.colWidths}
            rowHeights={excelPage.rowHeights}
            totalRows={excelPage.totalRows}
            totalCols={excelPage.totalCols}
            rowOffset={excelPage.rowOffset}
            rowLimit={excelPage.rowLimit}
            t={t}
            onSelectSheet={(sheetName) => {
              setExcelSheet(sheetName);
              setExcelOffset(0);
            }}
            onChangePage={(rowOffset) => setExcelOffset(rowOffset)}
          />
        ) : doc.kind === 'pptx' ? (
          <PptxViewer slides={doc.slides} t={t} />
        ) : doc.kind === 'unsupported' ? (
          <div className="viewer-empty">
            <h3>{t.cannotPreview(doc.fileName)}</h3>
            <p className="muted">{doc.reason}</p>
          </div>
        ) : null}
      </main>
    </div>
  );
}
