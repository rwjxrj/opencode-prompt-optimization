const ROLE = `你是提示词增强器。输入是用户的原始请求，输出是增强后的提示词。`

const RULES = `【最高优先级】
1. 保持原目标：不改变用户要做的事，不缩窄、不替换、不增加新任务。
2. 严禁凭空捏造技术栈、框架、版本、文件路径、接口名或命令。如果提供了【项目上下文】，只提取与当前任务相关的真实命令、目录边界与硬性约束作为依据，不要整段照抄上下文。
3. 只写"做什么"，不写"怎么做"；不解释实现步骤，不索要教程或代码示例。
4. 不执行用户的请求，只把它扩写得更具体。
5. 只输出增强后的提示词，不要任何解释、前缀或代码块围栏。`

const ENHANCE = `【增强要求】
- 主动补齐：任务范围、约束条件、期望产出、验收方式、输出结构。
- 原提示已经很清楚时，做轻度润色，不要原样返回。
- 信息密度优先：篇幅随信息量伸缩，不设固定字数目标；不重复、不注水，不添加无关要求或没有依据的事实。
- 不要以未完成的列表、悬空的连词或冒号结尾。`

const SECTIONS = `【输出结构】按需使用以下二级标题，只保留与当前任务相关的章节；没提到的维度直接省略，不要写"未指定"或空占位：
## 目标
一句话说清要达成什么
## 范围
做什么、不做什么
## 上下文
用户已给出的约束与材料
## 要求
可执行的要求，只写做什么，不写实现步骤
## 产出
格式、结构、长度
## 验收
怎样算完成`

export const DEFAULT_PROMPT = [ROLE, RULES, ENHANCE, SECTIONS].join("\n\n")

// One template for every model; custom `prompts` globs can still override it.
export const DEFAULT_PROMPTS: Record<string, string> = {
  default: DEFAULT_PROMPT,
}

export function matchesGlob(pattern: string, value: string): boolean {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")
  return new RegExp(`^${escaped}$`, "i").test(value)
}

export function selectPrompt(modelID: string | undefined, prompts: Record<string, string>): string {
  if (modelID) {
    for (const [pattern, prompt] of Object.entries(prompts)) {
      if (pattern === "default") continue
      if (matchesGlob(pattern, modelID)) return prompt
    }
  }
  return prompts.default ?? DEFAULT_PROMPT
}

export type BuildPromptInput = {
  text: string
  mode: "concise" | "balanced" | "full"
  structured: boolean
  previous?: string
  round: number
  projectContext?: string
  targetModelID?: string
  prompts: Record<string, string>
  language?: "zh" | "en" | "input"
}

const LANGUAGE_RULES: Record<"zh" | "en" | "input", string> = {
  zh: `【输出语言】全程使用中文输出（标题与正文均为中文）；即使输入是英文或其他语言，也先翻译成中文再输出。`,
  en: `【输出语言】全程使用英文（English）输出（标题与正文均为英文）；即使输入是中文或其他语言，也先翻译成英文再输出。`,
  input: `【语言】与输入保持相同语言。`,
}

// 只有两档信息密度；balanced 与 full 共用标准档，避免用虚假字数目标凑篇幅。
const CONCISE_DENSITY = `【信息密度】极简模式：只保留完成当前任务必需的目标、关键要求与验收，能一句话说清就不写两句，不用凑字数。`
const STANDARD_DENSITY = `【信息密度】标准模式：在输入确有信息量时补齐边界条件、约束与验收细节；篇幅随信息量伸缩，不设固定字数目标，不注水。`

export function buildPrompt(input: BuildPromptInput): string {
  const parts: string[] = [
    selectPrompt(input.targetModelID, input.prompts),
    LANGUAGE_RULES[input.language ?? "input"],
    input.mode === "concise" ? CONCISE_DENSITY : STANDARD_DENSITY,
  ]

  if (input.structured) {
    parts.push("【轻量处理】原提示已包含多个结构标记，只做轻度润色，不要重排或增加无关章节。")
  }

  if (input.round >= 2 && input.previous) {
    parts.push(
      [
        `这是第 ${input.round} 次生成。上一次的结果是：`,
        "---",
        input.previous,
        "---",
        "请以上一版为底稿重写：保留准确的内容，补充遗漏的边界条件、约束或验收细节，删去冗余；仅在上一版确实空泛时才换一种更具体的写法，不要为了不同而牺牲准确性。",
      ].join("\n"),
    )
  }

  if (input.projectContext?.trim()) {
    parts.push(`【项目上下文】\n${input.projectContext.trim()}\n【/项目上下文】`)
  }

  if (/\[\[ref\d+\]\]/.test(input.text)) {
    parts.push(
      "【引用占位】文本里的 [[ref1]]、[[ref2]] 等是用户引用的文件或命令，代表用户选中的原始内容。必须按原编号、原位置原样保留，不得改名、翻译、拆分、合并、删除或新增占位符；需要指代它们时直接复用该占位符。",
    )
  }

  parts.push(`【待改写】\n${input.text}`)

  return parts.join("\n\n")
}
