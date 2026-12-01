import type { DraftDoc } from "./optimizer.js"

export type Mode = "concise" | "balanced" | "full"

export type ContextReadMode = "first" | "all"

/** Project rule files tried in order; the first that exists wins in "first" mode. */
export const DEFAULT_CONTEXT_FILES = [
  "AGENTS.md",
  "CLAUDE.md",
  "GEMINI.md",
  ".cursorrules",
  ".windsurfrules",
  "CONVENTIONS.md",
  ".github/copilot-instructions.md",
]

/** The global OpenCode config dir typically holds only AGENTS.md; keep it narrow. */
export const DEFAULT_GLOBAL_CONTEXT_FILES = ["AGENTS.md"]

export type ModelRef = {
  providerID: string
  id: string
  variant?: string
}

export type ComposerModel = {
  providerID: string
  modelID: string
  variant?: string
}

export type ModelInfoLike = {
  id: string
  modelID?: string
  providerID: string
  name?: string
  type?: string
  enabled?: boolean
  status?: string
  cost?: Array<{
    tier?: { type: "context"; size: number }
    input: number
    output: number
    cache?: { read: number; write: number }
  }>
}

export type VcsSummary = {
  branch?: string
  files?: string[]
}

export type OptimizeInput = {
  text: string
  mode: Mode
  round: number
  previous?: string
  sessionID?: string
  directory?: string
  composerModel?: ComposerModel
  modelPreference?: string
  variant?: string
  projectContext?: boolean
  projectContextFiles?: string[]
  contextGlobalFiles?: string[]
  contextReadMode?: ContextReadMode
  contextIncludeGlobal?: boolean
  language?: "zh" | "en" | "input"
}

export type OptimizeResult =
  | { ok: true; text: string; model?: string }
  | { ok: false; code: string; message: string }

export type CatalogModel = {
  id: string
  name: string
  context?: number
  tags: Array<"reasoning" | "fast">
  variants: string[]
  recommended?: boolean
}

export type CatalogProvider = {
  id: string
  name: string
  models: CatalogModel[]
}

export type CatalogResult = {
  providers: CatalogProvider[]
}

export type Run = {
  original: DraftDoc
  versions: DraftDoc[]
  index: number
}

export type PluginOptions = Record<string, unknown>
