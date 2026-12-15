<div align="center">

# opencode-prompt-optimization

**One click in the composer turns a rough draft into a structured, verifiable prompt — scope, requirements, and acceptance checks spelled out, `@` mentions kept, on your own model.**

[![CI](https://github.com/rwjxrj/opencode-prompt-optimization/actions/workflows/ci.yml/badge.svg)](https://github.com/rwjxrj/opencode-prompt-optimization/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/opencode-prompt-optimization?color=cb3837)](https://www.npmjs.com/package/opencode-prompt-optimization)
[![npm downloads](https://img.shields.io/npm/dm/opencode-prompt-optimization?color=cb3837&label=downloads%2Fmo)](https://www.npmjs.com/package/opencode-prompt-optimization)
[![OpenCode Desktop](https://img.shields.io/badge/OpenCode_Desktop-2.2.5-8b5cf6)](https://opencode.ai)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md) · [简体中文](docs/README.zh-CN.md)

[Quick Start](#quick-start) · [Features](#features) · [Screenshots](#screenshots) · [Configuration](#configuration) · [Documentation](#documentation) · [FAQ](#faq)

![opencode-prompt-optimization featured banner](assets/featured.png)

![One-click prompt expansion in the OpenCode Desktop composer](https://github.com/rwjxrj/opencode-prompt-optimization/releases/download/v0.3.2/demo-zh.gif)

*Demo: Clicking the expand button left of Send turns a one-line Chinese draft into a structured prompt—showing the animated gradient ring and composer border while your model works, then writing the result back in place with a green check.*

</div>

---

## Overview

**opencode-prompt-optimization** is a lightweight OpenCode Desktop GUI plugin. It adds an expand button to the composer toolbar, reads your draft, asks your connected model to structure it into goals, scope, constraints, deliverables, and acceptance checks, and writes the result back in place.

- **Designed for:** OpenCode Desktop users who write natural-language prompts and want a structured first draft without leaving the composer.
- **You stay in control:** `@` mentions stay real chips, up to 5 versions remain undoable in memory, and **you** press Enter to send.
- **Zero side effects:** Never sends messages automatically, never writes session history, and never proxies model credentials.
- **Status:** Experimental (`opencode-prompt-optimization@0.3.7` on npm). The OpenCode Desktop GUI plugin API is marked experimental upstream; pin the OpenCode version you test against.

---

## Quick Start

### Prerequisites

- **OpenCode Desktop 2.2.5** (the version this release is built and tested against; terminal TUI is not supported)
- A provider and model connected in OpenCode (uses your own account / BYOK)
- **Node.js `^20.19.0 || >=22.12.0`** and npm (only required when building from source)

### 3-Step Setup

1. **Install the plugin**

   ```bash
   opencode plugin add opencode-prompt-optimization
   ```

2. **Reload OpenCode Desktop**

   Restart or reload the Desktop window (the GUI bundle loads at window startup). Verify that the expand icon appears to the left of the Send button.

3. **Expand your first prompt**

   Type a rough draft in the composer (for example, `Build a data dashboard with filters and export`), click the expand icon (or run `/expand <text>` / **Expand prompt** from the command palette), review or edit the structured output, and press `Enter` yourself.

> For manual `opencode.jsonc` configuration, direct `npm install`, or building from source, see [Installation](#installation).

---

## Features

| Area | Capabilities |
|---|---|
| **Prompt Expansion** | Expands vague drafts into structured **Goal, Scope, Context, Requirements, Deliverables, and Acceptance** sections; supports **Concise**, **Balanced** (default), and **Detailed** modes with different length targets. |
| **In-Place Editing** | Writes the expanded prompt directly back into the composer for review; keeps up to **5 versions** in memory with **Undo** and **Regenerate** toast actions. |
| **Reference Preservation** | Masks `@file` mentions, attached references, and leading `/command` tokens as `[[refN]]` before calling the model, then restores them as real clickable chips. |
| **Visual Feedback** | Toolbar button displays a rotating gradient ring and animated composer border while expanding, flipping to a green checkmark on completion. |
| **Model & Thinking** | Pick a specific `provider/model` and reasoning effort (`Thinking`) in Settings, or leave empty to follow the composer; every model uses the same prompt template. |
| **Project Context** | Optionally reads `package.json`, rule files, and the current git branch/changed files. Rule files are read per source — your project first, then the global OpenCode config dir — and you choose which files to read in **Settings > Read files**. |
| **Bilingual & Output Language** | Ships English and Simplified Chinese UI; output language defaults to the app locale and can be pinned to English, Chinese, or input language. |
| **Session Outline *(Experimental)*** | Optional right-hand panel listing your messages in the current session with click-to-scroll, active highlight, **Load earlier**, and **Latest** controls. |

---

## Screenshots

| Composer (Idle) | Composer (Expanding) |
|---|---|
| ![Composer with the expand button left of Send](assets/screenshots/composer-idle.png) | ![Gradient composer border while the model works](assets/screenshots/composer-loading.png) |

*The expand button sits to the left of Send. While the model works, both the icon ring and composer border animate (see the [Demo GIF](#opencode-prompt-optimization) above for the full flow).*

![Prompt Optimization settings page](assets/screenshots/settings-en.png)

*Settings page (`Settings > Prompt Optimization`) with mode, output language, model picker, thinking effort, project context, session outline, and animation toggles.*

![Read files settings: project and global rule files](assets/screenshots/readfiles-en.png)

*Read files: pick rule files per source — your project and the global OpenCode config dir — with exists/missing status, **First match** / **Read all**, and an optional fallback to global.*

---

## Example Output

**Draft (typed as-is):**

> 帮我做一个数据看板，包含筛选和导出

With **Project context** enabled, one run in **Concise** mode produced:

<details>
<summary>View expanded prompt</summary>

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

Notice how the single-sentence draft was enriched with explicit in/out scope, real repository facts (existing dependencies and tooling rules), numbered requirements, deliverables, and verifiable acceptance checks—flagging unverified APIs (`未验证`) instead of inventing them.

---

## Installation

Add the plugin to your **global** OpenCode configuration (Desktop loads GUI plugins only from the global config):

- **macOS / Linux:** `~/.config/opencode/opencode.jsonc`
- **Windows:** `C:\Users\<you>\.config\opencode\opencode.jsonc`

### From npm (Recommended)

```bash
opencode plugin add opencode-prompt-optimization
```

To pin a specific version, append it (for example, `opencode plugin add opencode-prompt-optimization@0.3.7`). A bare name stays on the installed version; `opencode plugin update` upgrades to the latest release.

Or configure `opencode.jsonc` manually:

```jsonc
{
  "plugins": ["opencode-prompt-optimization"]
}
```

With custom options:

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

### With npm Directly

If you manage packages yourself, install via npm and point `opencode.jsonc` to the absolute directory (OpenCode does not scan `node_modules` automatically):

```bash
npm install opencode-prompt-optimization@0.3.7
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

### From Source

```bash
git clone https://github.com/rwjxrj/opencode-prompt-optimization.git
cd opencode-prompt-optimization
npm ci
```

`npm ci` runs `prepare`, building `dist/` (`dist/index.js` server, `dist/rpc.js` RPC contract, `dist/gui-experimental.cjs` Desktop GUI bundle). Point your global config at the local directory (on Windows, use forward slashes like `"D:/path/to/opencode-prompt-optimization"`):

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

### Reload and Confirm

Reload the Desktop window or restart OpenCode Desktop, then verify:

- **Settings > Extensions > Plugins** lists `prompt-optimization` as enabled.
- Command palette includes **Expand prompt**.
- Every composer shows the expand icon left of Send (hover for **Optimize prompt**).

---

## Usage

### Entry Points

| Entry | How |
|---|---|
| **Toolbar icon** | Click the icon left of Send (hover shows **Optimize prompt**) |
| **Command palette** | Search `Expand prompt` |
| **Slash command** | Type `/expand <text>` |
| **Regenerate** | Toast action, or command palette **Regenerate prompt** |
| **Restore original** | Toast **Undo**, or command palette **Restore original prompt** |
| **Switch versions** | Command palette **Previous expanded version** / **Next expanded version** |
| **Toggle mode** | Command palette **Toggle expansion mode** |
| **Session outline** | Command palette **Toggle session outline**, or side panel `+` menu |
| **Settings** | Command palette **Prompt Optimization settings** |

### Keyboard Shortcuts

There are **no default keyboard shortcuts** to avoid host conflicts. Bind any of these command IDs in **Settings > Shortcuts**:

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

### References, Versions, and Toasts

- **References (`@file`, `/command`):** Masked as `[[ref1]]`, `[[ref2]]` before the model call and restored verbatim afterwards, keeping `@` mentions as real chips across expansions, undos, and version switches. Every original reference must survive and no unknown placeholder may appear, or the draft is left untouched with a warning toast.
- **Version stack:** Keeps up to 5 generated versions per draft in memory for the current window. Editing the draft resets the stack.
- **Guarded actions:** Switching sessions or editing text prevents Undo from overwriting your newer draft. Failure toasts include the server `code` and `message` when available.

### Session Outline *(Experimental)*

Off by default. Enable it in **Settings > Prompt Optimization**, then run **Toggle session outline** or select **Session outline** from the side panel `+` menu:

- Lists your messages in the current session, numbered, with markdown markers stripped.
- Clicking an entry scrolls to that message and highlights the current reading position.
- **Load earlier** fetches older pages via the message store; **Latest** jumps to the bottom.

---

## Configuration

### GUI Settings

Open **Settings > Prompt Optimization** (or command `prompt-optimization.settings`). Settings persist in `Store.global` and override `opencode.jsonc` options when explicitly set:

| Setting | Description |
|---|---|
| **Mode** | `concise` (minimal), `balanced` (default), or `full`; concise keeps only essentials, balanced/full share the standard density and have no fixed word target |
| **Output language** | Follow app locale (default), pin English or Chinese, or follow the draft's input language |
| **Model** | Search connected providers/models via the `catalog` RPC, pick `auto` / `composer`, or type `provider/model` |
| **Thinking** | Reasoning effort (`variant`) for expansions; empty follows the composer |
| **Project context** | Read whitelisted project facts (`package.json`, rule files, git status) |
| **Read files** | Choose which rule files to read from the project and from the global OpenCode config dir (default: project whitelist, global `AGENTS.md`), pick **First match** or **Read all**, and set whether to fall back to global when the project has none |
| **Session outline** | Enable the experimental right-side message list |
| **Toolbar animation** | Animate the toolbar icon and composer border while expanding (on by default) |
| **Support the project** | Opens the GitHub repository; the first successful expansion also offers a one-time **Star on GitHub** toast action |

### Plugin Options (`opencode.jsonc`)

| Key | Default | Description |
|---|---|---|
| `model` | `"auto"` | `"auto"`, `"composer"`, or `"provider/model"` |
| `mode` | `"balanced"` | `"concise"`, `"balanced"`, or `"full"` |
| `maxRounds` | `5` | Max generated versions per draft (including v1) |
| `timeoutMs` | `30000` | Abort expansion and keep draft untouched after timeout |
| `maxGrowth` | `5` | Reject output above `max(per-mode ceiling, original × maxGrowth)`; ceilings are concise 1500, balanced 2500, full 5000 |
| `minChars` | `10` | Skip drafts shorter than this (including references) |
| `maxPromptChars` | `6000` | Skip drafts longer than this |
| `skipPatterns` | built-in | Array of regex strings; replaces the built-in skip list |
| `projectContext` | `true` | Enable whitelisted project context injection |
| `projectContextBudget` | `2048` | Character budget for injected project context |
| `contextFiles` | project whitelist | Rule files to read from the project directory |
| `contextGlobalFiles` | `["AGENTS.md"]` | Rule files to read from the global OpenCode config dir |
| `contextReadMode` | `"first"` | `"first"` (first existing file per source) or `"all"` (read every enabled file) |
| `contextIncludeGlobal` | `true` | In `first` mode, fall back to the global config dir when the project has no matching file |
| `draftFallback` | `true` | Enable DOM fallback on Home / unmounted draft pages |
| `prompts` | built-in | Map of glob → prompt template; every model uses the same built-in template unless you override it |

<details>
<summary>Model selection &amp; project context details</summary>

#### Model selection
- `composer`: Uses the model currently selected in the composer.
- `auto`: Prefers composer model → session model → server default → cheap chat model. (If `auto` falls back to a rate-limited free model, switch to `composer` or an explicit paid model.)
- Explicit `provider/model`: Used as-is.
- The **Thinking** selector lists the picked model's `reasoningEffort` variants and sends the chosen value as `variant`.

#### Project context: sources and rule files
`package.json` (name, description, dependency names) and the current git branch/changed-file names are read from the project directory (cached for 5 minutes per directory, capped at `projectContextBudget`).

Rule files are read per source, so a stray rule file in your home directory or the global config no longer leaks into every project:
- **Project** — your project directory. Default candidates: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `.windsurfrules`, `CONVENTIONS.md`, `.github/copilot-instructions.md`.
- **Global · OpenCode** — the OpenCode config dir (`$XDG_CONFIG_HOME/opencode` or `~/.config/opencode`). Default: `AGENTS.md` only.

Two read strategies:
- **First match** (default) — read the first existing file in each source; if the project has no matching file, fall back to global (toggleable).
- **Read all** — read every enabled file from both sources, then apply `projectContextBudget`.

Pick files, add custom names, and switch strategies under **Settings > Prompt Optimization → Read files**. Unchecking a file keeps it in the list and only stops reading it.

</details>

---

## Privacy & Limitations

### Privacy

- Drafts are sent **only** to the model provider you connected in OpenCode.
- Never persists drafts, keys, or credentials; never occupies your session context window.
- Never reads `.env`, `.pem`, `credentials*`, or source code files for project context.
- Zero telemetry and no maintainer-operated proxy. See [SECURITY.md](SECURITY.md) for details.

### Architecture & Limitations

- **Experimental API:** The Desktop GUI plugin API is experimental; pin `@opencode/plugin` to your Desktop version (`2.2.5`). No terminal TUI implementation exists.
- **Best-effort DOM integration:** OpenCode Desktop has no official composer-toolbar slot, so the expand button is injected left of `[data-action="composer-submit"]` inside `[data-slot="composer-actions"]` and re-mounted via `MutationObserver`. On Home/draft pages without a mounted session, a DOM fallback reads/writes the bottom-most input (disable with `draftFallback: false`).
- **Mention preservation:** `composer.setText()` flattens `@` chips, so the plugin updates `[data-component="composer-editor"]` directly to preserve mention spans (falling back to `setText()` if not found).
- **Session outline:** Relies on undocumented timeline attributes (`data-message-id`, `message-<id>`) and degrades to a toast rather than guessing scroll positions.
- **Thinking selector:** Only appears after picking an explicit model in Settings (`auto` / `composer` / empty always follow the composer).

---

## Documentation

| Document | Description |
|---|---|
| [CHANGELOG.md](CHANGELOG.md) | Release history and version-by-version changes |
| [docs/EVAL.md](docs/EVAL.md) | Prompt expansion evaluation rubric, 10 test drafts, and A/B checks |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Development workflow, module boundaries, and PR guidelines |
| [SECURITY.md](SECURITY.md) | Security scope and vulnerability reporting |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Community standards and enforcement |
| [LICENSE](LICENSE) | MIT License and upstream attribution |

---

## Development & Contributing

```bash
npm ci               # Install dependencies & build dist/
npm run verify       # Run typecheck + vitest + build + GUI smoke test
```

<details>
<summary>Individual scripts &amp; repository layout</summary>

```bash
npm run typecheck    # TypeScript check
npm test             # Vitest unit tests (Node environment)
npm run build        # Build server (tsc) and GUI bundle (vite)
npm run smoke:gui    # Run GUI smoke test against stubbed host modules
```

```text
src/
├── index.ts              Server entry and RPC registration
├── rpc.ts                Shared RPC contract
├── gui.tsx               Desktop GUI entry
├── gui/
│   ├── commands.ts       Command palette & slash commands
│   ├── controller.ts     Expand, regenerate, undo, version stack
│   ├── draft.ts          DOM fallback for Home / draft sessions
│   ├── failure.ts        RPC error formatting
│   ├── toolbar.ts        Composer toolbar button (DOM injection)
│   ├── settings.tsx      Settings page & model picker
│   ├── catalog.ts        Provider catalog helpers
│   ├── outline.tsx       Session outline panel
│   └── state.ts          Per-session version state
├── optimizer.ts          Bypass rules, reference masking, validation
├── prompts.ts            Default and model-family prompts
├── model.ts              Model selection logic
├── project-context.ts    Whitelisted context reader & budget
└── config.ts             Option resolution
```

GitHub Actions CI runs `npm ci`, `npm run verify`, and `npm pack --dry-run` on Windows and Ubuntu with Node 20.19 and 22.12.

</details>

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request.

---

## FAQ

- **Is this a TUI plugin?**  
  No. It uses the OpenCode Desktop GUI composer API; the terminal TUI is not supported.
- **Does it send the prompt automatically?**  
  No. It writes the expanded prompt back into the composer and leaves pressing `Enter` to you.
- **Does it support `@` file mentions?**  
  Yes. Mentions are masked before the model call and restored as real clickable chips afterwards, including after Undo and version switches. Plain email addresses are not treated as mentions.
- **What happens if expansion fails or times out?**  
  Your original draft is left untouched, and a toast displays the server error `code` and `message` when available.
- **Why are there no default keyboard shortcuts?**  
  To avoid conflicting with host or user keybindings. Assign your own in **Settings > Shortcuts**.
- **Is it free?**  
  Yes, MIT-licensed. You use your own connected OpenCode model provider (BYOK).

---

## License

[MIT](LICENSE)

This project is a modified derivative of [opencode-prompt-expand](https://github.com/ConnorYyy/opencode-prompt-expand) by ConnorYyy, used under the MIT License. The original copyright notice is retained in [LICENSE](LICENSE).
