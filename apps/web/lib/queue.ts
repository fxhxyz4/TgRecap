import { db } from "@recap/shared/db"
import type { QueuePlace } from "@recap/shared"

const DEFAULT_SECONDS = 60

const MEDIA_SECONDS = 10
const RECENT = 20

type Waiting = { kind: string; progress: number }

export const placeInQueue = (ahead: Waiting[], running: Waiting[], recapSeconds: number): QueuePlace => {
  const cost = ({ kind, progress }: Waiting) => (kind === "media" ? MEDIA_SECONDS : recapSeconds) * (1 - progress / 100)
  const wait = [...running, ...ahead].reduce((sum, job) => sum + cost(job), 0)

  return { position: running.length + ahead.length + 1, seconds: Math.round(wait + recapSeconds) }
}

const averageSeconds = async (): Promise<number> => {
  const jobs = await db.job.findMany({
    where: { kind: "recap", status: "done", startedAt: { not: null } },
    orderBy: { updatedAt: "desc" },
    take: RECENT,
    select: { startedAt: true, updatedAt: true },
  })

  if (jobs.length === 0) return DEFAULT_SECONDS

  return jobs.reduce((sum, job) => sum + (job.updatedAt.getTime() - job.startedAt!.getTime()) / 1000, 0) / jobs.length
}

export const findPlace = async (createdAt: Date): Promise<QueuePlace> => {
  const select = { kind: true, progress: true }
  const [
    ahead,
    running,
    seconds,
  ] = await Promise.all([
    db.job.findMany({ where: { status: "queued", createdAt: { lt: createdAt } }, select }),
    db.job.findMany({ where: { status: "running" }, select }),
    averageSeconds(),
  ])

  return placeInQueue(ahead, running, seconds)
}
