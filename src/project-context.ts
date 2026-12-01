import { readFile, stat } from "node:fs/promises"
import { homedir } from "node:os"
import { join, resolve } from "node:path"
import {
  DEFAULT_CONTEXT_FILES,
  DEFAULT_GLOBAL_CONTEXT_FILES,
  type ContextReadMode,
  type VcsSummary,
} from "./types.js"

export const RULE_FILES = DEFAULT_CONTEXT_FILES

const SENSITIVE = /(^|[\\/])(\.env|.*\.pem|.*\.key|credentials.*)$/i

type CacheEntry = { value: string; expires: number }
const cache = new Map<string, CacheEntry>()
const CACHE_MS = 5 * 60 * 1000

export function clearProjectContextCache(): void {
  cache.clear()
}

function truncate(value: string, limit: number): string {
  if (limit <= 0) return ""
  return Array.from(value).slice(0, limit).join("")
}

function isSensitive(path: string): boolean {
  return SENSITIVE.test(path)
}

function packageSummary(packageJson: unknown): string {
  if (!packageJson || typeof packageJson !== "object") return ""
  const data = packageJson as Record<string, unknown>
  const lines: string[] = []
  if (typeof data.name === "string") lines.push(`name: ${data.name}`)
  if (typeof data.description === "string") lines.push(`description: ${data.description}`)

  const dependencies = data.dependencies
  if (dependencies && typeof dependencies === "object" && !Array.isArray(dependencies)) {
    const names = Object.keys(dependencies as Record<string, unknown>)
    if (names.length > 0) lines.push(`dependencies: ${names.join(", ")}`)
  }

  return lines.join("\n")
}

async function readPackageSummary(directory: string): Promise<string> {
  const path = join(directory, "package.json")
  if (isSensitive(path)) return ""
  try {
    const raw = await readFile(path, "utf8")
    return packageSummary(JSON.parse(raw))
  } catch {
    return ""
  }
}

async function readRuleChunks(
  directory: string,
  files: string[],
  mode: ContextReadMode,
): Promise<{ chunks: string[]; hit: boolean }> {
  const chunks: string[] = []
  let hit = false
  for (const file of files) {
    const path = join(directory, file)
    if (isSensitive(path)) continue
    try {
      const trimmed = (await readFile(path, "utf8")).trim()
      if (!trimmed) continue
      chunks.push(`# ${file}\n${trimmed}`)
      hit = true
      if (mode === "first") break
    } catch {
      // Missing rule file is expected; try the next candidate.
    }
  }
  return { chunks, hit }
}

async function readRules(
  projectDir: string,
  projectFiles: string[],
  globalFiles: string[],
  mode: ContextReadMode,
  includeGlobal: boolean,
): Promise<string> {
  const chunks: string[] = []
  let projectHit = false

  if (projectDir) {
    const project = await readRuleChunks(projectDir, projectFiles, mode)
    chunks.push(...project.chunks)
    projectHit = project.hit
  }

  // "all" reads every enabled source; "first" only falls back to global when the
  // project had no hit (unless the fallback is disabled).
  if (includeGlobal && (mode === "all" || !projectHit)) {
    const global = await readRuleChunks(resolveGlobalDirectory(), globalFiles, mode)
    chunks.push(...global.chunks)
  }

  return chunks.join("\n\n")
}

function normalizeFiles(files: string[] | undefined, fallback: string[]): string[] {
  if (!Array.isArray(files)) return fallback
  const cleaned = files
    .filter((file): file is string => typeof file === "string")
    .map((file) => file.trim())
    .filter((file) => file && !file.includes("..") && !/^([A-Za-z]:|[\\/])/.test(file))
  return cleaned.length > 0 ? cleaned : fallback
}

/** The opencode config dir: honors XDG_CONFIG_HOME, else <home>/.config, never a hard-coded drive. */
export function resolveGlobalDirectory(): string {
  const base = process.env.XDG_CONFIG_HOME?.trim() || join(homedir(), ".config")
  return join(base, "opencode")
}

/**
 * The home directory is what the composer falls back to on Home/draft pages. Reading rules
 * from there is what leaked unrelated global tool notes, so treat it as "no project".
 */
function effectiveProjectDir(directory: string): string {
  if (!directory) return ""
  const normalized = resolve(directory)
  const home = resolve(homedir())
  return process.platform === "win32"
    ? normalized.toLowerCase() === home.toLowerCase()
      ? ""
      : normalized
    : normalized === home
      ? ""
      : normalized
}

async function fileExists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

export type ContextSource = "project" | "global"

export type ContextFileEntry = {
  source: ContextSource
  name: string
  path: string
  exists: boolean
}

export type ContextInfo = {
  projectDir: string
  globalDir: string
  entries: ContextFileEntry[]
}

export async function readContextInfo(
  projectDir: string,
  projectFiles?: string[],
  globalFiles?: string[],
): Promise<ContextInfo> {
  const globalDir = resolveGlobalDirectory()
  const projectDirResolved = effectiveProjectDir(projectDir)
  const project = normalizeFiles(projectFiles, DEFAULT_CONTEXT_FILES)
  const global = normalizeFiles(globalFiles, DEFAULT_GLOBAL_CONTEXT_FILES)
  const entries: ContextFileEntry[] = []

  for (const [source, dir, files] of [
    ["project", projectDirResolved, project],
    ["global", globalDir, global],
  ] as const) {
    for (const name of files) {
      const path = join(dir || ".", name)
      const exists = Boolean(dir) && (await fileExists(path))
      entries.push({ source, name, path, exists })
    }
  }

  return { projectDir: projectDirResolved, globalDir, entries }
}

export type ProjectContextParts = {
  packageSummary?: string
  rules?: string
  branch?: string
  files?: string[]
}

export function resolveProjectDirectory(input: {
  sessionDirectory?: string
  requestDirectory?: string
  pluginDirectory?: string
}): string {
  return (
    input.sessionDirectory?.trim() ||
    input.requestDirectory?.trim() ||
    input.pluginDirectory?.trim() ||
    ""
  )
}

export function formatProjectContext(parts: ProjectContextParts, budget: number): string {
  if (budget <= 0) return ""
  const sections: string[] = []

  if (parts.packageSummary?.trim()) {
    sections.push(`- 技术栈：\n${truncate(parts.packageSummary.trim(), 400)}`)
  }

  if (parts.rules?.trim()) {
    sections.push(`- 规则摘要：\n${truncate(parts.rules.trim(), 1200)}`)
  }

  const gitLines: string[] = []
  if (parts.branch) gitLines.push(`- 当前分支：${parts.branch}`)
  if (parts.files && parts.files.length > 0) {
    gitLines.push(`- 改动文件：${parts.files.slice(0, 12).join(", ")}`)
  }
  if (gitLines.length > 0) {
    sections.push(truncate(gitLines.join("\n"), 300))
  }

  return truncate(sections.join("\n"), budget).trim()
}

export type ContextOptions = {
  projectFiles?: string[]
  globalFiles?: string[]
  mode?: ContextReadMode
  includeGlobal?: boolean
}

export async function readProjectContext(
  directory: string,
  budget: number,
  vcs?: VcsSummary,
  options: ContextOptions = {},
): Promise<string> {
  if (budget <= 0) return ""

  const projectFiles = normalizeFiles(options.projectFiles, DEFAULT_CONTEXT_FILES)
  const globalFiles = normalizeFiles(options.globalFiles, DEFAULT_GLOBAL_CONTEXT_FILES)
  const mode = options.mode === "all" ? "all" : "first"
  const includeGlobal = options.includeGlobal ?? true

  const projectDir = effectiveProjectDir(directory)
  const files = (vcs?.files ?? []).filter((file) => !file.includes("node_modules/")).slice(0, 12)
  const key = [
    projectDir,
    budget,
    vcs?.branch ?? "",
    files.join(","),
    projectFiles.join(","),
    globalFiles.join(","),
    mode,
    includeGlobal ? "1" : "0",
  ].join("\0")
  const now = Date.now()
  const cached = cache.get(key)
  if (cached && cached.expires > now) return cached.value

  const [packageSummary, rules] = await Promise.all([
    projectDir ? readPackageSummary(projectDir) : Promise.resolve(""),
    readRules(projectDir, projectFiles, globalFiles, mode, includeGlobal),
  ])

  const value = formatProjectContext(
    {
      packageSummary,
      rules,
      branch: vcs?.branch,
      files,
    },
    budget,
  )

  cache.set(key, { value, expires: now + CACHE_MS })
  return value
}
