import { localTimeIn } from "./time"
import type { MediaType, RecapData, TopPost } from "./schema"

export type Reaction = { emoji: string | null; customId?: string; count: number }

export type RawPost = {
  id: number
  date: Date
  text: string
  views: number
  forwards: number
  reactions: Reaction[]
  replies: number | null
  mediaType: MediaType
  groupedId: string | null
}

const PREVIEW_MAX = 200

const TOP_REACTIONS = 12
const DAY_MS = 86_400_000

const reactionTotal = (post: RawPost) => post.reactions.reduce((sum, r) => sum + r.count, 0)

export const mergeAlbums = (messages: RawPost[]): RawPost[] => {
  const albums = new Map<string, RawPost>()
  const result: RawPost[] = []

  for (const message of messages.toSorted((a, b) => a.id - b.id)) {
    const album = message.groupedId === null ? undefined : albums.get(message.groupedId)

    if (!album) {
      const post = { ...message }
      if (post.groupedId !== null) albums.set(post.groupedId, post)
      result.push(post)
      continue
    }

    album.text ||= message.text
    album.views = Math.max(album.views, message.views)

    album.forwards = Math.max(album.forwards, message.forwards)

    if (message.replies !== null) album.replies = Math.max(album.replies ?? 0, message.replies)
    if (reactionTotal(message) > reactionTotal(album)) album.reactions = message.reactions
  }

  return result
}

export const makePreview = (text: string): string => {
  const clean = text.replace(/\s+/g, " ").trim()
  if (clean.length <= PREVIEW_MAX) return clean

  let cut = ""
  for (const char of clean) {
    if (cut.length + char.length > PREVIEW_MAX - 1) break
    cut += char
  }

  return `${cut.trimEnd()}…`
}

const toTopPost = (post: RawPost): TopPost => {
  return {
    id: post.id,
    date: post.date.toISOString(),
    preview: makePreview(post.text),
    views: post.views,
    forwards: post.forwards,
    reactions: reactionTotal(post),
    replies: post.replies,
    mediaType: post.mediaType,
  }
}

const topBy = (posts: RawPost[], score: (post: RawPost) => number): TopPost | null => {
  let best: RawPost | null = null
  let bestScore = 0

  for (const post of posts) {
    const value = score(post)
    if (value > bestScore) {
      best = post
      bestScore = value
    }
  }

  return best && toTopPost(best)
}

const countBy = <K>(items: Iterable<K>): Map<K, number> => {
  const counts = new Map<K, number>()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)

  return counts
}

const mostFrequent = (values: number[]): number => {
  return [...countBy(values)].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0]
}

const longestStreak = (days: string[]): RecapData["activity"]["longestStreak"] => {
  const sorted = [...new Set(days)].sort()
  let best = { days: 0, from: "", to: "" }

  let from = ""
  let length = 0

  let previous = NaN
  for (const day of sorted) {
    const time = Date.parse(day)
    if (time - previous === DAY_MS) {
      length += 1
    } else {
      from = day
      length = 1
    }
    previous = time
    if (length > best.days) best = { days: length, from, to: day }
  }

  return best
}

const topReactions = (posts: RawPost[]): RecapData["topReactions"] => {
  const totals = new Map<string, RecapData["topReactions"][number]>()

  for (const { emoji, customId, count } of posts.flatMap(p => p.reactions)) {
    const key = customId ?? emoji
    if (key === null) continue
    const known = totals.get(key)
    if (known) known.count += count
    else totals.set(key, { emoji: emoji ?? "", ...(customId !== undefined && { customId }), count })
  }

  return [...totals.values()].sort((a, b) => b.count - a.count).slice(0, TOP_REACTIONS)
}

export const calcMetrics = (posts: RawPost[], timeZone: string): RecapData => {
  if (posts.length === 0) throw new Error("calcMetrics: нет постов")

  const sorted = posts.toSorted((a, b) => a.date.getTime() - b.date.getTime() || a.id - b.id)
  const local = sorted.map(post => post.date).map(localTimeIn(timeZone))

  const monthly = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, posts: 0, views: 0 }))
  let views = 0

  sorted.forEach((post, i) => {
    const bucket = monthly[local[i]!.month - 1]!
    bucket.posts += 1
    bucket.views += post.views
    views += post.views
  })

  return {
    version: 1,
    totals: { posts: sorted.length, views, avgViews: Math.round(views / sorted.length) },
    topReactions: topReactions(sorted),
    topPosts: {
      byReactions: topBy(sorted, reactionTotal),
      byViews: topBy(sorted, p => p.views),
      byForwards: topBy(sorted, p => p.forwards),
      byReplies: topBy(sorted, p => p.replies ?? 0),
    },
    activity: {
      topMonth: mostFrequent(local.map(t => t.month)),
      topWeekday: mostFrequent(local.map(t => t.weekday)),
      topHour: mostFrequent(local.map(t => t.hour)),
      longestStreak: longestStreak(local.map(t => t.day)),
    },
    mediaShare: [...countBy(sorted.map(p => p.mediaType))]
      .map(([type, count]) => ({ type, count, percent: Math.round((count / sorted.length) * 1000) / 10 }))
      .sort((a, b) => b.count - a.count),
    monthly,
  }
}
