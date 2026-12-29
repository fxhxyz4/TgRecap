import { toJobView } from "@recap/shared"
import { db } from "@recap/shared/db"
import type { ErrorNotice } from "@recap/shared"

import { findPlace } from "@/lib/queue"

export const GET = async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const job = await db.job.findUnique({ where: { id } })
  if (!job) return Response.json({ error: { code: "jobNotFound" } satisfies ErrorNotice }, { status: 404 })

  return Response.json(toJobView(job, job.status === "queued" ? await findPlace(job.createdAt) : null))
}
