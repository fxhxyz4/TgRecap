import { RENDERS_PER_MINUTE } from "@/config/cards"

const HOUR_MS = 3_600_000
const MINUTE_MS = 60_000

export const createLimiter = (windowMs: number) => {
  const hits = new Map<string, number[]>()
  return {
    take: (key: string, limit: number, now = Date.now()): number => {
      for (const [known, times] of hits) {
        const recent = times.filter(time => now - time < windowMs)
        if (recent.length > 0) hits.set(known, recent)
        else hits.delete(known)
      }

      const times = hits.get(key) ?? []
      if (times.length >= limit) return times[times.length - limit]! + windowMs - now

      hits.set(key, [...times, now])

      return 0
    },
  }
}

const store = globalThis as typeof globalThis & { recapLimiter?: ReturnType<typeof createLimiter> }
export const recapLimiter = (store.recapLimiter ??= createLimiter(HOUR_MS))

export const clientIp = (request: Request): string =>
  request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .at(-1)
    ?.trim()
    .replace(/^::ffff:/, "") || "local"

const renderLimiter = createLimiter(MINUTE_MS)

export const tooManyRenders = (request: Request): Response | null => {
  const wait = renderLimiter.take(clientIp(request), RENDERS_PER_MINUTE)
  return wait > 0
    ? new Response(null, { status: 429, headers: { "Retry-After": String(Math.ceil(wait / 1000)) } })
    : null
}
