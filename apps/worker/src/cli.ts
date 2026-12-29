import { calcMetrics, createRecapSchema, errorFromZod, recapYear } from "@recap/shared"
import { env } from "@recap/shared/env"

import { collect } from "./collect-job"
import { JOB } from "./config"
import { RecapError } from "./errors"
import { closeClient } from "./telegram/client"
import { withTelegram } from "./telegram/session"

const [username, yearArg] = process.argv.slice(2)
const input = createRecapSchema.safeParse({ username, year: yearArg === undefined ? undefined : Number(yearArg) })

if (!input.success) {
  console.error(errorFromZod(input.error).code)
  console.error("Использование: pnpm recap:cli <username> [year]")
  process.exitCode = 1
} else {
  const { username, year = recapYear(new Date(), env.RECAP_TZ) } = input.data
  try {
    const { posts, title, subscribers } = await withTelegram(JOB.timeoutMs, (telegram, signal) =>
      collect(telegram, signal, username, year, async (progress, step) => {
        console.error(`${progress}% ${step.code}`, step.params ?? "")
      })
    )

    console.log(
      JSON.stringify(
        { username, year, posts, channel: { title, subscribers }, metrics: calcMetrics(posts, env.RECAP_TZ) },
        null,
        2
      )
    )
  } catch (err) {
    console.error(err instanceof RecapError ? err.message : err)
    process.exitCode = 1
  } finally {
    await closeClient()
  }
}
