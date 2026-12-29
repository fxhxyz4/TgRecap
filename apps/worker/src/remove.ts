import { rm } from "node:fs/promises"
import { join } from "node:path"
import { db } from "@recap/shared/db"
import { env } from "@recap/shared/env"

export type Found = { id: string; year: number; title: string; images: number }[]

export const findChannel = async (username: string): Promise<{ recaps: Found; running: boolean; blocked: boolean }> => {
  const [
    recaps,
    running,
    block,
  ] = await Promise.all([
    db.recap.findMany({
      where: { username },
      include: { _count: { select: { media: true } } },
      orderBy: { year: "asc" },
    }),
    db.job.count({ where: { username, status: "running" } }),
    db.block.findUnique({ where: { username } }),
  ])

  return {
    recaps: recaps.map(({ id, year, channelTitle, _count }) => ({
      id,
      year,
      title: channelTitle,
      images: _count.media,
    })),
    running: running > 0,
    blocked: block !== null,
  }
}

export const removeChannel = async (username: string, recaps: Found, block: boolean): Promise<void> => {
  await db.$transaction([
    ...(block ? [db.block.upsert({ where: { username }, create: { username }, update: {} })] : []),
    db.job.deleteMany({ where: { username, status: { not: "running" } } }),
    db.recap.deleteMany({ where: { id: { in: recaps.map(({ id }) => id) } } }),
  ])

  for (const { id } of recaps) await rm(join(env.MEDIA_DIR, id), { recursive: true, force: true })
}
