import { z } from "zod"

export const ERROR_CODES = [
  "badRequest",
  "usernameRequired",
  "invalidUsername",
  "badYear",
  "jobNotFound",
  "channelNotFound",
  "notAChannel",
  "channelPrivate",
  "tooFewPosts",
  "channelBlocked",
  "rateLimited",
  "timeout",
  "telegramBusy",
  "notConfigured",
  "internal",
] as const
export const STEP_CODES = [
  "starting",
  "findingChannel",
  "collecting",
  "floodWait",
  "metrics",
  "analyzing",
  "media",
  "done",
] as const

export type ErrorCode = (typeof ERROR_CODES)[number]

export type StepCode = (typeof STEP_CODES)[number]
export type NoticeParams = Record<string, string | number>

const paramsSchema = z.record(z.string(), z.union([z.string(), z.number()])).optional()
export const errorNoticeSchema = z.object({ code: z.enum(ERROR_CODES), params: paramsSchema })

export const stepNoticeSchema = z.object({ code: z.enum(STEP_CODES), params: paramsSchema })

export type ErrorNotice = z.infer<typeof errorNoticeSchema>
export type StepNotice = z.infer<typeof stepNoticeSchema>

export const errorFromZod = (error: z.ZodError): ErrorNotice => {
  return { code: z.enum(ERROR_CODES).catch("badRequest").parse(error.issues[0]?.message) }
}

export const parseStored = <T>(schema: z.ZodType<T>, stored: string | null): T | null => {
  if (stored === null) return null
  try {
    return schema.parse(JSON.parse(stored))
  } catch {
    return null
  }
}
