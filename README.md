# PME - Portable Markdown Editor

PME 是一个本地优先的 Markdown 可视化编辑器，基于 Tauri 2 和 TipTap v3 构建。

**当前版本**: 0.2.11

下载地址：https://github.com/xujh1969/PME/releases/tag/v0.2.11

## 界面预览

| 首页 | 编辑页 |
| --- | --- |
| <img src="public/screenshots/welcome.png" alt="PME 首页" width="640"> | <img src="public/screenshots/editor-overview.png" alt="PME 编辑页" width="640"> |

| 悬停展开的格式工具栏 | Markdown 源码模式 |
| --- | --- |
| <img src="public/screenshots/toolbar.png" alt="PME 工具栏" width="640"> | <img src="public/screenshots/source-view.png" alt="PME 源码模式" width="640"> |

| 配置对话框 | 深色主题 |
| --- | --- |
| <img src="public/screenshots/settings.png" alt="PME 配置对话框" width="640"> | <img src="public/screenshots/dark-theme.png" alt="PME 深色主题" width="640"> |

## 功能特性

### 核心编辑功能

- **所见即所得编辑**：基于 TipTap / ProseMirror 实现流畅的富文本编辑体验
- **Markdown 支持**：支持标题、列表、任务列表、引用、分割线、链接、图片、表格、公式、代码块、SVG
- **代码高亮**：支持多种编程语言语法高亮（基于 lowlight）
- **Mermaid 图表**：支持 Mermaid 17 种图表类型（流程图、时序图、甘特图、用户旅程图、状态图、ER图、UML类图、Git分支图、饼图、思维导图、需求图、C4架构图、看板图、时间线图、架构图、XY数据图表、力导向网络图），支持 AI 助手生成图表代码（流式输出，通过 3x6 网格选择图表类型），支持主题适配和缩放拖拽
- **思维导图**：支持可视化思维导图编辑，基于 MindElixir 实现，支持拖拽、上下文菜单、工具栏操作，支持导出为静态 SVG，默认右侧展开模式
- **KaTeX 公式**：支持 LaTeX 数学公式渲染，支持 $...$、$$...$`$`、`\(...\)`、`\[...\]` 四种格式
- **图片处理**：支持拖入、粘贴、网络 URL 插入和百分比缩放
- **视频插入**：支持插入本地视频文件并播放
- **SVG 矢量图形**：支持插入本地 SVG 文件、拖入 SVG 文件、粘贴 SVG 代码和网络 SVG URL 四种方式；支持双击打开编辑窗口修改 SVG 源代码；支持 AI 助手根据文字描述生成 SVG 代码（流式输出，实时预览）
- **源码模式**：可切换到 Markdown 源码编辑

### 折叠功能

- **标题折叠**：各级标题（H1-H6）可折叠/展开，点击标题前箭头切换状态
- **折叠持久化**：折叠状态通过 `<!--collapsed-->` 标记保存到 Markdown 文件，下次打开保持状态
- **大纲联动**：点击大纲中被折叠的标题时，自动展开父标题并跳转定位
- **折叠详情块**：选中文字后可创建带总结标题的折叠块，点击展开/收起详情内容

### 文档管理

- **Workspace 模式**：支持多文件标签页和文件树管理
- **拖拽打开**：支持将 `.md` / `.markdown` 文件直接拖入 PME 窗口自动打开，支持多文件同时拖入，每个文件在新标签页中打开
- **搜索功能**：支持全文搜索和替换，支持区分大小写和全字匹配，查找时光标自动跳转到匹配位置，按"下一个"/"上一个"光标跟随移动
- **最近打开文件**：文件菜单中显示最近6个打开的文件列表，包含文件名和路径，点击在新标签页打开
- **大纲视图**：文档结构自动生成，支持点击跳转，点击被折叠标题下的子标题时自动展开父标题
- **关闭保存提示**：关闭时自动检测未保存的修改并提示

### 扩展功能

- **警告框（Callout）**：支持多种类型（note, tip, important, warning, caution），带图标显示
- **脚注**：支持 Markdown 脚注语法
- **目录**：自动生成文档目录，基于标题结构
- **任务列表**：支持可勾选的任务项
- **上下标**：支持上标和下标格式
- **高亮标记**：支持多色文本高亮
- **文本颜色**：支持自定义文本颜色
- **Emoji**：支持 Emoji 表情插入
- **段落对齐**：支持左对齐、居中、右对齐、两端对齐
- **段落缩进**：支持段落增加/减少缩进（最多5级），支持列表项嵌套缩进

### 配置与外观

- **字体配置**：可独立设置中文、英文和代码字体
- **主题切换**：支持浅色主题和深色主题（ElevenLabs 设计风格）
- **配置持久化**：配置文件保存在用户主目录 `.pme/config.json`

### AI 助手

- **智能文本处理**：支持智能润色、精简压缩、内容扩写、正式化改写、口语化改写、文本翻译、生成摘要、智能续写
- **文档生成**：支持生成模板（方案、报告、合同等）、生成表格（将文字整理为 Markdown 表格）
- **自由命令**：支持输入自定义指令直接发送给 AI
- **自定义功能**：可通过配置添加自定义 AI 功能按钮，每个功能包含名称和提示词模板
- **补充命令**：在执行任何 AI 功能时，可添加额外指令与选中文本一起发送
- **操作模式**：支持复制结果、插入下方、替换原文三种操作
- **Mermaid AI 助手**：在 Mermaid 图表编辑窗口中内置 AI 助手，支持通过 3x6 网格选择 17 种图表类型，输入描述后以流式输出生成 Mermaid 代码
- **SVG AI 助手**：在 SVG 编辑窗口中内置 AI 助手，根据文字描述（如图标、装饰图案、logo 等）以流式输出生成 SVG 代码，支持实时预览和继续编辑

### 导出与打印

- **PDF 导出**：支持导出为 PDF 文件，使用配置的字体渲染，支持数学公式、代码块、Mermaid 图表、思维导图和 SVG 渲染
- **Word 导出**：支持导出为 DOCX 文件，支持标题、段落、粗体、斜体、下划线、删除线、代码、链接、引用、列表、任务列表、表格、图片、分割线、Mermaid 图表、思维导图、SVG 图形、数学公式、视频等元素的转换
- **HTML 打包**：支持将文档转换为 HTML 格式并打包为 ZIP 文件，自动收集图片、视频和 SVG 资源到 `assets/` 目录，解压后可直接用浏览器打开
- **打印功能**：支持打印到打印机，包含打印预览，修复了打印预览重复弹出问题
- **ZIP 打包**：支持将文档及相关资源打包为 ZIP 文件，Base64 嵌入图片会自动提取保存为单独文件，图片、视频和 SVG 资源统一收集到 `assets/` 目录，使用相对路径引用，保持与其他 Markdown 工具的兼容性

### 交互体验

- **菜单悬停**：菜单打开后，鼠标在主菜单栏上移动时自动切换菜单
- **编辑界面底色统一**：文档编辑区底色与文档内容底色保持一致，无论文档长短
- **深色主题优化**：下拉框、输入框等控件适配深色主题，接近 VS Code 深色主题风格
- **中文字体扩展**：中文字体配置增加楷体 (KaiTi) 和仿宋体 (FangSong) 选项
- **工具栏面板**：格式和插入工具栏采用悬停展开面板设计，直接显示4个常用按钮，悬停时展开完整面板
- **文件拖拽**：支持将 Markdown 文件直接拖入窗口打开，支持 SVG 文件拖入插入
- **AI 流式输出**：AI 助手在 Mermaid 和 SVG 编辑窗口中支持流式输出，实时预览生成效果
- **弹窗联动**：表格工具条在弹出其他编辑窗口（公式、图片、Mermaid 等）时自动收起
- **全局快捷键**：Ctrl+F、Ctrl+H、Ctrl+/ 无论焦点位置都能触发

## 技术栈

- **前端框架**：Vanilla JavaScript (ES Modules)
- **编辑器**：TipTap v3 + ProseMirror
- **构建工具**：Vite 8
- **桌面框架**：Tauri 2
- **图标库**：Lucide
- **代码高亮**：lowlight
- **数学公式**：KaTeX
- **图表渲染**：Mermaid、MindElixir（思维导图）
- **SVG 处理**：原生 SVG 支持、SVG 节点编辑、AI 生成 SVG
- **PDF 生成**：html2pdf.js
- **Word 生成**：docx
- **HTML 打包**：Archiver（ZIP 压缩）、自定义 HTML 转换

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

浏览器访问：`http://127.0.0.1:5173/`

### Tauri 桌面端

**开发模式**：

```bash
npm run tauri:dev
```

**打包构建**：

```bash
npm run tauri:build
```

### 构建产物

- 可执行文件：`src-tauri/target/release/pme.exe`
- NSIS 安装包：`src-tauri/target/release/bundle/nsis/PME_0.2.11_x64-setup.exe`
- MSI 安装包：`src-tauri/target/release/bundle/msi/PME_0.2.11_x64_en-US.msi`

## 项目结构

```
PME_Trae/
├── src/                      # 前端源代码
│   ├── app.mjs               # 主应用入口（状态管理、生命周期）
│   ├── styles/               # 样式文件（按模块拆分）
│   │   ├── index.css         # 样式入口
│   │   ├── variables.css     # CSS 变量（浅色/深色主题）
│   │   ├── editor.css        # 编辑器样式
│   │   ├── app-shell.css     # 应用外壳样式
│   │   ├── modals.css        # 弹窗通用样式
│   │   ├── ai-modal.css      # AI 助手弹窗样式
│   │   ├── settings.css      # 设置面板样式
│   │   ├── forms.css         # 表单控件样式
│   │   ├── welcome.css       # 首页欢迎页样式
│   │   ├── tree-outline.css # 文件树/大纲样式
│   │   └── utilities.css    # 工具类样式（.is-hidden 等）
│   ├── core/                 # 核心模块
│   │   ├── config.mjs        # 配置管理（字体、主题）
│   │   ├── markdown.mjs      # Markdown 解析与序列化
│   │   ├── shortcuts.mjs     # 快捷键定义
│   │   ├── source-mode.mjs   # 源码模式切换
│   │   ├── pdf-export.mjs    # PDF 导出逻辑
│   │   ├── word-export.mjs   # Word 导出逻辑
│   │   ├── html-package.mjs  # HTML 格式打包逻辑
│   │   ├── package-resources.mjs # 资源打包处理
│   │   ├── mindmap-data.mjs  # 思维导图数据处理与静态 SVG 生成
│   │   ├── workspace-session.mjs # Workspace 会话管理
│   │   ├── workspace.mjs     # 工作区核心逻辑
│   │   ├── search.mjs        # 搜索与替换功能
│   │   ├── outline.mjs       # 大纲生成
│   │   ├── tabs.mjs          # 多标签页管理
│   │   ├── recent-workspaces.mjs # 最近打开文件管理
│   │   ├── ai-service.mjs    # AI 服务调用
│   │   ├── toc-extension.mjs # 目录扩展
│   │   ├── text-align.mjs    # 段落对齐
│   │   ├── code-indent.mjs   # 代码自动缩进
│   │   ├── path-utils.mjs    # 路径工具函数
│   │   └── ...               # 其他核心模块
│   ├── editor/               # 编辑器相关
│   │   ├── editor-extensions.mjs # TipTap 扩展配置
│   │   ├── mermaid-node.mjs  # Mermaid 图表节点
│   │   ├── mindmap-node.mjs  # 思维导图节点
│   │   ├── svg-node.mjs      # SVG 矢量图形节点
│   │   ├── video-extension.mjs # 视频扩展
│   │   ├── heading-collapse.mjs # 标题折叠插件
│   │   ├── callout-extension.mjs # 警告框扩展
│   │   ├── custom-nodes.mjs  # 自定义节点
│   │   └── ...               # 其他编辑器模块
│   ├── export/               # 导出模块
│   │   └── export-runtime.mjs # 导出运行时
│   ├── ui/                   # UI 组件
│   │   ├── ai-modal.mjs      # AI 助手对话框
│   │   ├── settings-modal.mjs # 配置对话框
│   │   ├── image-insert-modal.mjs # 图片插入对话框
│   │   ├── video-insert-modal.mjs # 视频插入对话框
│   │   ├── modals.mjs        # 通用弹窗（含等待动画）
│   │   ├── app-command-runner.mjs # 应用命令处理
│   │   └── ...               # 其他 UI 模块
│   └── assets/               # 静态资源
│       ├── PME使用说明书.md  # 内置使用说明书
│       └── hero.mp4          # 首页背景视频
├── public/                   # 浏览器与内置说明书可访问的静态资源
│   └── screenshots/          # README 与帮助文档截图
├── src-tauri/                # Tauri 后端代码
│   ├── src/main.rs           # Rust 主程序（配置文件读写、视频对话框等命令）
│   ├── capabilities/         # 权限配置
│   ├── Cargo.toml            # Rust 依赖配置
│   └── tauri.conf.json       # Tauri 配置
├── elevenlabs/               # ElevenLabs 设计风格规范
├── index.html                # HTML 入口
├── package.json              # npm 依赖配置
└── README.md                 # 项目说明
```

## 技术实现细节

### 配置管理

配置文件存储在用户主目录下的 `.pme/config.json`，包含以下结构：

```json
{
  "fonts": {
    "chinese": "Noto Sans SC, Microsoft YaHei, sans-serif",
    "english": "Inter, SF Pro Display, sans-serif",
    "code": "JetBrains Mono, Fira Code, monospace"
  },
  "theme": "light"
}
```

由于 Tauri 2 的安全策略，配置文件读写通过 Rust 命令实现：

- `read_config_file()`：读取配置文件内容
- `write_config_file(content)`：写入配置文件

配置模块 `src/core/config.mjs` 提供以下功能：

- `initConfig()`：初始化配置，读取或使用默认值
- `saveConfig()`：保存配置到文件
- `getCurrentFonts()`：获取当前字体配置
- `setFonts(fonts)`：设置字体并应用到编辑器
- `setTheme(theme)`：切换主题并应用 CSS 变量

### 主题系统

主题通过 CSS 变量和 `data-theme` 属性实现切换：

- 浅色主题：`data-theme="light"`（默认）
- 深色主题：`data-theme="dark"`

主题配色基于 ElevenLabs 设计风格：

**浅色主题**：

- 画布色：`#f5f5f5`（米白色）
- 文字色：`#0c0a09`（暖黑色）
- 卡片色：`#ffffff`（纯白）

**深色主题**：

- 画布色：`#0c0a09`（深黑色）
- 文字色：`#f5f5f5`（米白色）
- 卡片色：`#1c1917`（深色卡片）

字体配置仅应用于 `.ProseMirror` 元素，不影响界面菜单、按钮等 UI 组件。

### 快捷键

#### 全局快捷键（无论焦点在哪里都能触发）

| 快捷键 | 功能 |
| ---- | ---- |
| Ctrl+F | 查找（自动聚焦到查找输入框） |
| Ctrl+H | 替换（自动聚焦到查找输入框） |
| Ctrl+/ | 切换源码模式 |

#### 文件操作

| 快捷键 | 功能 |
| ---- | ---- |
| Ctrl+N | 新建文件 |
| Ctrl+O | 打开文件 |
| Ctrl+S | 保存文件 |
| Ctrl+Shift+S | 另存为 |
| Ctrl+P | 打印 |

#### 段落格式

| 快捷键 | 功能 |
| ---- | ---- |
| Ctrl+0 | 正文 |
| Ctrl+1\~6 | 一级到六级标题 |
| Ctrl+= | 提升标题级别 |
| Ctrl+- | 降低标题级别 |
| Ctrl+] | 增加缩进（段落或列表） |
| Ctrl+\[ | 减少缩进（段落或列表） |

#### 格式设置

| 快捷键 | 功能 |
| ---- | ---- |
| Ctrl+B | 加粗 |
| Ctrl+I | 斜体 |
| Ctrl+U | 下划线 |
| Ctrl+Shift+5 | 删除线 |
| Ctrl+Shift+C | 文本颜色 |
| Ctrl+Shift+H | 背景高亮 |
| Ctrl+\\ | 清除格式 |

#### 块级元素

| 快捷键 | 功能 |
| ---- | ---- |
| Ctrl+Shift+M | 公式块 |
| Ctrl+Shift+K | 代码块 |

### 菜单说明

#### 文件菜单

- **新建文件** (Ctrl+N)：创建新的 Markdown 文件
- **打开文件** (Ctrl+O)：打开本地 Markdown 文件
- **拖拽打开**：将 `.md` 文件拖入 PME 窗口即可自动打开，支持多文件
- **最近打开**：显示最近6个打开的文件列表，包含文件名和完整路径，点击在新标签页打开
- **保存** (Ctrl+S)：保存当前文件
- **另存为** (Ctrl+Shift+S)：保存当前文件为新文件
- **打包当前文档**：将文档及相关资源打包为 ZIP 文件（含图片、视频、SVG 资源）
- **以 HTML 格式打包**：将文档转换为 HTML 格式并打包为 ZIP 文件（含图片、视频、SVG 资源）
- **导出为 Word 文件**：导出为 DOCX 文件
- **导出 PDF**：导出为 PDF 文件
- **配置**：打开配置对话框，设置字体和主题
- **打印** (Ctrl+P)：打开打印对话框

#### 编辑菜单

- **撤销** (Ctrl+Z)：撤销上一步操作
- **重做** (Ctrl+Y)：重做上一步操作
- **剪切** (Ctrl+X)：剪切选中内容
- **复制** (Ctrl+C)：复制选中内容
- **粘贴** (Ctrl+V)：粘贴剪贴板内容
- **全选** (Ctrl+A)：选中全部内容

#### 视图菜单

- **侧边栏**：切换侧边栏显示
- **大纲**：切换大纲视图显示
- **文件树**：切换文件树显示
- **状态栏**：切换状态栏显示
- **缩放**：调整编辑器缩放比例

#### 帮助菜单

- **使用说明**：在标签页中打开内置使用说明书（含界面截图）
- **关于 PME**：显示关于对话框，包含作者信息

## 重要文档

- `DEVELOPMENT.md`：开发指南和架构说明
- `PME UI详细设计 v1.0.md`：UI 设计规范
- `PME使用说明书.md`：用户使用说明书（也内置在程序帮助菜单中）

## 许可证

MIT License

## 作者

Xu JianHang
