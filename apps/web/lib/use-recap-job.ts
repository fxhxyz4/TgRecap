"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { errorNoticeSchema, jobViewSchema } from "@recap/shared"
import type { JobView } from "@recap/shared"

import { PATHS } from "@/config/site"
import { JOB_POLL_MS } from "@/config/ui"
import type { ErrorView } from "./messages"

export type RecapState =
  | { status: "idle"; error: ErrorView | null }
  | { status: "sending" }
  | { status: "running"; jobId: string; job: JobView | null }

const readError = (body: unknown): ErrorView => {
  const parsed = errorNoticeSchema.safeParse((body as { error?: unknown } | null)?.error)
  return parsed.success ? parsed.data : { code: "internal" }
}

export const useRecapJob = () => {
  const router = useRouter()

  const [state, setState] = useState<RecapState>({ status: "idle", error: null })
  const jobId = state.status === "running" ? state.jobId : null

  useEffect(() => {
    if (!jobId) return

    let active = true
    let timer: ReturnType<typeof setTimeout>

    const poll = async () => {
      try {
        const res = await fetch(PATHS.job(jobId), { cache: "no-store" })

        if (!active) return
        if (res.status === 404) return setState({ status: "idle", error: { code: "jobNotFound" } })

        if (res.ok) {
          const job = jobViewSchema.parse(await res.json())

          if (!active) return
          if (job.status === "error") return setState({ status: "idle", error: job.error ?? { code: "internal" } })

          setState({ status: "running", jobId, job })
          if (job.status === "done") return router.push(PATHS.recap(job.username, job.year))
        }
      } catch {}

      if (active) timer = setTimeout(poll, JOB_POLL_MS)
    }

    void poll()

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [jobId, router])

  const start = async (username: string) => {
    setState({ status: "sending" })
    try {
      const res = await fetch(PATHS.createRecap, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      })

      const body = (await res.json().catch(() => null)) as {
        jobId?: string
        recap?: { username: string; year: number }
      } | null

      if (res.ok && body?.recap) router.push(PATHS.recap(body.recap.username, body.recap.year))
      else if (res.ok && body?.jobId) setState({ status: "running", jobId: body.jobId, job: null })
      else setState({ status: "idle", error: readError(body) })
    } catch {
      setState({ status: "idle", error: { code: "network" } })
    }
  }

  return { state, start }
}
