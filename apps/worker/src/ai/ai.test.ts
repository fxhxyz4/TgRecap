import { AI_VERSION } from "@recap/shared"
import { describe, expect, it, vi } from "vitest"
import type { RawPost } from "@recap/shared"

import { analyze, countTopics } from "./analyze"
import { cleanPosts, findLanguage, sampleTexts } from "./sample"
import type { Sample } from "./sample"

const post = (id: number, date: string, text: string): RawPost => ({
  id,
  date: new Date(date),
  text,
  views: 0,
  forwards: 0,
  reactions: [],
  replies: null,
  mediaType: "text",
  groupedId: null,
})

const long = "Сьогодні кіт знову вимагав сніданок о п’ятій ранку, і ми здалися без бою."
const signal = new AbortController().signal

const sample: Sample = {
  posts: [
    1,
    1,
    2,
    2,
  ].map(month => ({ month, text: long })),
  textsByMonth: new Map([
    [1, 2],
    [2, 8],
  ]),
  total: 40,
}

const marks = (...topics: number[]) => ({
  posts: Object.fromEntries(topics.map((topic, i) => [i + 1, ["про що", topic]])),
})

const study = {
  solemn: false,
  topics: [
    "Коти",
    "Кава",
    "Робота",
  ],
  type: "nerd",
}

const counted = marks(1, 2, 3, 3)

const guess = { mourning: false, sure: false, options: [{ id: "stuffy" as const, count: 900 }], best: null }
const channel = { title: "Канал", sample, guess, reactions: ["❤"] }

const replies = (...list: unknown[]) => {
  const ask = vi.fn(async (_system: string, _user: string, _signal: AbortSignal, _mode: string) => "")
  for (const reply of list) ask.mockResolvedValueOnce(typeof reply === "string" ? reply : JSON.stringify(reply))

  return ask
}

describe("sample", () => {
  it("removes links, emails and phone numbers, and trims long texts", () => {
    expect(cleanPosts(["Пиши https://a.b/c на me@mail.com або +380 (67) 123-45-67 зараз t.me/abc"])).toEqual([
      "Пиши на або зараз",
    ])

    expect([...cleanPosts(["🎉".repeat(900)])[0]!]).toHaveLength(400)
  })

  it("removes a signature repeated under posts", () => {
    const texts = Array.from({ length: 6 }, (_, i) => `Новина ${i}\nПідписатись | Підтримати`)
    expect(cleanPosts(texts)).toEqual(texts.map(text => text.split("\n")[0]))
  })

  it("takes at most 300, keeps sparse months whole and remembers the real post count", () => {
    const many = Array.from({ length: 900 }, (_, i) => post(i + 100, "2026-03-10T10:00:00Z", `${long} ${i}`))
    const few = Array.from({ length: 5 }, (_, i) => post(i + 1, "2026-01-10T10:00:00Z", `${long} ${i}`))

    const result = sampleTexts(
      [
        ...many,
        ...few,
        post(2000, "2026-03-11T10:00:00Z", ""),
      ],
      "UTC"
    )!

    expect(result.posts).toHaveLength(300)
    expect(result.posts.filter(p => p.month === 1)).toHaveLength(5)
    expect(Object.fromEntries(result.textsByMonth)).toEqual({ 1: 5, 3: 900 })
    expect(result.total).toBe(906)
  })

  it("returns null when there is too little text", () => {
    expect(
      sampleTexts(
        Array.from({ length: 50 }, (_, i) => post(i, "2026-03-10T10:00:00Z", "фото")),
        "UTC"
      )
    ).toBeNull()
  })
})

describe("analysis", () => {
  it("detects the channel language", () => {
    expect(findLanguage([{ month: 1, text: "Це їжак" }])).toBe("Ukrainian")
    expect(findLanguage([{ month: 1, text: "Это ёжик" }])).toBe("Russian")
    expect(findLanguage([{ month: 1, text: "A hedgehog" }])).toBeNull()
  })

  it("computes shares from labels and month weights", () => {
    expect(countTopics(sample, study.topics, { 1: 1, 2: 2, 3: 3, 4: 3 })).toEqual([
      { name: "Робота", percent: 80 },
      { name: "Коти", percent: 10 },
      { name: "Кава", percent: 10 },
    ])
  })

  it("builds topics and uses the type chosen by the AI", async () => {
    const ask = replies({ ...study, type: "stuffy" }, counted)
    expect(await analyze(channel, ask, signal)).toEqual({
      ai: {
        v: AI_VERSION,
        texts: 10,
        topics: [
          { name: "Робота", percent: 80 },
          { name: "Коти", percent: 10 },
          { name: "Кава", percent: 10 },
        ],
      },
      type: { id: "stuffy", count: 900 },
    })

    expect(ask.mock.calls.map(call => call[3])).toEqual(["think", "fast"])
    expect(JSON.parse(ask.mock.calls[0]![1]).types.stuffy).toContain("(900)")
  })

  it("rejects a type the code has not confirmed", async () => {
    const ask = replies({ ...study, type: "clown" }, study, counted)
    expect((await analyze(channel, ask, signal)).type).toEqual({ id: "nerd" })
    expect(ask.mock.calls[1]![0]).toContain("type must be one of")
  })

  it("offers no choice when the numbers are decisive", async () => {
    const sure = { ...channel, guess: { ...guess, sure: true, options: [{ id: "flooder" as const, count: 13 }] } }
    const ask = replies(study, { ...study, type: "flooder" }, counted)
    expect((await analyze(sure, ask, signal)).type).toEqual({ id: "flooder", count: 13 })
  })

  it("gives no type to a mourning channel", async () => {
    expect((await analyze(channel, replies({ ...study, solemn: true }, counted), signal)).type).toBeNull()
    const sad = { ...channel, guess: { ...guess, mourning: true } }
    expect((await analyze(sad, replies(study, counted), signal)).type).toBeNull()
  })

  it("retries when posts are left unlabeled or the reply cannot be parsed", async () => {
    const ask = replies("  ", study, marks(1), counted)
    await analyze(channel, ask, signal)
    expect(ask).toHaveBeenCalledTimes(4)
    expect(ask.mock.calls[3]![0]).toContain("covers 1 of 4")
  })

  it("accepts numbers sent as strings", async () => {
    const text = JSON.stringify(counted).replace(/,(\d)\]/g, ',"$1"]')
    expect((await analyze(channel, replies(study, text), signal)).ai.topics[0]!.percent).toBe(80)
  })

  it("retries after a connection failure", async () => {
    const ask = replies()
    ask.mockRejectedValueOnce(new Error("terminated"))

    for (const reply of [study, counted]) ask.mockResolvedValueOnce(JSON.stringify(reply))
    await analyze(channel, ask, signal)
    expect(ask).toHaveBeenCalledTimes(3)
  })

  it("gives up after three failures", async () => {
    const ask = replies("{}", "{}", "{}")
    await expect(analyze(channel, ask, signal)).rejects.toThrow("не прошёл проверку")
    expect(ask).toHaveBeenCalledTimes(3)
  })

  it("rejects links and mentions in topics", async () => {
    const bad = {
      ...study,
      topics: [
        "Коти",
        "Кава",
        "@other_channel",
      ],
    }

    await expect(analyze(channel, replies(bad, bad, bad), signal)).rejects.toThrow()
  })
})
