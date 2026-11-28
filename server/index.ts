import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_URI = 'ui://doc-viewer/app.html';
const APP_MIME = 'text/html;profile=mcp-app';

const CLAIMED_EXTENSIONS = [
  '.docx',
  '.xlsx',
  '.xls',
  '.xlsm',
  '.xlsb',
  '.ods',
  '.csv',
  '.tsv',
  '.pdf',
  '.pptx',
];

function loadAppHtml(): string {
  const override = process.env.DOC_VIEWER_APP_HTML;
  const candidates = [
    override,
    path.join(__dirname, 'index.html'),
    path.join(__dirname, '..', 'dist', 'index.html'),
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf-8');
    }
  }
  return `<!doctype html><html><body><h2>Document Viewer UI not built yet.</h2><p>Run <code>npm run build</code> in the plugin directory.</p></body></html>`;
}

const server = new McpServer({
  name: 'doc-viewer',
  version: '1.1.0',
});

// Register the self-contained MCP App HTML resource
server.registerResource(
  'Document File Viewer',
  APP_URI,
  {
    description:
      'Native Antigravity side-pane file viewer for Word (.docx), Excel (.xlsx/.xls/.csv), PDF (.pdf), and PowerPoint (.pptx).',
    mimeType: APP_MIME,
    _meta: {
      ui: {
        prefersBorder: false,
      },
    },
  },
  async () => ({
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME,
        text: loadAppHtml(),
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  }),
);

// Host-invoked custom file viewer entrypoint.
// When a user clicks any matching file link in a conversation or workspace,
// Antigravity opens this viewer directly in a right side pane tab and passes:
//   { file: { name: "report.docx", resourceUri: "antigravity-file://<uuid>/report.docx" } }
server.registerTool(
  'view_document',
  {
    title: 'Document Viewer',
    description:
      'Renders Word (.docx), Excel (.xlsx/.xls/.xlsm/.xlsb/.ods/.csv/.tsv), PDF (.pdf), and PowerPoint (.pptx) files directly in the Antigravity right side pane when clicked.',
    inputSchema: {
      file: z
        .object({
          name: z.string(),
          resourceUri: z.string(),
        })
        .optional()
        .describe('File descriptor supplied automatically by Antigravity when opening a file.'),
    },
    _meta: {
      ui: {
        resourceUri: APP_URI,
      },
      'com.google.antigravity/ui': {
        entrypoints: [
          {
            type: 'file',
            title: 'Document Viewer',
            extensions: CLAIMED_EXTENSIONS,
          },
        ],
      },
    },
  },
  async ({ file }) => {
    const label = file ? `Viewing ${file.name} in Antigravity side pane.` : 'Document Viewer ready.';
    return {
      content: [{ type: 'text', text: label }],
      structuredContent: {
        file: file ?? null,
      },
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Document Viewer MCP server fatal error:', err);
  process.exit(1);
});
