import { z } from "zod"

import { ADMIN_TYPES } from "./admin-type"

const plain = (max: number) =>
  z
    .string()
    .transform(s => s.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1)
        .max(max)
        .refine(s => !/https?:|t\.me\/|@\w{4,}/i.test(s))
    )

export const AI_VERSION = 17
export const MIN_TOPICS = 3

const topicNameSchema = plain(36)

export const aiSchema = z.object({
  v: z.number().int().default(1),
  topics: z
    .array(z.object({ name: topicNameSchema, percent: z.number().int().min(1).max(100) }))
    .min(MIN_TOPICS)
    .max(5),
  texts: z.number().int().nonnegative().optional(),
})
export type Ai = z.infer<typeof aiSchema>

export const aiStudySchema = z.object({
  solemn: z.boolean(),
  type: z.enum(ADMIN_TYPES),
  topics: z.array(topicNameSchema).min(MIN_TOPICS).max(5),
})
export type AiStudy = z.infer<typeof aiStudySchema>

const numberSchema = z.coerce.number().int().catch(0)
export const aiMarksSchema = z.object({
  posts: z.record(
    z.string(),
    z.tuple([z.string(), numberSchema]).transform(([, topic]) => topic)
  ),
})

export const toPercents = (weights: number[]): number[] => {
  const total = weights.reduce((sum, w) => sum + w, 0)
  if (total <= 0) return weights.map(() => 0)

  const exact = weights.map(w => (w / total) * 100)
  const result = exact.map(Math.floor)

  const order = exact.map((value, i) => ({ i, rest: value - result[i]! })).sort((a, b) => b.rest - a.rest)
  const missing = 100 - result.reduce((sum, value) => sum + value, 0)

  for (const { i } of order.slice(0, missing)) result[i]! += 1
  return result
}
