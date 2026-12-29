import { errorFromZod, recapKeySchema } from "@recap/shared"
import { db } from "@recap/shared/db"

const RETRY_MS = 3_600_000

export const POST = async (request: Request) => {
  const input = recapKeySchema.safeParse(await request.json().catch(() => null))
  if (!input.success) return Response.json({ error: errorFromZod(input.error) }, { status: 400 })

  const { username, year } = input.data

  const recap = await db.recap.findUnique({
    where: { username_year: input.data },
    select: { id: true, channelPhoto: true },
  })

  if (!recap) return Response.json({ jobId: null })

  await db.recap.update({ where: { id: recap.id }, data: { lastViewedAt: new Date() } })
  if (recap.channelPhoto !== null) return Response.json({ jobId: null })

  const known = await db.job.findFirst({
    where: {
      username,
      year,
      OR: [
        { status: { in: ["queued", "running"] } },
        { kind: "media", status: "error", createdAt: { gt: new Date(Date.now() - RETRY_MS) } },
      ],
    },
    orderBy: { createdAt: "desc" },
  })

  if (known) return Response.json({ jobId: known.status === "queued" || known.status === "running" ? known.id : null })

  const job = await db.job.create({ data: { kind: "media", username, year } })

  return Response.json({ jobId: job.id }, { status: 202 })
}
