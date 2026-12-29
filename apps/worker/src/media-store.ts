import { mkdir, readdir, rename, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { db } from "@recap/shared/db"
import { env } from "@recap/shared/env"

import type { MediaFile } from "./telegram/media"

export const saveMedia = async (recapId: string, files: MediaFile[]): Promise<void> => {
  const folder = join(env.MEDIA_DIR, recapId)
  await mkdir(folder, { recursive: true })

  for (const { name, image } of files) {
    await writeFile(join(folder, `${name}.tmp`), image)
    await rename(join(folder, `${name}.tmp`), join(folder, name))
  }

  await db.$transaction([
    db.media.deleteMany({ where: { recapId } }),
    db.media.createMany({
      data: files.map(({ kind, postId, name, image }) => ({
        recapId,
        kind,
        postId,
        path: `${recapId}/${name}`,
        bytes: image.length,
      })),
    }),
    db.recap.update({
      where: { id: recapId },
      data: { channelPhoto: files.some(f => f.kind === "avatar") ? `${recapId}/avatar.webp` : "" },
    }),
  ])

  const known = new Set(files.map(f => f.name))
  for (const name of await readdir(folder)) if (!known.has(name)) await rm(join(folder, name), { force: true })
}

export const enforceMediaLimit = async (limitBytes: number, keep: string): Promise<number> => {
  const { _sum } = await db.media.aggregate({ _sum: { bytes: true } })
  let total = _sum.bytes ?? 0
  if (total <= limitBytes) return 0

  const recaps = await db.recap.findMany({
    where: { media: { some: {} }, id: { not: keep } },
    orderBy: { lastViewedAt: "asc" },
    select: { id: true, media: { select: { bytes: true } } },
  })

  let removed = 0
  for (const { id, media } of recaps) {
    if (total <= limitBytes) break

    await db.$transaction([
      db.media.deleteMany({ where: { recapId: id } }),
      db.recap.update({ where: { id }, data: { channelPhoto: null } }),
    ])

    await rm(join(env.MEDIA_DIR, id), { recursive: true, force: true })
    total -= media.reduce((sum, m) => sum + m.bytes, 0)
    removed += 1
  }

  return removed
}
