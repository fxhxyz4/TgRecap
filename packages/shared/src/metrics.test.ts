import { describe, expect, it } from "vitest"

import { calcMetrics, localTimeIn, makePreview, mergeAlbums, recapDataSchema, recapYear } from "./index"
import type { RawPost } from "./index"

const post = (id: number, date: string, extra: Partial<RawPost> = {}): RawPost => ({
  id,
  date: new Date(date),
  text: `post ${id}`,
  views: 0,
  forwards: 0,
  reactions: [],
  replies: null,
  mediaType: "text",
  groupedId: null,
  ...extra,
})

describe("localTimeIn", () => {
  const kyiv = localTimeIn("Europe/Kyiv")
  it("converts time zones across the year boundary", () => {
    expect(kyiv(new Date("2025-12-31T22:30:00Z"))).toEqual({
      year: 2026,
      month: 1,
      hour: 0,
      weekday: 4,
      day: "2026-01-01",
    })
  })
  it("respects daylight saving time", () => {
    expect(kyiv(new Date("2026-01-15T12:00:00Z")).hour).toBe(14)
    expect(kyiv(new Date("2026-07-15T12:00:00Z")).hour).toBe(15)
  })
  it("Sunday is 7", () => {
    expect(kyiv(new Date("2026-03-01T12:00:00Z")).weekday).toBe(7)
  })
})

describe("recapYear", () => {
  it.each([
    ["2026-01-01T12:00:00Z", 2025],
    ["2026-01-31T21:59:59Z", 2025],
    ["2026-01-31T22:00:00Z", 2026],
    ["2026-12-31T21:59:59Z", 2026],
    ["2026-12-31T22:00:00Z", 2026],
  ])("%s -> %i", (now, year) => {
    expect(recapYear(new Date(now), "Europe/Kyiv")).toBe(year)
  })
})

describe("mergeAlbums", () => {
  it("merges album parts without adding up counters", () => {
    const merged = mergeAlbums([
      post(12, "2026-01-01T00:00:00Z", { groupedId: "g", text: "", views: 105, mediaType: "photo" }),
      post(11, "2026-01-01T00:00:00Z", {
        groupedId: "g",
        text: "caption",
        views: 100,
        forwards: 3,
        replies: 2,
        mediaType: "photo",
        reactions: [{ emoji: "👍", count: 4 }],
      }),
      post(13, "2026-01-02T00:00:00Z"),
      post(14, "2026-01-02T00:00:00Z"),
    ])
    expect(merged.map(p => p.id)).toEqual([
      11,
      13,
      14,
    ])
    expect(merged[0]).toMatchObject({
      text: "caption",
      views: 105,
      forwards: 3,
      replies: 2,
      reactions: [{ emoji: "👍", count: 4 }],
    })
  })
})

describe("makePreview", () => {
  it("collapses whitespace and leaves short text alone", () => {
    expect(makePreview("  раз\n\nдва  ")).toBe("раз два")
    expect(makePreview("а".repeat(200))).toBe("а".repeat(200))
  })
  it("cuts long text to 200 without breaking emoji", () => {
    const preview = makePreview("🎉".repeat(150))
    expect(preview.length).toBeLessThanOrEqual(200)
    expect(preview).toBe(`${"🎉".repeat(99)}…`)
  })
})

describe("calcMetrics", () => {
  const posts = [
    post(1, "2026-01-15T12:00:00Z", { views: 100, replies: 0, reactions: [{ emoji: "👍", count: 5 }] }),
    post(2, "2026-01-31T23:00:00Z", { views: 201, forwards: 9, mediaType: "photo" }),
    post(3, "2026-02-02T10:00:00Z", {
      views: 201,
      replies: 7,
      reactions: [
        { emoji: "🔥", count: 3 },
        { emoji: null, customId: "77", count: 10 },
        { emoji: "👍", count: 1 },
      ],
    }),
    post(4, "2026-02-03T10:00:00Z", { views: 0 }),
  ]
  const data = calcMetrics(posts.toReversed(), "Europe/Kyiv")

  it("passes its own schema", () => {
    expect(recapDataSchema.parse(data)).toEqual(data)
  })
  it("totals and months", () => {
    expect(data.totals).toEqual({ posts: 4, views: 502, avgViews: 126 })
    expect(data.monthly[0]).toEqual({ month: 1, posts: 1, views: 100 })
    expect(data.monthly[1]).toEqual({ month: 2, posts: 3, views: 402 })
  })
  it("counts custom reactions like regular ones", () => {
    expect(data.topReactions).toEqual([
      { emoji: "", customId: "77", count: 10 },
      { emoji: "👍", count: 6 },
      { emoji: "🔥", count: 3 },
    ])
    expect(data.topPosts.byReactions).toMatchObject({ id: 3, reactions: 14 })
  })
  it("top posts, the earlier one wins a tie", () => {
    expect(data.topPosts.byViews?.id).toBe(2)
    expect(data.topPosts.byForwards?.id).toBe(2)
    expect(data.topPosts.byReplies?.id).toBe(3)
  })
  it("activity and day streak", () => {
    expect(data.activity).toEqual({
      topMonth: 2,
      topWeekday: 1,
      topHour: 12,
      longestStreak: { days: 3, from: "2026-02-01", to: "2026-02-03" },
    })
  })
  it("media shares", () => {
    expect(data.mediaShare).toEqual([
      { type: "text", count: 3, percent: 75 },
      { type: "photo", count: 1, percent: 25 },
    ])
  })
  it("at most twelve reactions, null for a post without the metric", () => {
    const reactions = Array.from({ length: 15 }, (_, i) => ({ emoji: String(i), count: 1 }))
    const r = calcMetrics([post(1, "2026-05-05T05:00:00Z", { reactions })], "UTC")
    expect(r.topReactions).toHaveLength(12)
    expect(r.topPosts).toMatchObject({ byViews: null, byForwards: null, byReplies: null })
  })
  it("a streak survives clock changes and month ends", () => {
    const days = [
      "2026-03-28",
      "2026-03-29",
      "2026-03-30",
      "2026-03-31",
      "2026-04-01",
    ]
    const r = calcMetrics(
      days.map((d, i) => post(i + 1, `${d}T09:00:00Z`)),
      "Europe/Kyiv"
    )
    expect(r.activity.longestStreak).toEqual({ days: 5, from: "2026-03-28", to: "2026-04-01" })
  })
})
