import { parseStored, recapDataSchema, stripUsername } from "@recap/shared"
import { db } from "@recap/shared/db"
import type { RecapData } from "@recap/shared"

import { PATHS } from "@/config/site"

export type ChannelRow = {
  username: string
  title: string
  years: number[]
  posts: number
  views: number
  emoji: string | null
  avatar: string | null
  type: RecapData["type"]
}

export const countChannels = async (): Promise<number> => {
  return (await db.recap.groupBy({ by: ["username"] })).length
}

export const normalizeQuery = (query: string): string => {
  return stripUsername(query.trim()).toLocaleLowerCase("uk")
}

export const findChannels = async (query: string, limit: number): Promise<{ rows: ChannelRow[]; found: number }> => {
  const recaps = await db.recap.findMany({
    select: { id: true, username: true, year: true, channelTitle: true, channelPhoto: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  })

  const channels = new Map<string, typeof recaps>()
  for (const recap of recaps) {
    const known = channels.get(recap.username)
    if (known) known.push(recap)
    else channels.set(recap.username, [recap])
  }

  const needle = normalizeQuery(query)
  const matched = [...channels.values()]
    .map(group => group.toSorted((a, b) => b.year - a.year))
    .filter(
      ([latest]) => latest!.username.includes(needle) || latest!.channelTitle.toLocaleLowerCase("uk").includes(needle)
    )

  const visible = matched.slice(0, limit)

  const details = await db.recap.findMany({
    where: { id: { in: visible.map(([latest]) => latest!.id) } },
    select: { id: true, data: true },
  })

  const dataById = new Map(details.map(({ id, data }) => [id, parseStored(recapDataSchema, data)]))

  const rows = visible.flatMap(group => {
    const latest = group[0]!

    const pictured = group.find(recap => recap.channelPhoto)
    const data = dataById.get(latest.id)
    if (!data) return []

    return {
      username: latest.username,
      title: latest.channelTitle,
      years: group.map(recap => recap.year),
      posts: data.totals.posts,
      views: data.totals.views,
      emoji: data.topReactions[0]?.emoji ?? null,
      type: data.type,
      avatar: pictured ? PATHS.avatar(latest.username, pictured.createdAt.getTime().toString(36)) : null,
    }
  })

  return { rows, found: matched.length }
}
