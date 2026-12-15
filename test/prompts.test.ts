import { describe, expect, it } from "vitest"
import { resolveConfig } from "../src/config.js"
import { buildPrompt, DEFAULT_PROMPT, matchesGlob, selectPrompt } from "../src/prompts.js"
import { DEFAULT_PROMPTS } from "../src/prompts.js"

describe("matchesGlob", () => {
  it("matches model families", () => {
    expect(matchesGlob("*gpt*", "openai/gpt-5")).toBe(true)
    expect(matchesGlob("*claude*", "anthropic/claude-sonnet-5")).toBe(true)
    expect(matchesGlob("*gpt*", "anthropic/claude-sonnet-5")).toBe(false)
  })
})

describe("selectPrompt", () => {
  it("uses the same default template for every model", () => {
    expect(selectPrompt("openai/gpt-5", DEFAULT_PROMPTS)).toBe(DEFAULT_PROMPT)
    expect(selectPrompt("anthropic/claude-sonnet-5", DEFAULT_PROMPTS)).toBe(DEFAULT_PROMPT)
    expect(selectPrompt("unknown/model", DEFAULT_PROMPTS)).toBe(DEFAULT_PROMPT)
  })

  it("falls back to default when there is no model id", () => {
    expect(selectPrompt(undefined, DEFAULT_PROMPTS)).toBe(DEFAULT_PROMPT)
  })
})

describe("buildPrompt", () => {
  it("adds project context and the original text", () => {
    const prompt = buildPrompt({
      text: "帮我加个状态栏",
      mode: "concise",
      structured: false,
      round: 1,
      projectContext: "技术栈：React",
      targetModelID: "openai/gpt-5",
      prompts: DEFAULT_PROMPTS,
    })

    expect(prompt).toContain("【项目上下文】")
    expect(prompt).toContain("【待改写】\n帮我加个状态栏")
    expect(prompt).toContain("极简模式")
  })

  it("builds one consistent prompt without override patches or fake length targets", () => {
    for (const mode of ["concise", "balanced", "full"] as const) {
      const prompt = buildPrompt({
        text: "修一下登录按钮在窄屏下的错位",
        mode,
        structured: false,
        round: 1,
        projectContext: "测试命令：npm test",
        prompts: DEFAULT_PROMPTS,
      })

      expect(prompt).not.toContain("覆盖上文")
      expect(prompt).not.toContain("约 700 字")
      expect(prompt).not.toContain("约 1500 字")
      expect(prompt).toContain("按需使用以下二级标题")
      expect(prompt).toContain('不要写"未指定"')
      expect(prompt).toContain("提取与当前任务相关的真实命令")
    }
  })

  it("lets a custom pattern override a built-in model glob", () => {
    const prompts = resolveConfig({ prompts: { "*gpt*": "CUSTOM" } }).prompts
    expect(selectPrompt("openai/gpt-5", prompts)).toBe("CUSTOM")
  })

  it("adds regeneration instructions", () => {
    const prompt = buildPrompt({
      text: "帮我加个状态栏",
      mode: "full",
      structured: true,
      previous: "上一版内容",
      round: 2,
      targetModelID: "anthropic/claude-sonnet-5",
      prompts: DEFAULT_PROMPTS,
    })

    expect(prompt).toContain("第 2 次生成")
    expect(prompt).toContain("上一版内容")
    expect(prompt).toContain("轻度润色")
  })
})

describe("buildPrompt output language", () => {
  const base = {
    text: "add a status bar",
    mode: "concise" as const,
    structured: false,
    round: 1,
    prompts: DEFAULT_PROMPTS,
  }

  it("forces English with a priority directive", () => {
    const prompt = buildPrompt({ ...base, language: "en" })
    expect(prompt).toContain("【输出语言】")
    expect(prompt).toContain("英文")
  })

  it("forces Chinese with a priority directive", () => {
    const prompt = buildPrompt({ ...base, language: "zh" })
    expect(prompt).toContain("【输出语言】")
    expect(prompt).toContain("中文")
  })

  it("adds no directive when following the input", () => {
    expect(buildPrompt({ ...base, language: "input" })).not.toContain("【输出语言】")
  })
})
