import { calcMetrics, guessAdminType, parseStored, recapDataSchema } from "@recap/shared"
import { db } from "@recap/shared/db"
import { env } from "@recap/shared/env"
import type { Job } from "@prisma/client"
import type { RawPost, RecapData, StepNotice } from "@recap/shared"
import type { Api } from "teleproto"

import { analyze } from "./ai/analyze"
import { aiEnabled, askDeepSeek } from "./ai/deepseek"
import { sampleTexts } from "./ai/sample"
import { collect } from "./collect-job"
import { AI, JOB, MEDIA } from "./config"
import { RecapError } from "./errors"
import { log } from "./log"
import { enforceMediaLimit, saveMedia } from "./media-store"
import { resolveChannel } from "./telegram/collect"
import { fetchMedia, nameCustomEmoji } from "./telegram/media"
import { withTelegram } from "./telegram/session"
import type { Telegram } from "./telegram/session"

type OnProgress = (progress: number, step: StepNotice) => Promise<void>

const updateMedia = async (
  recapId: string,
  channel: Api.Channel,
  data: RecapData,
  telegram: Telegram,
  signal: AbortSignal
) => {
  const onError = (what: string, err: unknown) => log.warn({ recapId, what, err }, "media skipped")
  await saveMedia(recapId, await fetchMedia(channel, data, { telegram, signal, onError }))

  const removed = await enforceMediaLimit(env.MEDIA_LIMIT_MB * 1024 * 1024, recapId)
  if (removed > 0) log.info({ removed }, "old media removed")
}

type Collected = Awaited<ReturnType<typeof collect>>
type Described = Pick<RecapData, "ai" | "type">

const describe = async (
  { title, posts, subscribers }: Pick<Collected, "title" | "posts" | "subscribers">,
  metrics: RecapData,
  signal: AbortSignal,
  left: number
): Promise<Described> => {
  const guess = guessAdminType({ posts, subscribers, timeZone: env.RECAP_TZ })
  const type = guess.best

  if (!aiEnabled) return { type }

  const sample = sampleTexts(posts, env.RECAP_TZ)
  if (!sample) return { ai: null, type }

  const limit = Math.min(AI.limitMs, left - MEDIA.reserveMs)
  if (limit <= 0) return { type }

  try {
    return await analyze(
      { title, sample, guess, reactions: metrics.topReactions.flatMap(({ emoji }) => emoji || []) },
      askDeepSeek,
      AbortSignal.any([signal, AbortSignal.timeout(limit)])
    )
  } catch (err) {
    log.warn({ reason: err instanceof Error ? err.message : String(err) }, "ai failed")
    return { type }
  }
}

const processRecap = async ({ username, year, createdAt }: Job, onProgress: OnProgress): Promise<void> => {
  if (await db.block.findUnique({ where: { username } })) throw new RecapError("channelBlocked", { username })

  const newer = await db.recap.count({ where: { username, year, createdAt: { gt: createdAt } } })
  if (newer > 0) return

  const deadline = Date.now() + JOB.timeoutMs
  await withTelegram(JOB.timeoutMs, async (telegram, signal) => {
    const channel = await collect(telegram, signal, username, year, onProgress)

    await onProgress(86, { code: "metrics" })

    const metrics = calcMetrics(channel.posts, env.RECAP_TZ)
    const named = await nameCustomEmoji(metrics, { telegram, signal })

    await onProgress(88, { code: "analyzing" })

    const data = recapDataSchema.parse({
      ...named,
      ...(await describe(channel, metrics, signal, deadline - Date.now())),
    })

    const fields = { channelTitle: channel.title, subscribers: channel.subscribers, data: JSON.stringify(data) }

    const recap = await db.recap.upsert({
      where: { username_year: { username, year } },
      create: { username, year, ...fields },
      update: { ...fields, createdAt: new Date() },
    })

    await onProgress(93, { code: "media" })

    try {
      await updateMedia(recap.id, channel.entity, data, telegram, signal)
    } catch (err) {
      log.warn({ recapId: recap.id, err }, "media failed")
      await db.recap.update({ where: { id: recap.id }, data: { channelPhoto: null } })
    }
  })
}

const processMedia = async ({ username, year }: Job, onProgress: OnProgress): Promise<void> => {
  const recap = await db.recap.findUnique({ where: { username_year: { username, year } } })
  const data = parseStored(recapDataSchema, recap?.data ?? null)

  if (!recap || !data) return
  await onProgress(10, { code: "media" })

  await withTelegram(JOB.timeoutMs, async (telegram, signal) => {
    const channel = await resolveChannel(username, telegram.invoke)
    await updateMedia(recap.id, channel, data, telegram, signal)
  })
}

export const processJob = async (job: Job): Promise<void> => {
  const onProgress: OnProgress = async (progress, step) => {
    await db.job.update({ where: { id: job.id }, data: { progress, step: JSON.stringify(step) } })
  }

  await (job.kind === "media" ? processMedia : processRecap)(job, onProgress)

  await db.job.update({
    where: { id: job.id },
    data: { status: "done", error: null, progress: 100, step: JSON.stringify({ code: "done" } satisfies StepNotice) },
  })
}
