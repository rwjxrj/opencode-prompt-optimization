import type { SetupContext } from "@opencode/plugin/gui"
import { createStore } from "solid-js/store"
import { resolveConfig, resolveLanguage } from "../config.js"
import { countChars, documentFromModel, documentFromText, documentText, maskDocument, shouldSkip } from "../optimizer.js"
import type { DraftDoc } from "../optimizer.js"
import { PromptOptimization } from "../rpc.js"
import type { OptimizeResult } from "../types.js"
import { adoptElements, readEditorDoc, writeDocument } from "./composer-dom.js"
import type { definition } from "./definition.js"
import { DEFAULT_GLOBAL_FILES, DEFAULT_PROJECT_CONTEXT_FILES, REPO_URL } from "./definition.js"
import { DRAFT_KEY, type DraftComposer, type TargetComposer } from "./draft.js"
import { failureDetail } from "./failure.js"
import { RunStore } from "./state.js"

type Ctx = SetupContext<typeof definition>
type Target = { key: string; composer: TargetComposer; directory?: string }

/** How an expand attempt ended, so the toolbar can show success feedback. */
export type ExpandOutcome = "done" | "skipped" | "failed"

export type Controller = {
  expand(input?: string, sessionID?: string): Promise<ExpandOutcome>
  regenerate(sessionID?: string): Promise<ExpandOutcome>
  restore(sessionID?: string): void
  previous(sessionID?: string): void
  next(sessionID?: string): void
  toggleMode(): void
}

export function createController(ctx: Ctx, draft: DraftComposer): Controller {
  const store = new RunStore(5)
  const [busy, setBusy] = createStore<Record<string, boolean>>({})

  function currentConfig() {
    const prefs = ctx.stores.prefs.value
    const storedModel = prefs.model?.trim()
    const projectFiles = [
      ...new Set([...DEFAULT_PROJECT_CONTEXT_FILES, ...(prefs.contextFiles ?? [])]),
    ].filter((name) => !(prefs.contextDisabledFiles ?? []).includes(name))
    const globalFiles = [
      ...new Set([...DEFAULT_GLOBAL_FILES, ...(prefs.contextGlobalFiles ?? [])]),
    ].filter((name) => !(prefs.contextDisabledGlobalFiles ?? []).includes(name))

    // The settings store must not silently override opencode.jsonc with its
    // old default "auto". Empty or "auto" means "use the configured model".
    return resolveConfig(ctx.options as Record<string, unknown>, {
      mode: prefs.mode,
      model: storedModel && storedModel !== "auto" ? storedModel : undefined,
      projectContext: prefs.projectContext,
      projectContextFiles: projectFiles,
      contextGlobalFiles: globalFiles,
      contextReadMode: prefs.contextReadMode,
      contextIncludeGlobal: prefs.contextIncludeGlobal,
      language: resolveLanguage(prefs.language, ctx.locale?.locale?.() ?? "en"),
    })
  }

  function info(titleKey: string, descriptionKey?: string, description?: string) {
    ctx.toast.show({
      title: ctx.t(titleKey),
      ...(descriptionKey ? { description: ctx.t(descriptionKey) } : description ? { description } : {}),
      variant: "default",
    })
  }

  function error(titleKey: string, descriptionKey?: string, detail?: string) {
    const base = descriptionKey ? ctx.t(descriptionKey) : ""
    const extra = detail?.trim().slice(0, 300)
    const description = [base, extra].filter(Boolean).join(" ")
    ctx.toast.show({
      title: ctx.t(titleKey),
      ...(description ? { description } : {}),
      variant: "error",
    })
  }

  function currentDirectory(): string | undefined {
    try {
      const session = ctx.sessions.current()
      if (session?.directory) return session.directory

      const server =
        ctx.servers.get("sidecar") ??
        ctx.servers
          .list()
          .map((id) => ctx.servers.get(id))
          .find((entry) => entry !== undefined)

      return server?.data.location.default().directory
    } catch {
      return undefined
    }
  }

  function target(sessionID?: string): Target | undefined {
    const session = ctx.sessions.current()

    if (session) {
      if (sessionID && sessionID !== session.id) return undefined

      const screen = ctx.screen.current()
      if (!screen) {
        error("toast.noComposer", "toast.noComposerDesc")
        return undefined
      }

      return {
        key: session.id,
        composer: screen.composer,
        directory: currentDirectory(),
      }
    }

    // Home and draft sessions have no official composer API. The bottom
    // "Expand" button is only rendered outside plugin pages; use the DOM
    // adapter there, and never write a draft result into another session.
    if (sessionID && sessionID !== DRAFT_KEY) return undefined
    if (ctx.options.draftFallback === false) {
      error("toast.noComposer", "toast.noComposerDesc")
      return undefined
    }
    const path = ctx.router.path()
    if (path.startsWith("/settings") || path.startsWith("/plugins")) {
      error("toast.noComposer", "toast.noComposerDesc")
      return undefined
    }
    if (!draft.available()) {
      error("toast.noComposer", "toast.noComposerDesc")
      return undefined
    }

    return { key: DRAFT_KEY, composer: draft.composer, directory: currentDirectory() }
  }

  function notifySkip(reason: string | undefined, notify: boolean) {
    if (!notify) return
    if (reason === "too_short") info("toast.tooShort")
  }

  function write(current: Target, doc: DraftDoc) {
    if (!writeDocument(doc)) current.composer.setText(documentText(doc))
    current.composer.focus()
  }

  function undo(sessionID: string, written: DraftDoc, original: DraftDoc) {
    const current = target(sessionID)
    if (!current || current.key !== sessionID) return

    if (current.composer.text() !== documentText(written)) {
      info("toast.edited")
      return
    }

    try {
      write(current, original)
      store.clear(sessionID)
      ctx.toast.show({ title: ctx.t("toast.restored"), variant: "success" })
    } catch {
      error("toast.failed", "toast.failedDesc")
    }
  }

  async function expand(input?: string, sessionID?: string): Promise<ExpandOutcome> {
    const current = target(sessionID)
    if (!current) return "skipped"
    if (busy[current.key]) return "skipped"

    const config = currentConfig()
    const variant = ctx.stores.prefs.value.variant?.trim()
    const hasInput = typeof input === "string" && input.trim().length > 0
    const editorDoc = readEditorDoc() ?? documentFromText(current.composer.text())
    const doc = hasInput ? documentFromText(input!.trim()) : editorDoc

    if (!documentText(doc).trim()) return "skipped"

    const decision = shouldSkip(documentText(doc), config)
    if (decision.skip) {
      notifySkip(decision.reason, decision.notify)
      return "skipped"
    }

    // `/expand <text>` replaces whatever was in the composer, so keep that draft as the undo target.
    const run = hasInput ? store.start(current.key, editorDoc) : store.sync(current.key, doc)

    let round = 1
    let previous: string | undefined

    if (!hasInput && run.versions.length > 0) {
      const version = run.versions[run.index]
      if (version && current.composer.text() === documentText(version)) {
        round = run.versions.length + 1
        previous = documentText(version)
      }
    }

    if (round > config.maxRounds) {
      info("toast.limit")
      return "skipped"
    }

    setBusy(current.key, true)
    try {
      const result = (await ctx.client.rpc(PromptOptimization).optimize({
        text: maskDocument(doc),
        mode: config.mode,
        round,
        ...(previous ? { previous } : {}),
        ...(current.key !== DRAFT_KEY ? { sessionID: current.key } : {}),
        ...(current.directory ? { directory: current.directory } : {}),
        ...(current.composer.model() ? { composerModel: current.composer.model() } : {}),
        modelPreference: config.model,
        ...(variant ? { variant } : {}),
        projectContext: config.projectContext,
        projectContextFiles: config.contextFiles,
        contextGlobalFiles: config.contextGlobalFiles,
        contextReadMode: config.contextReadMode,
        contextIncludeGlobal: config.contextIncludeGlobal,
        language: config.language,
      })) as OptimizeResult

      if (!result.ok) {
        const detail = failureDetail(result)
        console.error("[prompt-optimization] optimize failed:", detail)
        if (result.code === "no_model") {
          error("toast.noModel", "toast.noModelDesc", detail)
        } else {
          error("toast.failed", "toast.failedDesc", detail)
        }
        return "failed"
      }

      const expanded = documentFromModel(result.text, doc)
      if (!expanded) {
        console.error(
          "[prompt-optimization] optimize failed: references changed by the model",
          { refs: doc.refs, output: result.text.slice(0, 500) },
        )
        error("toast.failed", "toast.reference")
        return "failed"
      }

      // The screen's composer follows the route, so a write after the user
      // switched sessions would land in the new one: re-check before writing.
      const routed = ctx.sessions.current()
      const switched = current.key === DRAFT_KEY ? routed !== undefined : routed?.id !== current.key
      if (switched) {
        info("toast.sessionChanged")
        return "skipped"
      }

      adoptElements(doc, expanded)
      write(current, expanded)
      store.push(current.key, run.original, expanded)

      const before = countChars(documentText(doc))
      const after = countChars(documentText(expanded))
      // Ask for a star once, on the first successful expansion, by adding it to
      // the success toast instead of a second toast. The flag is set when shown,
      // so dismissing the toast does not bring it back.
      const askStar = !ctx.stores.prefs.value.star
      if (askStar) {
        ctx.stores.prefs.update((draft) => {
          draft.star = true
        })
      }
      ctx.toast.show({
        title: ctx.t("toast.expanded"),
        description: `${before} → ${after} ${ctx.t("toast.chars")}`,
        variant: "success",
        duration: 10_000,
        actions: [
          {
            label: ctx.t("action.undo"),
            run: () => undo(current.key, expanded, run.original),
          },
          {
            label: ctx.t("action.regenerate"),
            run: () => void expand(undefined, current.key),
          },
          ...(askStar
            ? [
                {
                  label: ctx.t("action.star"),
                  run: () => ctx.system.openExternal(REPO_URL),
                },
              ]
            : []),
        ],
      })
      return "done"
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause)
      console.error("[prompt-optimization] expand failed:", message)
      error("toast.failed", "toast.failedDesc", message)
      return "failed"
    } finally {
      setBusy(current.key, false)
    }
  }

  function regenerate(sessionID?: string): Promise<ExpandOutcome> {
    return expand(undefined, sessionID)
  }

  function restore(sessionID?: string): void {
    const current = target(sessionID)
    if (!current) return

    const run = store.get(current.key)
    if (!run || run.versions.length === 0) {
      info("toast.noVersions")
      return
    }

    const version = run.versions[run.index]
    if (!version || current.composer.text() !== documentText(version)) {
      info("toast.edited")
      return
    }

    try {
      write(current, run.original)
      store.clear(current.key)
      ctx.toast.show({ title: ctx.t("toast.restored"), variant: "success" })
    } catch {
      error("toast.failed", "toast.failedDesc")
    }
  }

  function step(delta: -1 | 1, sessionID?: string): void {
    const current = target(sessionID)
    if (!current) return

    const run = store.sync(current.key, documentFromText(current.composer.text()))
    if (run.versions.length === 0) {
      info("toast.noVersions")
      return
    }

    const next = run.index + delta
    if (next < 0 || next >= run.versions.length) {
      info("toast.noVersions")
      return
    }

    const version = run.versions[next]!
    try {
      write(current, version)
      store.setIndex(current.key, next)
    } catch {
      error("toast.failed", "toast.failedDesc")
    }
  }

  function toggleMode(): void {
    const order = ["concise", "balanced", "full"] as const
    const configured = ctx.options.mode
    const fallback =
      configured === "concise" || configured === "balanced" || configured === "full"
        ? configured
        : "balanced"
    const current = ctx.stores.prefs.value.mode ?? fallback
    const next = order[(order.indexOf(current) + 1) % order.length]
    ctx.stores.prefs.update((draft) => {
      draft.mode = next
    })
    info(
      next === "concise" ? "toast.modeConcise" : next === "balanced" ? "toast.modeBalanced" : "toast.modeFull",
    )
  }

  return {
    expand,
    regenerate,
    restore,
    previous: (sessionID?: string) => step(-1, sessionID),
    next: (sessionID?: string) => step(1, sessionID),
    toggleMode,
  }
}
