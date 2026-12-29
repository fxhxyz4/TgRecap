import { setTimeout as sleep } from "node:timers/promises"
import { db } from "@recap/shared/db"
import PQueue from "p-queue"
import type { Job } from "@prisma/client"
import type { ErrorNotice, StepNotice } from "@recap/shared"

import { JOB } from "./config"
import { RecapError } from "./errors"
import { log } from "./log"
import { processJob } from "./process-job"
import { closeClient } from "./telegram/client"

const queue = new PQueue({ concurrency: 1 })

let stopping = false

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    stopping = true
  })
}

const run = async (job: Job) => {
  log.info({ jobId: job.id, username: job.username, year: job.year }, "job started")

  try {
    await processJob(job)
    log.info({ jobId: job.id }, "job done")
  } catch (err) {
    const notice: ErrorNotice = err instanceof RecapError ? err.notice : { code: "internal" }

    if (err instanceof RecapError) log.info({ jobId: job.id, reason: err.message }, "job rejected")
    else log.error({ jobId: job.id, err }, "job failed")

    await db.job.update({
      where: { id: job.id },
      data: { status: "error", error: JSON.stringify(notice) },
    })
  }
}

const interrupted = JSON.stringify({ code: "internal" } satisfies ErrorNotice)

const dropped = await db.job.updateMany({
  where: { status: "running", error: { not: null } },
  data: { status: "error" },
})

const requeued = await db.job.updateMany({
  where: { status: "running" },
  data: { status: "queued", error: interrupted },
})

log.info({ requeued: requeued.count, dropped: dropped.count }, "worker ready")

while (!stopping) {
  try {
    await queue.onIdle()
    const job = await db.job.findFirst({ where: { status: "queued" }, orderBy: { createdAt: "asc" } })

    if (job) {
      await db.job.update({
        where: { id: job.id },
        data: {
          status: "running",
          startedAt: new Date(),
          step: JSON.stringify({ code: "starting" } satisfies StepNotice),
        },
      })

      void queue.add(() => run(job)).catch((err: unknown) => log.error({ err }, "queue error"))
      continue
    }
  } catch (err) {
    log.error({ err }, "poll failed")
  }

  await sleep(JOB.pollMs)
}

await queue.onIdle()
await closeClient()
await db.$disconnect()
