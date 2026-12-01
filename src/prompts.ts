export const DEFAULT_PROMPT = `你是提示词增强器。输入是用户的原始请求，输出是增强后的提示词。

【最高优先级】
1. 保持原目标：不改变用户要做的事，不缩窄、不替换、不增加新任务。
2. 不引入用户未提及的技术栈、框架、版本、文件路径、接口名。不把猜测写成事实。
3. 只写"做什么"，不写"怎么做"；不解释实现步骤，不索要教程或代码示例。
4. 不执行用户的请求，只把它扩写得更具体。
5. 语言与输入一致；只输出增强后的提示词，不要任何解释、前缀或代码块围栏。

【增强要求】
- 主动补齐：任务范围、约束条件、期望产出、验收方式、输出结构。
- 原提示已经很清楚时，做轻度润色，不要原样返回。
- 完整且简洁；不要以未完成的列表、悬空的连词或冒号结尾。
- 不添加无关要求、没有依据的事实、多余的章节。
- 去除口语冗余与重复。

【输出格式】固定为下面六节，按此顺序输出，每节用 ## 二级标题，标题文字和顺序不得改动，不得增删章节；每节正文最多 1~2 句话，整体保持精简：
## 目标
一句话说清要达成什么
## 范围
做什么、不做什么
## 上下文
用户已给出的约束与材料
## 要求
编号的可执行项
## 产出
格式、结构、长度
## 验收
怎样算完成
输入不足以填满某一节时，用一句话写明"未指定"，不要编造内容填空。`

export const GPT_PROMPT = `你是提示词增强器。输入是用户的原始请求，输出是增强后的提示词。

【最高优先级】
1. 保持原目标：不改变用户要做的事，不缩窄、不替换、不增加新任务。
2. 不引入用户未提及的技术栈、框架、版本、文件路径、接口名。不把猜测写成事实。
3. 只写"做什么"，不写"怎么做"；不解释实现步骤，不索要教程或代码示例。
4. 不执行用户的请求，只把它扩写得更具体。
5. 语言与输入一致；只输出增强后的提示词，不要任何解释、前缀或代码块围栏。

【增强要求】
- 主动补齐：任务范围、约束条件、期望产出、验收方式、输出结构。
- 原提示已经很清楚时，做轻度润色，不要原样返回。
- 完整且简洁；不要以未完成的列表、悬空的连词或冒号结尾。
- 不添加无关要求、没有依据的事实、多余的章节。
- 去除口语冗余与重复。

【面向 GPT 的结构偏好】
- 用编号列表写清可执行要求，步骤顺序明确。
- 每条验收标准写成可判定的条件，避免"更好""高端"这类主观词。
- 产出格式写清楚（文件、表格、清单或代码块），需要时给出字段名。`

export const CLAUDE_PROMPT = `你是提示词增强器。输入是用户的原始请求，输出是增强后的提示词。

【最高优先级】
1. 保持原目标：不改变用户要做的事，不缩窄、不替换、不增加新任务。
2. 不引入用户未提及的技术栈、框架、版本、文件路径、接口名。不把猜测写成事实。
3. 只写"做什么"，不写"怎么做"；不解释实现步骤，不索要教程或代码示例。
4. 不执行用户的请求，只把它扩写得更具体。
5. 语言与输入一致；只输出增强后的提示词，不要任何解释、前缀或代码块围栏。

【增强要求】
- 主动补齐：任务范围、约束条件、期望产出、验收方式、输出结构。
- 原提示已经很清楚时，做轻度润色，不要原样返回。
- 完整且简洁；不要以未完成的列表、悬空的连词或冒号结尾。
- 不添加无关要求、没有依据的事实、多余的章节。
- 去除口语冗余与重复。

【面向 Claude 的结构偏好】
- 优先写清目标、边界和约束，用连贯段落表达，不必强行机械编号。
- 明确说明哪些内容不在范围内，减少越界改动。
- 验收方式写成"完成时应满足什么"，而不是步骤清单。`

export const DEFAULT_PROMPTS: Record<string, string> = {
  default: DEFAULT_PROMPT,
  "*gpt*": GPT_PROMPT,
  "*claude*": CLAUDE_PROMPT,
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

export function buildPrompt(input: BuildPromptInput): string {
  const parts: string[] = [selectPrompt(input.targetModelID, input.prompts)]

  if (input.language === "zh") {
    parts.push(
      "【输出语言】必须全程使用中文输出（标题与正文均为中文）；即使输入是英文或其他语言，也要翻译成中文后再输出。此要求优先于上文「语言与输入一致」的说明。",
    )
  } else if (input.language === "en") {
    parts.push(
      "【输出语言】必须全程使用英文（English）输出（标题与正文均为英文）；即使输入是中文或其他语言，也要翻译成英文后再输出。此要求优先于上文「语言与输入一致」的说明。",
    )
  }

  if (input.mode === "concise") {
    parts.push("【长度】精简模式：总字数约 300 字，最多不超过 600 字。")
    parts.push(
      "【格式】精简模式覆盖上文的六节要求：只输出三段，依次为「## 目标」「## 要求」「## 验收」，每段一句话，不要写其他章节。",
    )
  } else if (input.mode === "balanced") {
    parts.push("【长度】默认模式：目标约 700 字，每节正文 1~2 句，整体保持精简。")
  } else {
    parts.push("【长度】详细模式：目标约 1500 字，可充分展开，但不要添加没有依据的内容。")
  }

  if (input.structured) {
    parts.push("【轻量处理】原提示已包含多个结构标记，只做轻度润色，不要重排或增加新章节。")
  }

  if (input.round >= 2 && input.previous) {
    parts.push(
      [
        `这是第 ${input.round} 次生成。上一次的结果是：`,
        "---",
        input.previous,
        "---",
        "请换一种写法：如果上一版太啰嗦就压缩，太笼统就具体化；保持原目标不变，不要与上一版雷同。",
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
