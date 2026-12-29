"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { PATHS } from "@/config/site"
import { MEDIA_POLL_MS } from "@/config/ui"

export const useView = (username: string, year: number) => {
  const router = useRouter()
  useEffect(() => {
    let active = true

    let timer: ReturnType<typeof setTimeout>
    const poll = async (jobId: string) => {
      const res = await fetch(PATHS.job(jobId), { cache: "no-store" }).catch(() => null)
      const status = res?.ok ? ((await res.json()) as { status: string }).status : res ? "error" : "running"

      if (!active) return

      if (status === "done") router.refresh()
      else if (status !== "error") timer = setTimeout(() => void poll(jobId), MEDIA_POLL_MS)
    }

    void (async () => {
      const res = await fetch(PATHS.view, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, year }),
      }).catch(() => null)

      const body = res?.ok ? ((await res.json()) as { jobId: string | null }) : null
      if (active && body?.jobId) await poll(body.jobId)
    })()

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [
    username,
    year,
    router,
  ])
}
