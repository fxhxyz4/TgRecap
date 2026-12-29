import { cache } from "react"
import { parseStored, recapDataSchema, recapKeySchema } from "@recap/shared"
import { db } from "@recap/shared/db"

import { CARD_DESIGN } from "@/config/cards"

export type RecapMedia = {
  avatar: string | null
  photo: { path: string; video: boolean } | null
  emoji: Record<string, string>
}

export const findRecap = cache(async (username: string, year: string) => {
  const key = recapKeySchema.safeParse({ username, year: Number(year) })
  if (!key.success) return null

  const recap = await db.recap.findUnique({ where: { username_year: key.data }, include: { media: true } })
  const data = parseStored(recapDataSchema, recap?.data ?? null)
  if (!recap || !data) return null

  const post = recap.media.find(m => m.postId > 0 && m.postId === data.topPosts.byViews?.id)
  const media: RecapMedia = {
    avatar: recap.channelPhoto || null,
    photo: post ? { path: post.path, video: post.kind === "video_thumb" } : null,
    emoji: Object.fromEntries(
      recap.media.flatMap(m => (m.kind === "emoji" ? [[/emoji-(\d+)\.webp$/.exec(m.path)?.[1] ?? "", m.path]] : []))
    ),
  }

  const loadedAt = Math.max(0, ...recap.media.map(m => m.createdAt.getTime()))

  return {
    username: recap.username,
    year: recap.year,
    title: recap.channelTitle,
    subscribers: recap.subscribers,
    createdAt: recap.createdAt,
    version: `${CARD_DESIGN}-${recap.createdAt.getTime().toString(36)}-${loadedAt.toString(36)}`,
    media,
    data,
  }
})
