import bigInt from "big-integer"
import { Api, errors } from "teleproto"
import { describe, expect, it, vi } from "vitest"

import { RecapError } from "../errors"
import { collectChannel } from "./collect"
import type { Invoke } from "./collect"

const channel = new Api.Channel({
  id: bigInt(1),
  title: "Тест",
  broadcast: true,
  photo: new Api.ChatPhotoEmpty(),
  date: 0,
})

const peer = new Api.PeerChannel({ channelId: bigInt(1) })

const message = (id: number, iso: string) =>
  new Api.Message({ id, peerId: peer, date: Date.parse(iso) / 1000, message: `post ${id}`, views: id })

const fakeTelegram = (history: Api.TypeMessage[], resolved: Api.TypeChat = channel) => {
  const historyCalls: Api.messages.GetHistory[] = []
  const invoke = vi.fn(async (request: unknown) => {
    if (request instanceof Api.contacts.ResolveUsername) return { peer, chats: [resolved], users: [] }

    if (request instanceof Api.channels.GetFullChannel) {
      return { fullChat: Object.assign(Object.create(Api.ChannelFull.prototype), { participantsCount: 42 }) }
    }

    if (request instanceof Api.messages.GetHistory) {
      historyCalls.push(request)

      const { offsetId = 0, offsetDate = 0, limit = 100 } = request
      const messages = history
        .toSorted((a, b) => b.id - a.id)
        .filter(m => (offsetId ? m.id < offsetId : true))
        .filter(m => (offsetDate && "date" in m ? m.date < offsetDate : true))
        .slice(0, limit)

      return { messages }
    }

    throw new Error("unexpected request")
  })

  return { invoke: invoke as unknown as Invoke, mock: invoke, historyCalls }
}

const run = (invoke: Invoke, extra: Partial<Parameters<typeof collectChannel>[0]> = {}) =>
  collectChannel({
    invoke,
    username: "test",
    year: 2025,
    timeZone: "Europe/Kyiv",
    signal: new AbortController().signal,
    onProgress: async () => {},
    pauseMs: 0,
    ...extra,
  })

const many = (count: number, from: number, startIso: string) =>
  Array.from({ length: count }, (_, i) =>
    message(from + i, new Date(Date.parse(startIso) + i * 3_600_000).toISOString())
  )

describe("collectChannel", () => {
  it("collects the year page by page and reads no further than needed", async () => {
    const tg = fakeTelegram([
      ...many(500, 1, "2024-01-01T00:00:00Z"),
      ...many(250, 1001, "2025-06-01T00:00:00Z"),
      ...many(20, 2001, "2026-02-01T00:00:00Z"),
    ])

    const steps: number[] = []
    const result = await run(tg.invoke, { onProgress: async p => void steps.push(p) })

    expect(result).toMatchObject({ title: "Тест", subscribers: 42 })
    expect(result.posts).toHaveLength(250)

    expect(new Set(result.posts.map(p => p.id)).size).toBe(250)
    expect(tg.historyCalls).toHaveLength(3)

    expect(steps).toEqual(steps.toSorted((a, b) => a - b))
    expect(Math.max(...steps)).toBeLessThan(90)
  })

  it("uses local time for year boundaries", async () => {
    const tg = fakeTelegram([
      message(1, "2024-12-31T21:59:59Z"),
      message(2, "2024-12-31T22:00:00Z"),
      ...many(10, 3, "2025-05-01T00:00:00Z"),
      message(20, "2025-12-31T21:59:59Z"),
      message(21, "2025-12-31T22:00:00Z"),
    ])

    const ids = (await run(tg.invoke)).posts.map(p => p.id)
    expect(ids).toHaveLength(12)
    expect([ids[0], ids.at(-1)]).toEqual([2, 20])
  })

  it("service and deleted messages are not posts and do not break paging", async () => {
    const service = new Api.MessageService({
      id: 500,
      peerId: peer,
      date: Date.parse("2025-07-01T00:00:00Z") / 1000,
      action: new Api.MessageActionPinMessage(),
    })

    const tg = fakeTelegram([
      ...many(120, 1, "2025-05-01T00:00:00Z"),
      service,
      new Api.MessageEmpty({ id: 501 }),
    ])

    expect((await run(tg.invoke)).posts).toHaveLength(120)
  })

  it("reports fewer than 10 posts clearly", async () => {
    const tg = fakeTelegram(many(9, 1, "2025-05-01T00:00:00Z"))
    await expect(run(tg.invoke)).rejects.toMatchObject({
      notice: { code: "tooFewPosts", params: { year: "2025", min: 10 } },
    })
  })

  it("reports a group instead of a channel clearly", async () => {
    const group = new Api.Channel({
      id: bigInt(1),
      title: "Чат",
      megagroup: true,
      photo: new Api.ChatPhotoEmpty(),
      date: 0,
    })

    await expect(run(fakeTelegram([], group).invoke)).rejects.toMatchObject({ notice: { code: "notAChannel" } })
  })

  it.each([
    [errors.UsernameNotOccupiedError, "channelNotFound"],
    [errors.UsernameInvalidError, "channelNotFound"],
    [errors.ChannelPrivateError, "channelPrivate"],
  ])("turns %o into a clear error", async (ErrorClass, code) => {
    const tg = fakeTelegram([])
    tg.mock.mockRejectedValueOnce(new ErrorClass({ request: undefined }))

    const error = await run(tg.invoke).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(RecapError)
    expect((error as RecapError).notice).toEqual({ code, params: { username: "test" } })
  })

  it("waits out a FloodWait, reports it and continues", async () => {
    const tg = fakeTelegram(many(15, 1, "2025-05-01T00:00:00Z"))
    tg.mock.mockRejectedValueOnce(new errors.FloodWaitError({ request: undefined, capture: 1 }))

    const steps: unknown[] = []

    const started = performance.now()
    const result = await run(tg.invoke, { onProgress: async (_, step) => void steps.push(step) })

    expect(performance.now() - started).toBeGreaterThan(1900)
    expect(result.posts).toHaveLength(15)
    expect(steps).toContainEqual({ code: "floodWait", params: { seconds: 1 } })
  })

  it("fails at once with a clear error when a FloodWait is too long", async () => {
    const tg = fakeTelegram([])
    tg.mock.mockRejectedValue(new errors.FloodWaitError({ request: undefined, capture: 7200 }))
    await expect(run(tg.invoke)).rejects.toMatchObject({ notice: { code: "telegramBusy", params: { minutes: 120 } } })
    expect(tg.mock).toHaveBeenCalledOnce()
  })

  it("a timeout interrupts a long FloodWait with its own error", async () => {
    const tg = fakeTelegram([])
    tg.mock.mockRejectedValue(new errors.FloodWaitError({ request: undefined, capture: 200 }))

    const controller = new AbortController()
    setTimeout(() => controller.abort(new RecapError("timeout")), 50)
    await expect(run(tg.invoke, { signal: controller.signal })).rejects.toThrow("timeout")
  })
})
