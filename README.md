# Document Viewer (`agy-doc-viewer`)

**English** | [简体中文](./README.zh-CN.md)

A native **Antigravity 2.0 Custom File Viewer** plugin (`com.google.antigravity/ui` `file` entrypoint) for previewing Office documents and PDFs directly in the right side pane.

Click any **Word (`.docx`)**, **Excel / CSV (`.xlsx`, `.xls`, `.xlsm`, `.xlsb`, `.ods`, `.csv`, `.tsv`)**, **PDF (`.pdf`)**, or **PowerPoint (`.pptx`)** file link in a conversation or workspace file list, and Antigravity automatically opens and renders it in a right side pane tab—no standalone app window needed.

## Features

- **Zero-install runtime**: Both `dist/server.mjs` and `dist/index.html` are self-contained bundles—no `npm install` needed to use the plugin.
- **High-fidelity rendering**: Preserves fonts, font sizes, colors, merged cells, column widths, and page layout.
- **Bilingual UI (EN / 中文)**: Auto-detects Antigravity's locale with a one-click language switcher next to Reload.
- **Theme-aware & Chat-integrated**: Automatically matches Antigravity's Light/Dark theme, with **Attach to Chat** and **Summarize with AI** actions.
- **100% local & offline**: Reads files securely via Antigravity's `antigravity-file://` protocol (`resources/read`, up to 10 MiB) with zero external network requests.

## Supported Formats

| Format | Extensions | Capabilities |
| :--- | :--- | :--- |
| **Word** | `.docx` | High-fidelity OOXML layout via `docx-preview` (fonts, sizes, colors, tables, margins, headers/footers, embedded images), fit-to-width & zoom |
| **Excel / Spreadsheets** | `.xlsx`, `.xls`, `.xlsm`, `.xlsb`, `.ods`, `.csv`, `.tsv` | Multi-sheet tabs, cell fonts/colors/fills/alignment, merged cells, column widths & row heights, formatted values, sticky Row 1 header, row filter, pagination |
| **PDF** | `.pdf` | Native `pdfjs-dist` HiDPI Canvas rendering (inline worker, zero network), fit-to-width, zoom, page jump |
| **PowerPoint** | `.pptx` | Slide thumbnails, rich text formatting (fonts, sizes, bold/italic, colors, alignment), and speaker notes |

## Installation

Pre-built `dist/` artifacts are included, so no build step or `npm install` is required.

### Option 1: Download Release ZIP (Easiest)

1. Download `agy-doc-viewer-v1.1.0.zip` from [Releases](https://github.com/nkgyy/agy-doc-viewer/releases).
2. Extract it into your Antigravity plugins directory:
   - **Windows**: `%USERPROFILE%\.gemini\config\plugins\doc-viewer\`
   - **macOS / Linux**: `~/.gemini/config/plugins/doc-viewer/`

### Option 2: Clone directly into Antigravity's plugins folder

**Windows (PowerShell):**
```powershell
git clone https://github.com/nkgyy/agy-doc-viewer.git "$env:USERPROFILE\.gemini\config\plugins\doc-viewer"
```

**macOS / Linux:**
```bash
git clone https://github.com/nkgyy/agy-doc-viewer.git ~/.gemini/config/plugins/doc-viewer
```

### Option 3: Install via Antigravity CLI (`agy`)

```bash
git clone https://github.com/nkgyy/agy-doc-viewer.git
agy plugin install ./agy-doc-viewer
```

Antigravity 2.0 discovers plugins in `~/.gemini/config/plugins/` automatically without needing a restart.

## Development

```bash
npm install
npm run typecheck
npm run build
```

- `dist/index.html` — Single-file bundled MCP App UI (`text/html;profile=mcp-app`)
- `dist/server.mjs` — Self-contained Node.js stdio MCP server bundle

## License

MIT
