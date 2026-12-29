import { z } from "zod"

import { adminTypeSchema } from "./admin-type"
import { aiSchema } from "./ai"
import { errorNoticeSchema, parseStored, stepNoticeSchema } from "./notice"
import type { ErrorCode } from "./notice"

const code = (value: ErrorCode) => value

export const stripUsername = (text: string): string => text.replace(/^(?:https?:\/\/)?t\.me\//i, "").replace(/^@/, "")

export const usernameSchema = z
  .string(code("usernameRequired"))
  .trim()
  .min(1, code("usernameRequired"))
  .transform(s => stripUsername(s).toLowerCase())
  .pipe(z.string().regex(/^[a-z][a-z0-9_]{3,31}$/, code("invalidUsername")))

export const recapKeySchema = z.object(
  {
    username: usernameSchema,
    year: z
      .number(code("badYear"))
      .int(code("badYear"))
      .min(2015, code("badYear"))
      .refine(y => y <= new Date().getFullYear(), code("badYear")),
  },
  code("badRequest")
)

export const createRecapSchema = recapKeySchema.partial({ year: true })

export const jobStatusSchema = z.enum([
  "queued",
  "running",
  "done",
  "error",
])

export const queuePlaceSchema = z.object({ position: z.number(), seconds: z.number() })
export type QueuePlace = z.infer<typeof queuePlaceSchema>

export const jobViewSchema = z.object({
  id: z.string(),
  username: z.string(),
  year: z.number(),
  status: jobStatusSchema,
  progress: z.number(),
  step: stepNoticeSchema.nullable(),
  error: errorNoticeSchema.nullable(),
  queue: queuePlaceSchema.nullable(),
})
export type JobView = z.infer<typeof jobViewSchema>

type StoredJob = Omit<JobView, "status" | "step" | "error" | "queue"> & {
  status: string
  step: string | null
  error: string | null
}

export const toJobView = (job: StoredJob, queue: QueuePlace | null = null): JobView => {
  const status = jobStatusSchema.parse(job.status)
  return {
    id: job.id,
    username: job.username,
    year: job.year,
    status,
    progress: job.progress,
    step: parseStored(stepNoticeSchema, job.step),
    error: parseStored(errorNoticeSchema, job.error) ?? (status === "error" ? { code: "internal" } : null),
    queue,
  }
}

export const mediaTypeSchema = z.enum([
  "text",
  "photo",
  "video",
  "gif",
  "audio",
  "voice",
  "file",
  "poll",
  "sticker",
  "story",
  "giveaway",
  "location",
  "contact",
  "paid",
  "invoice",
  "game",
  "dice",
  "todo",
  "other",
])
export type MediaType = z.infer<typeof mediaTypeSchema>

const count = z.number().int().nonnegative()

const month = z.number().int().min(1).max(12)
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const topPostSchema = z.object({
  id: z.number().int(),
  date: z.iso.datetime(),
  preview: z.string().max(200),
  views: count,
  forwards: count,
  reactions: count,
  replies: count.nullable(),
  mediaType: mediaTypeSchema,
})
export type TopPost = z.infer<typeof topPostSchema>

export const recapDataSchema = z.object({
  version: z.literal(1),
  totals: z.object({ posts: count, views: count, avgViews: count }),
  topReactions: z.array(z.object({ emoji: z.string(), customId: z.string().regex(/^\d+$/).optional(), count })).max(12),
  topPosts: z.object({
    byReactions: topPostSchema.nullable(),
    byViews: topPostSchema.nullable(),
    byForwards: topPostSchema.nullable(),
    byReplies: topPostSchema.nullable(),
  }),
  activity: z.object({
    topMonth: month,
    topWeekday: z.number().int().min(1).max(7),
    topHour: z.number().int().min(0).max(23),
    longestStreak: z.object({ days: count, from: isoDay, to: isoDay }),
  }),
  mediaShare: z.array(z.object({ type: mediaTypeSchema, count, percent: z.number().min(0).max(100) })),
  monthly: z.array(z.object({ month, posts: count, views: count })).length(12),
  ai: aiSchema.nullable().optional(),
  type: adminTypeSchema.nullable().optional(),
})

export type RecapData = z.infer<typeof recapDataSchema>
export type TopReaction = RecapData["topReactions"][number]
