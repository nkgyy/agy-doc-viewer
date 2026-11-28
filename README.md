# Document Viewer (File Viewer Plugin for Antigravity 2.0)

A native **Antigravity 2.0 Custom File Viewer** plugin (`com.google.antigravity/ui` `file` entrypoint).

Click any **Word (`.docx`)**, **Excel / CSV (`.xlsx`, `.xls`, `.xlsm`, `.xlsb`, `.ods`, `.csv`, `.tsv`)**, **PDF (`.pdf`)**, or **PowerPoint (`.pptx`)** file link in a conversation (or workspace file list), and Antigravity automatically opens and renders it directly in a **right side pane tab**—no standalone app window needed.

## How It Works

- Declares a `file` entrypoint in `server/index.ts` claiming `.docx`, `.xlsx`, `.xls`, `.xlsm`, `.xlsb`, `.ods`, `.csv`, `.tsv`, `.pdf`, and `.pptx`.
- When you click a matching file in Antigravity 2.0, the host opens a right side pane tab with this plugin's icon and passes `{ file: { name, resourceUri: "antigravity-file://<uuid>/..." } }`.
- The sandboxed viewer reads the file bytes directly from Antigravity via `resources/read` (`antigravity-file://`, up to 10 MiB) and renders it 100% locally in the iframe with zero external network requests.

## Supported Formats

| Format | Extensions | Features |
| :--- | :--- | :--- |
| **Word** | `.docx` | Rich HTML rendering (headings, tables, lists, embedded images), clickable Outline TOC, font size controls |
| **Excel / Spreadsheets** | `.xlsx`, `.xls`, `.xlsm`, `.xlsb`, `.ods`, `.csv`, `.tsv` | Multi-sheet tabs, sticky Row 1 header, row filter, cell value bar, pagination |
| **PDF** | `.pdf` | Native `pdfjs-dist` Canvas rendering (inline worker, zero network), fit-to-width, zoom, page jump |
| **PowerPoint** | `.pptx` | Slide thumbnails, bullet view, and speaker notes |
