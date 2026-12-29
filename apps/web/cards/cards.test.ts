import { describe, expect, it } from "vitest"

import { cardKinds, exampleRecap } from "../lib/cards"
import { packCircles } from "./pack"
import { cardTitle, cleanText, fitBlock, fitSize, wholeWords } from "./text"

describe("card text", () => {
  it("removes characters missing from the fonts and keeps emoji", () => {
    expect(cleanText("𝐇𝐞𝐥𝐥𝐨  їжак ☕🐈 日本 ❤️")).toBe("Hello їжак ☕🐈 ❤️")
  })

  it("keeps symbols in channel titles", () => {
    for (const title of [
      "BIG ✙ BANG MEDI∆ ➔",
      "△✙#FOT✙△",
      "Біле ⨁ Сонце",
      "Ωmega → ★",
    ])
      expect(cleanText(title)).toBe(title)
  })

  it("uses the username when the title is in an unsupported alphabet", () => {
    expect(cardTitle("日本のニュース", "japan_news")).toBe("@japan_news")
    expect(cardTitle("Новини ⚡", "news")).toBe("Новини ⚡")
  })

  it("does not cut a preview in the middle of a word", () => {
    expect(wholeWords("отримала доступ до внутрішн…")).toBe("отримала доступ до…")
    expect(wholeWords("Коротко. І все")).toBe("Коротко. І все")
  })

  it("shrinks long and wide words", () => {
    expect(fitSize("кіт", 900, 200)).toBe(200)
    expect(fitSize("ЩЩЩЩЩЩ", 900, 200)).toBeLessThan(fitSize("іііііі", 900, 200))
    expect(fitSize("18\u00a0452\u00a0310", 900, 200)).toBeLessThan(fitSize("18 452 310", 900, 200))
  })

  it("shrinks a long title until it fits", () => {
    const box = { width: 912, height: 420, max: 96, min: 44, lineHeight: 1.15 }
    expect(fitBlock("Cat Facts", box).size).toBe(96)

    const long = fitBlock("Довга назва каналу про геометрію, каву та котів у великому місті", box)
    expect(long.size).toBeLessThan(96)
    expect(long.size).toBeGreaterThan(44)
    expect(long.size * 1.15 * long.maxLines).toBeLessThanOrEqual(420)
    expect(fitBlock("Щ".repeat(128), box).size).toBe(44)
  })
})

it("skips cards without data", () => {
  const { data } = exampleRecap(2026)
  expect(cardKinds(data)).toEqual([
    "cover",
    "views",
    "reactions",
    "post",
    "month",
    "streak",
    "topics",
    "persona",
    "summary",
  ])

  expect(
    cardKinds({
      ...data,
      ai: null,
      type: null,
      topReactions: [],
      topPosts: { ...data.topPosts, byViews: null },
      activity: { ...data.activity, longestStreak: { days: 1, from: "2026-01-01", to: "2026-01-01" } },
    })
  ).toEqual([
    "cover",
    "views",
    "month",
    "summary",
  ])
})

it("topic bubbles do not overlap and stay inside the frame", () => {
  for (const weights of [
    [
      20,
      20,
      20,
      20,
      20,
    ],
    [
      92,
      5,
      1,
      1,
      1,
    ],
    [
      40,
      35,
      25,
    ],
    [
      38,
      27,
      17,
      11,
      7,
    ],
  ]) {
    const circles = packCircles(weights, 900, 860)
    circles.forEach((a, i) => {
      expect(Math.min(a.x - a.r, a.y - a.r)).toBeGreaterThanOrEqual(-0.5)
      expect(a.x + a.r).toBeLessThanOrEqual(900.5)
      expect(a.y + a.r).toBeLessThanOrEqual(860.5)

      for (const b of circles.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 0.5)
    })
  }
})
