# Changelog

Notable changes, grouped by type (Added / Changed / Fixed / Removed). Version 0.3.2 onward follows this grouping; earlier entries are kept as-is.

## 0.3.7 — 2026-12-15

### Changed

- **Composed expansion prompt.** `buildPrompt` now assembles one consistent prompt instead of appending override patches: output language is selected once, the fixed six-section format is replaced by optional sections with no "未指定" placeholders, and project context may anchor real commands, paths, and constraints from the rule files.
- **One template for every model.** Removed the built-in `*gpt*` and `*claude*` prompt families; all models use the same template unless you override it via `prompts` globs.
- **Information density instead of word targets.** Removed the ~300/700/1500 character goals; `concise` is the minimal tier and `balanced`/`full` share the standard tier, with length following the amount of information.
- **Regeneration guidance.** Round 2+ now builds on the previous version (fill gaps, drop redundancy) instead of forcing a different wording for its own sake.

### Fixed

- **`contextFiles` option and empty file lists.** The documented `contextFiles` option is now read, and an explicit empty list (all read-file checkboxes off) no longer falls back to the default rule files.
- **`/expand <text>` undo.** Undo now restores the draft that was in the composer before the command ran.
- **Custom prompt priority.** User-defined `prompts` patterns are matched before built-in model globs and can override them.

## 0.3.6 — 2026-12-01

### Added

- **Three expansion modes.** Settings > Mode now offers **Concise**, **Balanced** (default), and **Detailed** instead of a single character target. Concise aims at ~300 chars in three sections, Balanced at ~700 in six, Detailed at ~1500. The toggle command cycles through all three.

### Changed

- **Large-output guard.** The validator no longer rejects a normal expansion just because a short draft grew more than 5×. It now rejects only above a per-mode ceiling (concise 1500, balanced 2500, full 5000) or `original × maxGrowth`, whichever is larger, fixing false `invalid_too_large` failures.

## 0.3.5 — 2026-12-01

### Changed

- **Read files screenshots.** Both READMEs now show the **Read files** settings (Project and Global · OpenCode cards, exists/missing status, First match / Read all, fallback to global) so the npm package page matches the current feature set.

## 0.3.4 — 2026-12-01

### Added
- **Source-aware project context.** Rule files are now read per source — the project directory first, then the global OpenCode config dir (`$XDG_CONFIG_HOME/opencode` or `~/.config/opencode`) — so a rule file in your home directory or global config no longer leaks into every expansion. `package.json` and git facts still come from the project.
- **Read files settings.** A new **Read files** section under Project context shows a Project card and a Global · OpenCode card, each listing its rule files with exists/missing status, per-file checkboxes, an add-file field, and **Reset defaults**. Choose **First match** (first existing file per source, with an optional fallback to global) or **Read all** (every enabled file, then budget-truncated). Defaults: the project whitelist and global `AGENTS.md`.
- New plugin options `contextFiles`, `contextGlobalFiles`, `contextReadMode`, `contextIncludeGlobal`, and a `contextInfo` RPC the settings page uses to show each file's real path and status.

### Fixed
- **Unchecking a file removed the row.** The Read files checkbox now only toggles whether a file is read; unchecked files stay in the list instead of disappearing.

## 0.3.3 — 2026-11-30

### Changed
- **Documentation rewrite.** The English and Chinese READMEs are rewritten for the plugin as it is today: npm/CI/desktop badges, a navigation bar, a three-step Quick Start, a feature table, the composer demo GIF, and refreshed install, configuration and FAQ sections. Stale `0.2.0` references and the "Unreleased" note are gone.

## 0.3.2 — 2026-11-30

### Added
- **Output language setting.** Pick Follow app language (default), Chinese, English, or Follow input. The default follows the desktop locale, so an English UI returns an English prompt instead of a Chinese one. The chosen language wins over the draft's language, including translating an English draft; the old "match the input language" rule is overridden. The Chinese path is unchanged.
- **Support the project.** A row in Settings opens the repository, and the first successful expansion adds a one-time **Star on GitHub** action to the success toast. The prompt is recorded in prefs when shown, so it never repeats.

### Fixed
- **Wrong-session writes.** Re-check the routed session before writing, so an expansion that finishes after you switch sessions no longer overwrites the new draft. The draft is kept and a "session changed" toast appears instead.

## 0.3.1

- Keep `@` mentions as real chips after expansion: drafts are now read from and written to the host composer editor as a document of text and reference segments, instead of `composer.setText()`, which flattened every mention. A mention in the middle of a sentence (the host inserts it without a leading space) is no longer missed, and undo / previous / next version keep the chips too.
- Allow a rewrite to mention the same reference more than once (the prompt already tells the model to reuse the placeholder), so a six-section expansion that names the file twice is no longer rejected as "the model changed the references".

## 0.3.0

- Rename the package and repository to `opencode-prompt-optimization` (plugin id `prompt-optimization`); command ids are now `prompt-optimization.*` and the settings page id changed accordingly.
- Document the npm and `opencode plugin add` installation methods in both READMEs.
- Move the expand entry point to the composer toolbar: an icon button left of the send button, with the **Optimize prompt** / 「提示词优化」 tooltip.
- Remove the composer pill and the bottom fallback button; the toolbar button is mounted with a best-effort DOM injection that re-places itself after host re-renders.
- Expand prompts that contain `@` references or a leading `/command`: references are masked as placeholders, left untouched by the model, and restored verbatim.
- Remove the `skipOnMentions` option and the "contains @ references, skipped" toast.
- Show a loading effect on the toolbar icon while an expansion is running: a rotating gradient ring around the sparkle plus a breathing star, driven by SVG SMIL with a repeat-click guard; when the animation is turned off in Settings > Prompt Optimization, a static ring and button tint still show the busy state.
- Track three toolbar states (`idle` / `loading` / `success`): the button is disabled while loading, then shows a green check with an elastic pop for 1.5 s after a successful expansion; failures return straight to idle.
- Make the composer itself show the state: a rotating conic-gradient "star river" border and a purple-blue glow while loading (painted on the host's `form[data-component="composer"]` through `::before` and `@property --pe-angle`), then a one-shot green glow when the text was replaced.
- `expand()` / `regenerate()` now resolve to `"done" | "skipped" | "failed"` (`ExpandOutcome`) instead of `void`, so the toolbar can react; command-palette callers ignore the value and behave as before.
- Redesign the settings page: title/subtitle header with an unbound-shortcut pill, inline rows with switch controls, and a full-width model picker. The picker searches connected providers and models in a two-column popover, offers `auto` / `composer` / empty presets, and accepts a typed `provider/model`.
- Add the `catalog` RPC so the GUI reads the provider catalog through a public plugin API; models carry a context-size label plus reasoning/fast tags.
- Drop the `settings.note` line and the "(experimental)" suffix on the outline setting (now a badge).
- Add a Thinking selector to the model picker toolbar: the chosen variant (e.g. `low` / `high`) is passed through to the model request, and empty follows the composer; `catalog` now reports each model's `variants`.
- Stop skipping short drafts that carry a reference: the length check now counts the whole draft, so `优化 @src/app.ts 的代码` expands.
- End a reference at CJK/ASCII punctuation, so `请检查 @src/app.ts，再修复登录` no longer hides the rest of the sentence inside the reference.
- Clear a stale Thinking variant when the newly picked model does not offer it, and retry the catalog load after a failure instead of caching the empty result.
- The Settings animation toggle now also gates the composer glow, independent of the OS reduced-motion setting; a thrown expansion returns the toolbar to idle.
- Add a tag-triggered release workflow that publishes with npm trusted publishing and creates the GitHub Release from generated notes.

## 0.2.0

- Add an experimental **session outline** panel: user messages on the right, click to scroll, active entry highlight, load-earlier and jump-to-latest controls.
- Add the `outline` option and a settings toggle; it is off by default.
- Add the `prompt-optimization.outline` command and a side panel `+` menu entry.
- Enabling the outline opens its tab immediately; the `+` menu entry and command work before the host stores the tab id, and closing the tab keeps it closed.
- Message lookup uses the timeline's `data-message-id` rows and `message-<id>` anchors; a miss shows a toast instead of guessing.
- Unrendered messages are located by bisecting the virtualised timeline's scroll offset, loading a page when the search reaches the oldest loaded message.
- Jumps scroll instantly so the host's follow logic cannot cancel them, and only rows inside the timeline scroller are considered.
- Unrendered targets are reached through the app's own `message.previous` / `message.next` commands, which unpin auto-follow and reveal the message; scroll bisection remains the fallback.
- Add tests for title extraction, outline building, and active-row selection.

## 0.1.1

- Fix the npm package README so the English README is primary.
- Move the Chinese README to `docs/README.zh-CN.md`.
- Update the npm install instructions after the first publish.

## 0.1.0

- Initial OpenCode Desktop GUI plugin.
- Expand, regenerate, undo, restore, and version navigation commands.
- Composer pill for mounted sessions.
- Best-effort bottom button and DOM fallback for Home / new-session drafts.
- Settings page for mode, model, and project context.
- Project context from package.json, rule files, and git status.
- OpenAI/Claude-family prompt variants.
- Unit tests and a stubbed GUI smoke test.
