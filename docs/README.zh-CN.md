<div align="center">

# opencode-prompt-optimization

**在 composer 里点一下，把粗糙草稿扩成结构化、可验证的提示词——范围、要求、验收标准一次写清，`@` 引用保持原样，模型用你自己的。**

[![CI](https://github.com/rwjxrj/opencode-prompt-optimization/actions/workflows/ci.yml/badge.svg)](https://github.com/rwjxrj/opencode-prompt-optimization/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/opencode-prompt-optimization?color=cb3837)](https://www.npmjs.com/package/opencode-prompt-optimization)
[![npm downloads](https://img.shields.io/npm/dm/opencode-prompt-optimization?color=cb3837&label=downloads%2Fmo)](https://www.npmjs.com/package/opencode-prompt-optimization)
[![OpenCode Desktop](https://img.shields.io/badge/OpenCode_Desktop-2.2.5-8b5cf6)](https://opencode.ai)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](../LICENSE)

[English](../README.md) · [简体中文](README.zh-CN.md)

[快速开始](#快速开始) · [核心特性](#核心特性) · [界面截图](#界面截图) · [配置与设置](#配置与设置) · [相关文档](#相关文档) · [常见问题](#常见问题)

![opencode-prompt-optimization 特色横幅](../assets/featured.png)

![在 OpenCode Desktop composer 中一键扩写提示词](https://github.com/rwjxrj/opencode-prompt-optimization/releases/download/v0.3.2/demo-zh.gif)

*演示：在 OpenCode Desktop 输入框（composer）中点击发送按钮左侧的扩写图标，把一句简短草稿扩写为结构化提示词——模型处理期间图标与输入框边框呈现渐变流光动效，完成后变为绿色对勾并原地写回结果。*

</div>

---

## 简介

**opencode-prompt-optimization** 是一个轻量的 OpenCode Desktop GUI 插件。它在 composer 工具栏添加一键扩写按钮，读取你的草稿后交由你已连接的模型扩展为包含目标、范围、约束、产出物与验收标准的结构化提示词，并原地写回输入框。

- **适用人群：** 使用 OpenCode Desktop、习惯用自然语言描述需求并希望直接获得结构化初稿的开发者。
- **完全可控：** `@` 引用保持为真实的 mention 芯片，当前窗口内存保留最近 5 个可撤销版本，发送仍由**你自己**按 Enter 决定。
- **零副作用：** 不会自动发送消息、不会写入会话历史，也不会代理任何模型凭据。
- **当前状态：** 实验版（npm 已发布 `opencode-prompt-optimization@0.3.5`）。OpenCode Desktop 的 GUI 插件 API 仍为 experimental，建议锁定所测试的 OpenCode 版本。

---

## 快速开始

### 环境要求

- **OpenCode Desktop 2.2.5**（本版本构建与测试基线；不支持终端 TUI）
- 已在 OpenCode 中连接可用的模型供应商（使用你自己的账号 / BYOK）
- **Node.js `^20.19.0 || >=22.12.0`** 与 npm（仅从源码构建时需要）

### 三步上手

1. **安装插件**

   ```bash
   opencode plugin add opencode-prompt-optimization
   ```

2. **重载 OpenCode Desktop**

   重启或重载 Desktop 窗口（GUI bundle 在窗口启动时加载），确认输入框发送按钮左侧出现了扩写图标。

3. **扩写第一条提示词**

   在 composer 中输入草稿（例如：`帮我做一个数据看板，包含筛选和导出`），点击扩写图标（或输入 `/expand <text>`、或在命令面板运行 **Expand prompt**），检查或微调结构化结果后按 `Enter` 发送。

> 如需手动编辑 `opencode.jsonc`、直接通过 npm 安装或从源码构建，请参见[完整安装指南](#安装方式)。

---

## 核心特性

| 模块 | 能力说明 |
|---|---|
| **结构化扩写** | 将模糊需求扩展为**目标、范围、上下文、要求、产出、验收**等结构化章节；支持**精简**、**默认**、**详细**三档长度模式。 |
| **原地写回与版本栈** | 结果直接写回 composer 便于继续编辑；当前窗口内存保留最多 **5 个版本**，toast 提供**撤销**与**重生成**按钮。 |
| **引用与命令无损保留** | 调用模型前将 `@file` 引用、附件及开头的 `/command` 掩码为 `[[refN]]`，返回后原样还原为可点击的 mention 芯片。 |
| **直观的动效反馈** | 扩写时工具栏图标显示旋转渐变光环、composer 边框呈现流光动效，完成后变为绿色对勾。 |
| **模型与思考强度** | 可在设置页指定 `provider/model` 及思考强度（Thinking / `variant`），留空则跟随 composer；内置 `*gpt*` 与 `*claude*` 提示词家族。 |
| **项目上下文感知** | 按严格白名单读取 `package.json`、规则文件与当前 git 分支/改动文件；规则文件按来源读取——先项目、再全局 OpenCode 配置目录，并可在设置页选择读取哪些文件。 |
| **双语与输出语言** | 内置英文与简体中文界面文案；输出语言默认跟随应用界面语言，也可固定中文、英文或跟随草稿输入语言。 |
| **会话目录 *(实验)*** | 可选右侧面板，按顺序列出当前会话中你发出的消息，支持点击跳转、阅读位置高亮、**加载更早**与**最新**。 |

---

## 界面截图

| composer（空闲） | composer（扩写中） |
|---|---|
| ![发送按钮左侧的扩写图标](../assets/screenshots/composer-idle.png) | ![模型工作时的渐变边框](../assets/screenshots/composer-loading.png) |

*扩写按钮位于发送按钮左侧；模型生成期间图标环与输入框边框均会播放动效（完整交互流程见顶部[演示 GIF](#opencode-prompt-optimization)）。*

![提示词优化设置页](../assets/screenshots/settings-zh.png)

*设置页（`Settings > Prompt Optimization`）：可配置模式、输出语言、模型、思考强度、项目感知、会话目录与工具栏动效。*

![模型选择器](../assets/screenshots/settings-zh-picker.png)

*通栏模型选择器：支持搜索已连接的供应商/模型，使用 `auto` / `composer` 预设，或直接输入 `provider/model`。*

![读取文件设置：项目与全局规则文件](../assets/screenshots/readfiles-zh.png)

*读取文件：按来源勾选规则文件——项目目录与全局 OpenCode 配置目录，显示存在/缺失状态，支持「命中即停 / 全部读取」与项目缺文件时回退全局。*

---

## 输出示例

**原始草稿（原样输入）：**

> 帮我做一个数据看板，包含筛选和导出

开启**项目感知**后，**精简模式**下的一次扩写结果如下：

<details>
<summary>点击查看扩写后的提示词</summary>

```markdown
## 目标
开发一个数据看板页面，支持对看板数据进行筛选和导出。

## 范围
- 做：数据看板的核心页面，含数据展示、筛选功能、导出功能。
- 不做：用户登录鉴权、后台管理、数据源搭建与数据库设计、移动端适配优化。

## 上下文
- 项目已依赖 @aliou/pi-guardrails、@oh-my-pi/pi-coding-agent、pi-hermes-memory，具体如何使用由实现方判断。
- 看板要展示的具体数据指标、数据来源、导出格式均未指定。
- 项目有 code-review-graph 知识图谱工具，探索代码时应优先使用图谱工具而非 Grep/Glob/Read。

## 要求
1. 看板需展示关键数据指标，具体指标以现有数据为准。
2. 提供筛选能力，至少支持按时间范围筛选，其他筛选维度可按数据特点扩展。
3. 筛选后看板中的所有图表和数据需同步更新。
4. 提供导出功能，将当前筛选结果下的看板数据导出为文件。
5. 界面简洁可用，筛选控件和导出按钮位置清晰。
6. 涉及不确定的第三方库 API 时，先查证官方文档，不确定处标注「未验证」。

## 产出
- 可运行的看板页面代码，含必要的组件划分。
- 附简短说明：如何启动、如何配置数据来源。
- 长度以覆盖上述功能为准，不强制页数。

## 验收
- 页面可正常打开并展示数据。
- 更改筛选条件后数据正确刷新。
- 导出的文件内容与当前筛选结果一致且可正常打开。
```

</details>

对比可见：原草稿只提了一个功能，扩写后自动补齐了目标、做与不做、项目真实依赖与规范上下文、编号要求、产出物以及可自测的验收项；第 6 条要求还促使模型对未查证的第三方 API 标注「未验证」而非凭空编造。

---

## 安装方式

请将插件添加到 OpenCode 的**全局**配置文件（Desktop 仅从全局配置加载 GUI 插件）：

- **macOS / Linux：** `~/.config/opencode/opencode.jsonc`
- **Windows：** `C:\Users\<you>\.config\opencode\opencode.jsonc`

### 从 npm 安装（推荐）

```bash
opencode plugin add opencode-prompt-optimization
```

如需锁定版本可追加版本号（例如 `opencode plugin add opencode-prompt-optimization@0.3.5`）；不带版本号时停留在安装版本，可通过 `opencode plugin update` 更新到最新版。

也可以手动编辑 `opencode.jsonc`：

```jsonc
{
  "plugins": ["opencode-prompt-optimization"]
}
```

带自定义选项的配置示例：

```jsonc
{
  "shell": "powershell",
  "plugins": [
    {
      "package": "opencode-prompt-optimization",
      "options": {
        "mode": "concise",
        "model": "auto",
        "projectContext": true,
        "timeoutMs": 30000
      }
    }
  ]
}
```

### 直接用 npm 安装

如果你自行管理依赖安装，请使用 npm 安装并将绝对路径写入配置（OpenCode 不会自动扫描 `node_modules`）：

```bash
npm install opencode-prompt-optimization@0.3.5
```

```jsonc
{
  "plugins": [
    {
      "package": "/absolute/path/to/node_modules/opencode-prompt-optimization",
      "options": { "mode": "concise" }
    }
  ]
}
```

### 从源码构建

```bash
git clone https://github.com/rwjxrj/opencode-prompt-optimization.git
cd opencode-prompt-optimization
npm ci
```

`npm ci` 会通过 `prepare` 脚本自动构建 `dist/`（包含 `dist/index.js` 服务端、`dist/rpc.js` RPC 契约、`dist/gui-experimental.cjs` Desktop GUI bundle）。随后将全局配置指向源码目录（Windows 路径请使用正斜杠，如 `"D:/path/to/opencode-prompt-optimization"`）：

```jsonc
{
  "shell": "powershell",
  "plugins": [
    {
      "package": "/absolute/path/to/opencode-prompt-optimization",
      "options": {
        "mode": "concise",
        "model": "auto",
        "projectContext": true,
        "timeoutMs": 30000
      }
    }
  ]
}
```

### 重载并确认

重载 Desktop 窗口或重启 OpenCode Desktop 后确认：

- **Settings > Extensions > Plugins** 中出现已启用的 `prompt-optimization`。
- 命令面板中存在 **Expand prompt**。
- composer 发送按钮左侧出现扩写图标，悬停显示 **提示词优化** / **Optimize prompt**。

---

## 使用指南

### 触发入口

| 入口 | 方式 |
|---|---|
| **composer 工具栏** | 点击发送按钮左侧的图标（悬停显示「提示词优化」） |
| **命令面板** | 搜索 `Expand prompt` |
| **斜杠命令** | 输入 `/expand <text>` |
| **重生成** | toast 按钮，或命令面板 **Regenerate prompt** |
| **撤销还原** | toast **撤销**按钮，或命令面板 **Restore original prompt** |
| **切换版本** | 命令面板 **Previous expanded version** / **Next expanded version** |
| **切换模式** | 命令面板 **Toggle expansion mode** |
| **会话目录** | 命令面板 **Toggle session outline**，或右侧面板 `+` 菜单 |
| **设置** | 命令面板 **Prompt Optimization settings** |

### 快捷键

为避免与宿主冲突，插件**不预设默认快捷键**。可在 **Settings > Shortcuts** 为以下命令 ID 绑定快捷键：

```text
prompt-optimization.expand
prompt-optimization.regenerate
prompt-optimization.restore
prompt-optimization.previous
prompt-optimization.next
prompt-optimization.mode
prompt-optimization.outline
prompt-optimization.settings
```

### 引用保留、版本与提示

- **引用与命令（`@file`、`/command`）：** 调用模型前会替换成 `[[ref1]]`、`[[ref2]]` 占位符，返回后原样还原为真实 mention 芯片，扩写、撤销与切换版本均不丢失。每个原始引用必须完整保留且不可出现未知编号，否则不写回并弹出提示。
- **版本栈：** 当前窗口内存中最多保留 5 个版本；手动编辑草稿后将重置版本栈。
- **安全保护：** 切换会话或修改草稿后，撤销操作不会覆盖你当前的新内容；失败时 toast 会尽量附带服务端 `code` 与 `message`。

### 会话目录 *(实验)*

默认关闭。先在 **Settings > Prompt Optimization** 开启，再运行 **切换会话目录** 或从右侧面板 `+` 菜单选择**会话目录**：

- 按顺序列出当前会话中你发出的消息（去除 markdown 标记并编号）。
- 点击条目滚动至对应消息，并高亮当前阅读位置。
- **加载更早**通过消息存储拉取更早分页；**最新**一键返回底部。

---

## 配置与设置

### GUI 设置页

打开 **Settings > Prompt Optimization**（或命令 `prompt-optimization.settings`）。设置通过 `Store.global` 持久化，显式设置会覆盖 `opencode.jsonc` 中的对应选项：

| 设置项 | 说明 |
|---|---|
| **Mode** | `concise`（精简）、`balanced`（默认）或 `full`（详细），决定提示词的目标长度 |
| **输出语言** | 跟随界面语言（默认）、固定中文/英文，或跟随草稿输入语言 |
| **Model** | 通过 `catalog` RPC 搜索已连接的供应商/模型，选择 `auto` / `composer`，或直接输入 `provider/model` |
| **Thinking** | 扩写时的思考强度（`variant`）；留空跟随 composer |
| **Project context** | 是否读取白名单内的项目信息（`package.json`、规则文件、git 状态） |
| **读取文件** | 选择从项目目录和全局 OpenCode 配置目录分别读取哪些规则文件（默认：项目白名单、全局仅 `AGENTS.md`），支持「命中即停 / 全部读取」，并可设置项目缺文件时是否回退全局 |
| **Session outline** | 启用实验性右侧会话目录 |
| **Toolbar animation** | 扩写时播放工具栏图标与输入框流光动效（默认开启） |
| **支持项目** | 打开 GitHub 仓库主页；首次成功扩写时 toast 也会出现一次「在 GitHub 上 Star」按钮 |

### 插件选项（`opencode.jsonc`）

| 键 | 默认值 | 说明 |
|---|---|---|
| `model` | `"auto"` | `"auto"`、`"composer"` 或 `"provider/model"` |
| `mode` | `"balanced"` | `"concise"`、`"balanced"` 或 `"full"` |
| `maxRounds` | `5` | 每份草稿保留的最大生成版本数（含 v1） |
| `timeoutMs` | `30000` | 超时后中止并保持输入框原样 |
| `maxGrowth` | `5` | 输出超过 `max(模式上限, 原文 × maxGrowth)` 时拒绝；模式上限：concise 1500、balanced 2500、full 5000 |
| `minChars` | `10` | 少于该长度时跳过（按整份草稿计，含引用） |
| `maxPromptChars` | `6000` | 超过该长度时跳过 |
| `skipPatterns` | 内置 | 正则字符串数组；会替换内置跳过列表 |
| `projectContext` | `true` | 是否启用白名单项目上下文注入 |
| `projectContextBudget` | `2048` | 注入项目上下文的字符预算 |
| `contextFiles` | 项目白名单 | 从项目目录读取的规则文件名 |
| `contextGlobalFiles` | `["AGENTS.md"]` | 从全局 OpenCode 配置目录读取的规则文件名 |
| `contextReadMode` | `"first"` | `"first"`（每来源取第一个存在的文件）或 `"all"`（读取所有启用文件） |
| `contextIncludeGlobal` | `true` | 命中即停模式下，项目没有匹配文件时回退全局配置目录 |
| `draftFallback` | `true` | 是否在 Home / 未挂载草稿页启用 DOM 回退适配器 |
| `prompts` | 内置 | glob → 提示词模板映射（内置 `*gpt*` 与 `*claude*`） |

<details>
<summary>查看模型选择与项目感知白名单详情</summary>

#### 模型选择
- `composer`：使用当前 composer 选中的模型。
- `auto`：依次尝试 composer 模型 → 会话模型 → 服务器默认模型 → 轻量 chat 模型（若回退到触发用量限制的免费模型，请改为 `composer` 或显式付费模型）。
- 显式 `provider/model`：按指定模型直接调用。
- **Thinking** 选择器列出所选模型的 `reasoningEffort` 变体，选中值会作为请求的 `variant` 传递。

#### 项目上下文：来源与规则文件
`package.json`（名称、描述、依赖名）与当前 git 分支/变更文件名从项目目录读取（按目录缓存 5 分钟，受 `projectContextBudget` 限制）。

规则文件按来源读取，主目录或全局配置里的规则文件不会再泄漏到每个项目：
- **项目** —— 你的项目目录。默认候选：`AGENTS.md`、`CLAUDE.md`、`GEMINI.md`、`.cursorrules`、`.windsurfrules`、`CONVENTIONS.md`、`.github/copilot-instructions.md`。
- **全局 · OpenCode** —— OpenCode 配置目录（`$XDG_CONFIG_HOME/opencode` 或 `~/.config/opencode`）。默认仅 `AGENTS.md`。

两种读取策略：
- **命中即停**（默认）—— 每个来源只读第一个存在的文件；项目没有匹配文件时回退全局（可关闭）。
- **全部读取** —— 读取两个来源中所有启用的文件，再按 `projectContextBudget` 截断。

可在 **Settings > Prompt Optimization → 读取文件** 中勾选文件、添加自定义文件名、切换策略。取消勾选只是停止读取，文件仍保留在列表中。

</details>

---

## 隐私与限制

### 隐私与安全

- 草稿**仅**发送给你在 OpenCode 中连接的模型供应商。
- 不持久化草稿、密钥或凭据，也不占用会话上下文窗口。
- 项目感知绝不读取 `.env`、`.pem`、`credentials*` 或业务源码文件。
- 无任何遥测（telemetry），无维护者运营的中转代理。详见 [SECURITY.md](../SECURITY.md)。

### 原理与已知限制

- **实验性 API：** Desktop GUI 插件 API 仍为 experimental，请将 `@opencode/plugin` 锁定在当前 Desktop 版本（`2.2.5`）；暂无终端 TUI 实现。
- **DOM 注入与回退：** OpenCode Desktop 暂无官方 composer 工具栏插槽，扩写按钮通过定位 `[data-slot="composer-actions"]` 内的 `[data-action="composer-submit"]` 插入其左侧，并由 `MutationObserver` 维护挂载；在无已挂载会话的 Home / 新草稿页，会通过底部输入框 DOM 适配器读写草稿（可通过 `draftFallback: false` 关闭）。
- **Mention 保留：** `composer.setText()` 会把 `@` 芯片压平成纯文本，因此插件直接更新 `[data-component="composer-editor"]` 节点以保留 mention 芯片（未找到编辑器时才回退 `setText()`）。
- **会话目录：** 依赖未公开的时间线属性（`data-message-id`、`message-<id>`），目标未加载时提示用户而非猜测滚动位置。
- **Thinking 选择器：** 仅在设置页选中显式模型后显示（`auto` / `composer` / 留空统一跟随 composer）。

---

## 相关文档

| 文档 | 说明 |
|---|---|
| [CHANGELOG.md](../CHANGELOG.md) | 版本发布记录与各版本变更详情 |
| [docs/EVAL.md](EVAL.md) | 扩写质量评估标准、10 组测试草稿与 A/B 测试指南 |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | 本地开发流程、架构边界与 PR 提交规范 |
| [SECURITY.md](../SECURITY.md) | 安全边界说明与漏洞报告方式 |
| [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) | 社区行为准则 |
| [LICENSE](../LICENSE) | MIT 开源协议与上游版权声明 |

---

## 开发与贡献

```bash
npm ci               # 安装依赖并构建 dist/
npm run verify       # 一键运行类型检查 + 单元测试 + 构建 + GUI 冒烟测试
```

<details>
<summary>查看分步脚本与项目目录结构</summary>

```bash
npm run typecheck    # TypeScript 类型检查
npm test             # Vitest 单元测试（Node 环境）
npm run build        # 构建服务端 (tsc) 与 GUI bundle (vite)
npm run smoke:gui    # 使用桩模块运行 GUI 冒烟测试
```

```text
src/
├── index.ts              服务端入口与 RPC 注册
├── rpc.ts                共享 RPC 契约
├── gui.tsx               Desktop GUI 入口
├── gui/
│   ├── commands.ts       命令面板与斜杠命令
│   ├── controller.ts     扩写、重生成、撤销与版本栈
│   ├── draft.ts          Home / 草稿页 DOM 回退适配器
│   ├── failure.ts        RPC 错误格式化
│   ├── toolbar.ts        composer 工具栏按钮（DOM 注入）
│   ├── settings.tsx      设置页与模型选择器
│   ├── catalog.ts        供应商目录辅助函数
│   ├── outline.tsx       会话目录面板
│   └── state.ts          单会话版本状态
├── optimizer.ts          跳过规则、引用掩码与校验
├── prompts.ts            默认及模型家族提示词模板
├── model.ts              模型选择逻辑
├── project-context.ts    白名单上下文读取与预算控制
└── config.ts             配置项解析
```

GitHub Actions CI 在 Windows 与 Ubuntu（Node 20.19 与 22.12）上自动执行 `npm ci`、`npm run verify` 与 `npm pack --dry-run`。

</details>

欢迎参与贡献！提交 PR 前请先阅读 [CONTRIBUTING.md](../CONTRIBUTING.md) 与[行为准则](../CODE_OF_CONDUCT.md)。

---

## 常见问题

- **支持终端 TUI 吗？**  
  不支持。本插件基于 OpenCode Desktop GUI composer API，仅适用于 OpenCode Desktop。
- **扩写后会自动发送消息吗？**  
  不会。插件只负责将扩写结果写回 composer，是否按 `Enter` 发送完全由你决定。
- **支持 `@` 文件引用吗？**  
  支持。调用模型前引用会被掩码，返回后还原为可点击的 mention 芯片，撤销或切换版本同样保留；普通邮箱地址不会被误判。
- **扩写失败或超时会修改原草稿吗？**  
  不会。输入框内容保持原样，toast 会尽量展示服务端返回的 `code` 与 `message`。
- **为什么没有默认快捷键？**  
  为避免与宿主或个人键位冲突，你可以在 **Settings > Shortcuts** 自行绑定。
- **插件收费吗？**  
  本插件基于 MIT 协议完全免费开源，你只需使用自己在 OpenCode 中连接的模型供应商（BYOK）。

---

## 开源协议

[MIT](../LICENSE)

本项目是 [opencode-prompt-expand](https://github.com/ConnorYyy/opencode-prompt-expand)（作者 ConnorYyy）的修改衍生版本，依 MIT License 使用，原始版权声明保留在 [LICENSE](../LICENSE) 中。
