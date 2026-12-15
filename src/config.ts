import { DEFAULT_PROMPTS } from "./prompts.js"
import { DEFAULT_CONTEXT_FILES, DEFAULT_GLOBAL_CONTEXT_FILES } from "./types.js"
import type { ContextReadMode, Mode, PluginOptions } from "./types.js"

export type OutputLanguage = "zh" | "en" | "input"

export type Config = {
  model: string
  mode: Mode
  maxRounds: number
  timeoutMs: number
  maxGrowth: number
  minChars: number
  maxPromptChars: number
  skipPatterns: RegExp[]
  projectContext: boolean
  projectContextBudget: number
  contextFiles: string[]
  contextGlobalFiles: string[]
  contextReadMode: ContextReadMode
  contextIncludeGlobal: boolean
  draftFallback: boolean
  prompts: Record<string, string>
  language: OutputLanguage
}

export type ConfigOverrides = {
  mode?: Mode
  model?: string
  projectContext?: boolean
  projectContextFiles?: string[]
  contextGlobalFiles?: string[]
  contextReadMode?: ContextReadMode
  contextIncludeGlobal?: boolean
  language?: OutputLanguage
}

export const DEFAULT_SKIP_PATTERNS: RegExp[] = [
  /^\s*(git|npm|pnpm|yarn|bun|docker|kubectl|ls|cd|cat|curl)\b/i,
  /^\s*[\/!]/,
  /^(继续|好的|收到|谢谢|可以|ok|okay|yes|no|go|continue|thanks?)[。.!！]?$/i,
  /^\s*[\d\W]{1,3}\s*$/,
]

export const DEFAULT_CONFIG: Config = {
  model: "auto",
  mode: "balanced",
  maxRounds: 5,
  timeoutMs: 30000,
  maxGrowth: 5,
  minChars: 10,
  maxPromptChars: 6000,
  skipPatterns: DEFAULT_SKIP_PATTERNS,
  projectContext: true,
  projectContextBudget: 2048,
  contextFiles: DEFAULT_CONTEXT_FILES,
  contextGlobalFiles: DEFAULT_GLOBAL_CONTEXT_FILES,
  contextReadMode: "first",
  contextIncludeGlobal: true,
  draftFallback: true,
  prompts: DEFAULT_PROMPTS,
  language: "input",
}

/** "auto" (or unset) follows the app locale: zh* becomes Chinese, everything else English. */
export function resolveLanguage(pref: string | undefined, locale: string): OutputLanguage {
  if (pref === "zh" || pref === "en" || pref === "input") return pref
  return locale.toLowerCase().startsWith("zh") ? "zh" : "en"
}

function numberOption(value: unknown, fallback: number, min: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.max(min, Math.floor(value))
}

function booleanOption(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback
}

function stringArrayOption(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback
  // An explicit empty list means "no files" (every checkbox disabled), not the default list.
  return value.filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "")
}

function compilePatterns(value: unknown): RegExp[] {
  if (!Array.isArray(value)) return DEFAULT_SKIP_PATTERNS
  const patterns: RegExp[] = []
  for (const entry of value) {
    if (typeof entry !== "string") continue
    try {
      patterns.push(new RegExp(entry, "i"))
    } catch {
      // Invalid user pattern: ignore it rather than breaking plugin setup.
    }
  }
  return patterns
}

function mergePrompts(value: unknown): Record<string, string> {
  // Keep user rules ahead of the built-in default so any custom glob wins.
  const merged: Record<string, string> = {}
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, prompt] of Object.entries(value)) {
      if (typeof prompt === "string" && prompt.trim()) merged[key] = prompt
    }
  }
  for (const [key, prompt] of Object.entries(DEFAULT_PROMPTS)) {
    if (!(key in merged)) merged[key] = prompt
  }
  return merged
}

export function resolveConfig(options: PluginOptions = {}, overrides: ConfigOverrides = {}): Config {
  const mode = overrides.mode ?? options.mode
  const model = overrides.model ?? options.model
  const projectContext = overrides.projectContext ?? options.projectContext
  const contextReadMode = overrides.contextReadMode ?? options.contextReadMode
  const contextIncludeGlobal = overrides.contextIncludeGlobal ?? options.contextIncludeGlobal

  return {
    model: typeof model === "string" && model.trim() ? model.trim() : DEFAULT_CONFIG.model,
    mode:
      mode === "concise" || mode === "balanced" || mode === "full" ? mode : DEFAULT_CONFIG.mode,
    maxRounds: numberOption(options.maxRounds, DEFAULT_CONFIG.maxRounds, 1),
    timeoutMs: numberOption(options.timeoutMs, DEFAULT_CONFIG.timeoutMs, 500),
    maxGrowth: numberOption(options.maxGrowth, DEFAULT_CONFIG.maxGrowth, 1),
    minChars: numberOption(options.minChars, DEFAULT_CONFIG.minChars, 1),
    maxPromptChars: numberOption(options.maxPromptChars, DEFAULT_CONFIG.maxPromptChars, 1),
    skipPatterns: compilePatterns(options.skipPatterns),
    projectContext: booleanOption(projectContext, DEFAULT_CONFIG.projectContext),
    projectContextBudget: numberOption(
      options.projectContextBudget,
      DEFAULT_CONFIG.projectContextBudget,
      0,
    ),
    contextFiles: stringArrayOption(
      overrides.projectContextFiles ?? options.contextFiles,
      DEFAULT_CONFIG.contextFiles,
    ),
    contextGlobalFiles: stringArrayOption(
      overrides.contextGlobalFiles ?? options.contextGlobalFiles,
      DEFAULT_CONFIG.contextGlobalFiles,
    ),
    contextReadMode:
      contextReadMode === "all" ? "all" : contextReadMode === "first" ? "first" : DEFAULT_CONFIG.contextReadMode,
    contextIncludeGlobal: booleanOption(contextIncludeGlobal, DEFAULT_CONFIG.contextIncludeGlobal),
    draftFallback: booleanOption(options.draftFallback, DEFAULT_CONFIG.draftFallback),
    prompts: mergePrompts(options.prompts),
    language:
      overrides.language === "zh" || overrides.language === "en" || overrides.language === "input"
        ? overrides.language
        : DEFAULT_CONFIG.language,
  }
}
