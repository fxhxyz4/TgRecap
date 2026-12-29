import { beforeEach, expect, it, vi } from "vitest"

import { getClient, resetClient } from "./client"
import { withTelegram } from "./session"

vi.mock("./client", () => ({ getClient: vi.fn(), resetClient: vi.fn() }))

const client = {} as Awaited<ReturnType<typeof getClient>>

beforeEach(() => vi.clearAllMocks())

it("a hung connection does not block the queue", async () => {
  vi.mocked(getClient).mockReturnValue(new Promise(() => {}))

  const work = vi.fn()
  await expect(withTelegram(20, work)).rejects.toMatchObject({ notice: { code: "timeout" } })
  expect(work).not.toHaveBeenCalled()
  expect(resetClient).toHaveBeenCalledOnce()
})

it("a hung request is aborted and the next job reconnects", async () => {
  vi.mocked(getClient).mockResolvedValue(client)
  await expect(withTelegram(20, () => new Promise(() => {}))).rejects.toMatchObject({ notice: { code: "timeout" } })
  expect(resetClient).toHaveBeenCalledOnce()
  expect(await withTelegram(1000, async () => "done")).toBe("done")
})

it("an ordinary error does not reset the connection", async () => {
  vi.mocked(getClient).mockResolvedValue(client)
  await expect(withTelegram(1000, () => Promise.reject(new Error("failure")))).rejects.toThrow("failure")
  expect(resetClient).not.toHaveBeenCalled()
})
