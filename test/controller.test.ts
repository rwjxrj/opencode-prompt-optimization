import { describe, expect, it } from "vitest"
import { createController } from "../src/gui/controller.js"

const TEXT = "帮我做一个数据看板，包含筛选和导出"
type Request = { round: number; text: string; variant?: string }
type Args = Parameters<typeof createController>

function setup(reply: (input: Request) => unknown, initial: string = TEXT, overrides: Record<string, unknown> = {}) {
  let sessionID: string | undefined = "ses_test"
  let composerText = initial
  const rpcInputs: Request[] = []
  const prefs = { mode: "concise", model: "auto", projectContext: false, ...overrides }
  const composer = {
    text: () => composerText,
    setText: (value: string) => {
      composerText = value
    },
    focus: () => {},
    model: () => ({ providerID: "opencode-go", modelID: "deepseek-v4.1-flash" }),
  }
  const ctx = {
    options: { model: "opencode-go/deepseek-v4.1-flash" },
    t: (key: string) => key,
    toast: { show: () => ({ dismiss: () => {} }) },
    sessions: { current: () => (sessionID ? { id: sessionID, directory: "D:/project" } : undefined) },
    screen: { current: () => ({ composer }) },
    stores: {
      prefs: {
        value: prefs,
        update: (mutate: (draft: typeof prefs) => void) => mutate(prefs),
      },
    },
    client: {
      rpc: () => ({
        optimize: async (input: Request) => {
          rpcInputs.push(input)
          return reply(input)
        },
      }),
    },
  }
  const draft = { available: () => false, composer }
  const controller = createController(ctx as unknown as Args[0], draft as unknown as Args[1])
  return { controller, composer, rpcInputs, text: () => composerText, setSession: (id?: string) => { sessionID = id } }
}

describe("controller.expand outcome", () => {
  it("returns done and writes the expanded text", async () => {
    const run = setup(() => ({ ok: true, text: "EXPANDED" }))

    await expect(run.controller.expand()).resolves.toBe("done")
    expect(run.text()).toBe("EXPANDED")
    expect(run.rpcInputs).toHaveLength(1)
  })

  it("returns skipped without calling the model for empty input", async () => {
    const run = setup(() => ({ ok: true, text: "EXPANDED" }))
    run.composer.setText("   ")

    await expect(run.controller.expand()).resolves.toBe("skipped")
    expect(run.rpcInputs).toHaveLength(0)
  })

  it("returns failed and keeps the text when the model fails", async () => {
    const run = setup(() => ({ ok: false, code: "no_model", message: "none" }))

    await expect(run.controller.expand()).resolves.toBe("failed")
    expect(run.text()).toBe(TEXT)
  })

  it("sends placeholders to the model and restores references verbatim", async () => {
    const original = "请检查 @src/app.ts 的登录实现是否正确"
    const run = setup(
      () => ({ ok: true, text: "请检查 [[ref1]] 的登录实现是否正确，并补充失败分支" }),
      original,
    )

    await expect(run.controller.expand()).resolves.toBe("done")
    expect(run.rpcInputs[0]!.text).toBe("请检查 [[ref1]] 的登录实现是否正确")
    expect(run.text()).toBe("请检查 @src/app.ts 的登录实现是否正确，并补充失败分支")
  })

  it("does not write into the session routed when the model returns", async () => {
    const run = setup(() => {
      run.setSession("ses_other")
      return { ok: true, text: "EXPANDED" }
    })

    await expect(run.controller.expand()).resolves.toBe("skipped")
    expect(run.text()).toBe(TEXT)
  })

  it("keeps the draft when the model drops a reference", async () => {
    const original = "请检查 @src/app.ts 的登录实现是否正确"
    const run = setup(() => ({ ok: true, text: "请检查登录实现是否正确" }), original)

    await expect(run.controller.expand()).resolves.toBe("failed")
    expect(run.text()).toBe(original)
  })

  it("expands short prose that carries a reference", async () => {
    const run = setup(
      () => ({ ok: true, text: "优化 [[ref1]] 的代码结构" }),
      "优化 @src/app.ts 的代码",
    )

    await expect(run.controller.expand()).resolves.toBe("done")
    expect(run.rpcInputs).toHaveLength(1)
  })

  it("sends disabled context files only as omitted from the enabled list", async () => {
    const run = setup(() => ({ ok: true, text: "EXPANDED" }), TEXT, {
      contextDisabledFiles: ["CLAUDE.md"],
      contextFiles: ["MY.md"],
    })

    await expect(run.controller.expand()).resolves.toBe("done")
    const sent = run.rpcInputs[0] as unknown as { projectContextFiles: string[] }
    expect(sent.projectContextFiles).toContain("AGENTS.md")
    expect(sent.projectContextFiles).toContain("MY.md")
    expect(sent.projectContextFiles).not.toContain("CLAUDE.md")
  })

  it("sends an empty file list when every context file is disabled", async () => {
    const run = setup(() => ({ ok: true, text: "EXPANDED" }), TEXT, {
      contextDisabledFiles: [
        "AGENTS.md",
        "CLAUDE.md",
        "GEMINI.md",
        ".cursorrules",
        ".windsurfrules",
        "CONVENTIONS.md",
        ".github/copilot-instructions.md",
      ],
      contextDisabledGlobalFiles: ["AGENTS.md"],
    })

    await expect(run.controller.expand()).resolves.toBe("done")
    const sent = run.rpcInputs[0] as unknown as {
      projectContextFiles: string[]
      contextGlobalFiles: string[]
    }
    expect(sent.projectContextFiles).toEqual([])
    expect(sent.contextGlobalFiles).toEqual([])
  })

  it("restores the draft that was in the composer before /expand <text>", async () => {
    const original = "原来的草稿内容，足够长用于扩展"
    const run = setup(() => ({ ok: true, text: "EXPANDED RESULT" }), original)

    await expect(run.controller.expand("这是一段通过命令传入的新内容，足够长")).resolves.toBe("done")
    expect(run.text()).toBe("EXPANDED RESULT")

    run.controller.restore()
    expect(run.text()).toBe(original)
  })
})