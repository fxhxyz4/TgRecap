import { expect, it, vi } from "vitest"

import { createImageCache } from "./image-cache"

const image = (bytes: number) => vi.fn(async () => Buffer.alloc(bytes))

it("renders an image once even when requested concurrently", async () => {
  const cache = createImageCache(100)
  const render = image(10)
  await Promise.all([cache.get("a", render), cache.get("a", render)])
  await cache.get("a", render)
  expect(render).toHaveBeenCalledOnce()
})

it("evicts the least recently used images when out of space", async () => {
  const cache = createImageCache(100)
  await cache.get("a", image(40))
  await cache.get("b", image(40))
  await cache.get("a", image(40))
  await cache.get("c", image(40))

  expect(
    [
      "a",
      "b",
      "c",
    ].map(cache.has)
  ).toEqual([
    true,
    false,
    true,
  ])
})

it("does not remember a failed render", async () => {
  const cache = createImageCache(100)
  await expect(cache.get("a", () => Promise.reject(new Error("failure")))).rejects.toThrow("failure")
  expect(cache.has("a")).toBe(false)
  expect(await cache.get("a", image(5))).toHaveLength(5)
})
