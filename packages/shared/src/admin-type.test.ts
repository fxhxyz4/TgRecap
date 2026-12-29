import { describe, expect, it } from "vitest"

import { guessAdminType } from "./admin-type"
import type { RawPost } from "./metrics"

const HOUR = 3_600_000

const start = Date.parse("2026-03-02T10:00:00Z")
const make = (count: number, everyHours: number, extra: Partial<RawPost> = {}, from = start): RawPost[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    date: new Date(from + i * everyHours * HOUR),
    text: "Звичайний пост про звичайні справи",
    views: 100,
    forwards: 0,
    reactions: [],
    replies: null,
    mediaType: "text",
    groupedId: null,
    ...extra,
  }))

const pick = (posts: RawPost[], extra: Partial<Parameters<typeof guessAdminType>[0]> = {}) =>
  guessAdminType({ posts, subscribers: 1000, timeZone: "UTC", ...extra }).best
const react = (emoji: string, count = 5) => ({ reactions: [{ emoji, count }] })

describe("admin type", () => {
  it("an ordinary channel is normis, an empty one gets nothing", () => {
    expect(pick(make(60, 29))).toEqual({ id: "normis" })
    expect(pick([])).toBeNull()
  })
  it.each([
    ["flooder", make(600, 1.2)],
    ["clown", make(60, 29, react("🤡"))],
    ["grandpa", make(60, 29, { text: "ВСІ НА КУХНЮ!!! ТЕРМІНОВО!!!" })],
    ["stuffy", make(60, 29, { text: "Дуже довга думка. ".repeat(70) })],
    ["boomer", make(60, 29, { text: "Ну привіт усім))) Згадав аську..." })],
    ["aunt", make(60, 29, { text: "Доброго ранку 🌹" })],
    ["office", make(60, 24).filter(({ date }) => date.getUTCDay() % 6 !== 0)],
    ["sigma", make(20, 101, { views: 1200 })],
    ["hype", make(60, 29, { views: 2000, forwards: 6000 })],
    ["ragebaiter", make(60, 29, { ...react("👎"), replies: 3 })],
    ["alt", make(60, 24, { ...react("🖤"), mediaType: "photo", text: "ок" }, start + 13 * HOUR)],
    ["schoolkid", make(90, 24.1, { text: "ну це крінж" }, Date.parse("2026-06-15T16:00:00Z"))],
  ])("recognises %s", (id, posts) => {
    expect(pick(posts)?.id).toBe(id)
  })
  it("recognises memelord by pictures people laugh at", () => {
    const pictures = { mediaType: "photo", text: "" } as const
    expect(pick(make(60, 29, { ...pictures, ...react("🤣") }))?.id).toBe("memelord")
    expect(pick(make(60, 29, { ...pictures, ...react("❤") }))?.id).toBe("normis")
    expect(pick(make(60, 29, react("🤣")))?.id).toBe("normis")
  })
  it("without AI detects the subject by words and stays silent about the dead", () => {
    expect(pick(make(60, 29, { text: "Купив пиво і граю в танчики" }))?.id).toBe("skuf")
    expect(pick(make(60, 29, { text: "Новий гайд: пишемо бота на Python" }))?.id).toBe("nerd")
    expect(pick(make(600, 1.2, { text: "Загинув наш друг. Вічна пам’ять" }))).toBeNull()
  })
  it("brackets alone are not enough for boomer", () => {
    expect(pick(make(60, 29, { text: "Ну привіт усім)))" }))?.id).toBe("normis")
    expect(pick(make(60, 29, { text: "Ну привіт усім))) Згадав аську... 😂" }))?.id).toBe("normis")
  })
  it("a rare type beats a common one, but the AI sees both", () => {
    const posts = make(600, 1.2, react("🤡"))
    expect(guessAdminType({ posts, subscribers: 1000, timeZone: "UTC" })).toEqual({
      mourning: false,
      sure: true,
      options: [
        { id: "clown", count: 3000 },
        { id: "flooder", count: 19 },
      ],
      best: { id: "clown", count: 3000 },
    })
  })
  it("a tiny channel is not sigma", () => {
    expect(pick(make(20, 101, { views: 1200 }), { subscribers: 3 })?.id).toBe("normis")
  })
  it("does not joke when subscribers mourn", () => {
    expect(pick(make(600, 1.7, react("💔")))).toBeNull()
  })
  it("💔 alone is not mourning: the AI decides, and without it there is no joke", () => {
    const guess = (...reactions: { emoji: string; count: number }[]) =>
      guessAdminType({ posts: make(60, 29, { reactions }), subscribers: 1000, timeZone: "UTC" })
    const hearts = guess({ emoji: "💔", count: 5 }, { emoji: "❤", count: 5 })
    expect(hearts.mourning).toBe(false)
    expect(hearts.best).toBeNull()
    expect(guess({ emoji: "💔", count: 5 }, { emoji: "😢", count: 1 }).mourning).toBe(true)
    expect(guess({ emoji: "🕊", count: 5 }).mourning).toBe(true)
  })
  it("picks the stronger one of flooder and memelord", () => {
    const guess = (laughs: number, everyHours: number) =>
      guessAdminType({
        posts: make(600, everyHours, {
          mediaType: "photo",
          text: "",
          reactions: [
            { emoji: "🤣", count: laughs },
            { emoji: "❤", count: 100 - laughs },
          ],
        }),
        subscribers: 1000,
        timeZone: "UTC",
      })
    expect(guess(76, 1.7)).toMatchObject({ sure: true, best: { id: "memelord" } })
    expect(guess(50, 1.7)).toMatchObject({ sure: true, best: { id: "flooder" } })
    expect(guess(30, 1.7)).toMatchObject({ sure: true, best: { id: "flooder" } })
  })
  it("inserts the real number", () => {
    expect(pick(make(60, 29, react("🤡")))).toEqual({ id: "clown", count: 300 })
  })
})
