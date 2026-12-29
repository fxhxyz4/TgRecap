import { AI_VERSION, createRecapSchema, errorFromZod, recapYear } from "@recap/shared"
import { db } from "@recap/shared/db"
import { env } from "@recap/shared/env"
import type { ErrorNotice } from "@recap/shared"

import { clientIp, recapLimiter } from "@/lib/rate-limit"
import { findRecap } from "@/lib/recap"

export const POST = async (request: Request) => {
  const input = createRecapSchema.safeParse(await request.json().catch(() => null))
  if (!input.success) return Response.json({ error: errorFromZod(input.error) }, { status: 400 })

  const { username, year = recapYear(new Date(), env.RECAP_TZ) } = input.data

  if (await db.block.findUnique({ where: { username } })) {
    return Response.json(
      { error: { code: "channelBlocked", params: { username } } satisfies ErrorNotice },
      { status: 403 }
    )
  }

  const ready = await findRecap(username, String(year))
  const complete =
    ready && (env.DEEPSEEK_API_KEY === "" || ready.data.ai === null || (ready.data.ai?.v ?? 0) >= AI_VERSION)

  if (complete && Date.now() - ready.createdAt.getTime() < env.RECAP_TTL_HOURS * 3_600_000) {
    return Response.json({ recap: { username, year } })
  }

  const active = await db.job.findFirst({
    where: { kind: "recap", username, year, status: { in: ["queued", "running"] } },
  })

  if (active) return Response.json({ jobId: active.id }, { status: 202 })

  const wait = recapLimiter.take(clientIp(request), env.RECAP_LIMIT_PER_HOUR)
  if (wait > 0) {
    const error: ErrorNotice = {
      code: "rateLimited",
      params: { limit: env.RECAP_LIMIT_PER_HOUR, minutes: Math.ceil(wait / 60_000) },
    }

    return Response.json({ error }, { status: 429, headers: { "Retry-After": String(Math.ceil(wait / 1000)) } })
  }

  const job = await db.job.create({ data: { username, year } })

  return Response.json({ jobId: job.id }, { status: 202 })
}
