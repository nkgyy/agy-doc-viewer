# Document Viewer（`agy-doc-viewer`）

[English](./README.md) | **简体中文**

专为 **Antigravity 2.0 独立桌面端** 打造的原生**右侧边栏文件预览插件**（基于 `com.google.antigravity/ui` `file` 入口）。

在对话或工作区文件列表中直接点击 **Word（`.docx`）**、**Excel / 表格（`.xlsx`、`.xls`、`.xlsm`、`.xlsb`、`.ods`、`.csv`、`.tsv`）**、**PDF（`.pdf`）** 或 **PowerPoint（`.pptx`）** 文件，Antigravity 会自动在右侧边栏标签页中打开并高保真渲染，无需打开独立应用窗口。

## 核心特性

- **零依赖开箱即用**：`dist/server.mjs` 与 `dist/index.html` 均为单文件完整打包，安装后无需执行 `npm install`。
- **高保真排版还原**：保留原文字体、字号、颜色、合并单元格、列宽行高与页面布局。
- **内置中 / 英双语界面**：自动适配 Antigravity 语言设置，并可在顶部工具栏一键切换中英文。
- **主题自适应 & 对话联动**：自动同步 Antigravity 明/暗主题，支持 **附加到对话（Attach to Chat）** 与 **AI 总结（Summarize with AI）**。
- **纯本地离线解析**：通过 Antigravity 原生 `antigravity-file://` 协议（`resources/read`，最大 10 MiB）安全读取文件，零外部网络请求。

## 支持格式

| 格式 | 扩展名 | 支持能力 |
| :--- | :--- | :--- |
| **Word** | `.docx` | 基于 `docx-preview` 的高保真 OOXML 渲染（保留字体、字号、颜色、表格、页边距、页眉页脚与内嵌图片），支持适应宽度与缩放 |
| **Excel / 表格** | `.xlsx`, `.xls`, `.xlsm`, `.xlsb`, `.ods`, `.csv`, `.tsv` | 多工作表切换、单元格字体/颜色/填充/对齐、合并单元格、列宽与行高、原生数字格式显示、冻结首行、行筛选与分页 |
| **PDF** | `.pdf` | 基于 `pdfjs-dist` 的高清 Canvas 渲染（内联 worker、零外网请求），支持适应宽度、缩放与跳页 |
| **PowerPoint** | `.pptx` | 幻灯片缩略图导航、富文本格式（字体、字号、粗体/斜体、颜色、对齐）与演讲者备注 |

## 安装方式

仓库与 Release 中均已包含预构建的 `dist/` 产物，无需编译或安装依赖。

### 方式一：下载 Release 压缩包（最简单）

1. 前往 [Releases](https://github.com/nkgyy/agy-doc-viewer/releases) 下载 `agy-doc-viewer-v1.1.0.zip`。
2. 解压到 Antigravity 全局插件目录：
   - **Windows**：`%USERPROFILE%\.gemini\config\plugins\doc-viewer\`
   - **macOS / Linux**：`~/.gemini/config/plugins/doc-viewer/`

### 方式二：直接克隆到 Antigravity 插件目录

**Windows (PowerShell)：**
```powershell
git clone https://github.com/nkgyy/agy-doc-viewer.git "$env:USERPROFILE\.gemini\config\plugins\doc-viewer"
```

**macOS / Linux：**
```bash
git clone https://github.com/nkgyy/agy-doc-viewer.git ~/.gemini/config/plugins/doc-viewer
```

### 方式三：通过 Antigravity CLI（`agy`）安装

```bash
git clone https://github.com/nkgyy/agy-doc-viewer.git
agy plugin install ./agy-doc-viewer
```

Antigravity 2.0 会自动发现 `~/.gemini/config/plugins/` 中的插件，无需重启应用即可生效。

## 本地开发

```bash
npm install
npm run typecheck
npm run build
```

- `dist/index.html` — 单文件打包的 MCP App 前端界面（`text/html;profile=mcp-app`）
- `dist/server.mjs` — 单文件打包的 Node.js stdio MCP 服务端

## 开源协议

MIT
