import { env } from "@recap/shared/env"
import OpenAI from "openai"

import { AI } from "../config"
import { log } from "../log"
import type { Ask } from "./analyze"

export const aiEnabled = env.DEEPSEEK_API_KEY !== ""

let client: OpenAI | null = null

export const askDeepSeek: Ask = async (system, user, signal, mode) => {
  client ??= new OpenAI({
    apiKey: env.DEEPSEEK_API_KEY,
    baseURL: env.DEEPSEEK_BASE_URL,
    timeout: AI.requestTimeoutMs,
    maxRetries: 1,
  })

  const thinking = mode === "think" ? { reasoning_effort: "low" as const } : { thinking: { type: "disabled" } }

  const response = await client.chat.completions.create(
    {
      model: env.DEEPSEEK_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      ...thinking,
      max_tokens: AI.maxTokens,
    },
    { signal }
  )

  const choice = response.choices[0]
  const text = choice?.message.content ?? ""
  log.info(
    {
      input: response.usage?.prompt_tokens,
      output: response.usage?.completion_tokens,
      finish: choice?.finish_reason,
      length: text.length,
    },
    "ai usage"
  )

  return text
}
