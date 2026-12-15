import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { homedir, tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import {
  clearProjectContextCache,
  formatProjectContext,
  readContextInfo,
  readProjectContext,
  resolveGlobalDirectory,
  resolveProjectDirectory,
} from "../src/project-context.js"

describe("formatProjectContext", () => {
  it("formats package, rules, branch, and files", () => {
    const result = formatProjectContext(
      {
        packageSummary: "name: demo\ndependencies: react, vite",
        rules: "Use TypeScript.",
        branch: "feat/statusbar",
        files: ["src/app.ts", "src/status.ts"],
      },
      2048,
    )

    expect(result).toContain("技术栈")
    expect(result).toContain("react")
    expect(result).toContain("Use TypeScript.")
    expect(result).toContain("feat/statusbar")
    expect(result).toContain("src/status.ts")
  })

  it("respects the budget", () => {
    const result = formatProjectContext(
      {
        packageSummary: "x".repeat(1000),
        rules: "y".repeat(2000),
        branch: "main",
        files: ["a.ts"],
      },
      100,
    )

    expect(Array.from(result).length).toBeLessThanOrEqual(100)
  })

  it("returns empty for a zero budget", () => {
    expect(formatProjectContext({ branch: "main" }, 0)).toBe("")
  })
})

describe("resolveProjectDirectory", () => {
  it("prefers the session directory over the request and plugin directories", () => {
    expect(
      resolveProjectDirectory({
        sessionDirectory: "D:/project",
        requestDirectory: "D:/request",
        pluginDirectory: "C:/Users/me",
      }),
    ).toBe("D:/project")
  })

  it("uses the request directory when there is no session", () => {
    expect(
      resolveProjectDirectory({
        requestDirectory: "D:/draft-project",
        pluginDirectory: "C:/Users/me",
      }),
    ).toBe("D:/draft-project")
  })
})

describe("readProjectContext", () => {
  it("reads package.json and rule files from a directory", async () => {
    const directory = await mkdtemp(join(tmpdir(), "prompt-optimization-"))
    try {
      await writeFile(
        join(directory, "package.json"),
        JSON.stringify({
          name: "demo",
          description: "demo project",
          dependencies: { react: "^19.0.0", vite: "^7.0.0" },
        }),
      )
      await writeFile(join(directory, "AGENTS.md"), "Use TypeScript. Keep changes small.")
      await writeFile(join(directory, ".env"), "SECRET=should-not-be-read")

      clearProjectContextCache()
      const context = await readProjectContext(directory, 2048, {
        branch: "feat/statusbar",
        files: ["src/app.ts", "node_modules/pkg/index.js"],
      })

      expect(context).toContain("demo")
      expect(context).toContain("react")
      expect(context).toContain("Use TypeScript.")
      expect(context).toContain("feat/statusbar")
      expect(context).toContain("src/app.ts")
      expect(context).not.toContain("node_modules/pkg")
      expect(context).not.toContain("SECRET")
    } finally {
      await rm(directory, { recursive: true, force: true })
      clearProjectContextCache()
    }
  })
})

async function makeGlobal(): Promise<{ root: string; dir: string }> {
  const root = await mkdtemp(join(tmpdir(), "prompt-optimization-global-"))
  const dir = join(root, "opencode")
  await mkdir(dir, { recursive: true })
  return { root, dir }
}

function withXdg(root: string, run: () => Promise<void>): Promise<void> {
  const previous = process.env.XDG_CONFIG_HOME
  process.env.XDG_CONFIG_HOME = root
  return run().finally(() => {
    if (previous === undefined) delete process.env.XDG_CONFIG_HOME
    else process.env.XDG_CONFIG_HOME = previous
    clearProjectContextCache()
  })
}

describe("resolveGlobalDirectory", () => {
  it("derives the opencode dir from XDG_CONFIG_HOME", () => {
    const previous = process.env.XDG_CONFIG_HOME
    process.env.XDG_CONFIG_HOME = join("C:", "custom-config")
    try {
      expect(resolveGlobalDirectory()).toBe(join("C:", "custom-config", "opencode"))
    } finally {
      if (previous === undefined) delete process.env.XDG_CONFIG_HOME
      else process.env.XDG_CONFIG_HOME = previous
    }
  })
})

describe("readProjectContext sources", () => {
  it("prefers the project file and skips the global one in first mode", async () => {
    const project = await mkdtemp(join(tmpdir(), "prompt-optimization-project-"))
    const global = await makeGlobal()
    try {
      await writeFile(join(project, "AGENTS.md"), "project-marker")
      await writeFile(join(global.dir, "AGENTS.md"), "global-marker")

      await withXdg(global.root, async () => {
        const context = await readProjectContext(project, 2048, undefined, { includeGlobal: true })
        expect(context).toContain("project-marker")
        expect(context).not.toContain("global-marker")
      })
    } finally {
      await rm(project, { recursive: true, force: true })
      await rm(global.root, { recursive: true, force: true })
    }
  })

  it("falls back to the global file when the project has none", async () => {
    const project = await mkdtemp(join(tmpdir(), "prompt-optimization-project-"))
    const global = await makeGlobal()
    try {
      await writeFile(join(project, "package.json"), JSON.stringify({ name: "empty" }))
      await writeFile(join(global.dir, "AGENTS.md"), "global-marker")

      await withXdg(global.root, async () => {
        const withFallback = await readProjectContext(project, 2048, undefined, { includeGlobal: true })
        expect(withFallback).toContain("global-marker")

        const withoutFallback = await readProjectContext(project, 2048, undefined, { includeGlobal: false })
        expect(withoutFallback).not.toContain("global-marker")
      })
    } finally {
      await rm(project, { recursive: true, force: true })
      await rm(global.root, { recursive: true, force: true })
    }
  })

  it("reads both sources in all mode", async () => {
    const project = await mkdtemp(join(tmpdir(), "prompt-optimization-project-"))
    const global = await makeGlobal()
    try {
      await writeFile(join(project, "AGENTS.md"), "project-marker")
      await writeFile(join(global.dir, "AGENTS.md"), "global-marker")

      await withXdg(global.root, async () => {
        const context = await readProjectContext(project, 4096, undefined, {
          includeGlobal: true,
          mode: "all",
        })
        expect(context).toContain("project-marker")
        expect(context).toContain("global-marker")
      })
    } finally {
      await rm(project, { recursive: true, force: true })
      await rm(global.root, { recursive: true, force: true })
    }
  })

  it("honors a custom project file list", async () => {
    const project = await mkdtemp(join(tmpdir(), "prompt-optimization-project-"))
    try {
      await writeFile(join(project, "RULES.txt"), "custom-marker")
      await writeFile(join(project, "AGENTS.md"), "default-marker")

      const context = await readProjectContext(project, 2048, undefined, {
        includeGlobal: false,
        projectFiles: ["RULES.txt"],
      })
      expect(context).toContain("custom-marker")
      expect(context).not.toContain("default-marker")
    } finally {
      await rm(project, { recursive: true, force: true })
    }
  })

  it("reads no rule files when the enabled list is empty", async () => {
    const project = await mkdtemp(join(tmpdir(), "prompt-optimization-project-"))
    try {
      await writeFile(join(project, "AGENTS.md"), "default-marker")
      clearProjectContextCache()

      const context = await readProjectContext(project, 2048, undefined, {
        includeGlobal: false,
        projectFiles: [],
      })
      expect(context).not.toContain("default-marker")
      expect(context).toBe("")
    } finally {
      await rm(project, { recursive: true, force: true })
      clearProjectContextCache()
    }
  })
})

describe("readContextInfo", () => {
  it("treats the home directory as no project", async () => {
    const info = await readContextInfo(homedir(), ["AGENTS.md"])
    expect(info.projectDir).toBe("")
  })

  it("reports existence for project and global files", async () => {
    const project = await mkdtemp(join(tmpdir(), "prompt-optimization-project-"))
    const global = await makeGlobal()
    try {
      await writeFile(join(project, "AGENTS.md"), "x")
      await writeFile(join(global.dir, "AGENTS.md"), "y")

      await withXdg(global.root, async () => {
        const info = await readContextInfo(project, ["AGENTS.md", "CLAUDE.md"], ["AGENTS.md"])
        const find = (source: string, name: string) =>
          info.entries.find((entry) => entry.source === source && entry.name === name)

        expect(info.projectDir).toBe(project)
        expect(info.globalDir).toBe(global.dir)
        expect(find("project", "AGENTS.md")?.exists).toBe(true)
        expect(find("project", "CLAUDE.md")?.exists).toBe(false)
        expect(find("global", "AGENTS.md")?.exists).toBe(true)
      })
    } finally {
      await rm(project, { recursive: true, force: true })
      await rm(global.root, { recursive: true, force: true })
    }
  })
})
