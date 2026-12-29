import { expect, it } from "vitest"

import { clientIp, createLimiter } from "./rate-limit"

it("allows five hits per window and frees slots one by one", () => {
  const limiter = createLimiter(1000)
  for (let i = 0; i < 5; i++) expect(limiter.take("a", 5, i * 10)).toBe(0)
  expect(limiter.take("a", 5, 100)).toBe(900)
  expect(limiter.take("b", 5, 100)).toBe(0)
  expect(limiter.take("a", 5, 1000)).toBe(0)
  expect(limiter.take("a", 5, 1001)).toBe(9)
})

it("uses the address added by the nearest proxy", () => {
  const from = (value?: string) =>
    clientIp(new Request("http://x", { headers: value ? { "x-forwarded-for": value } : {} }))

  expect(from("1.1.1.1, 2.2.2.2")).toBe("2.2.2.2")
  expect(from("::ffff:127.0.0.1")).toBe("127.0.0.1")
  expect(from()).toBe("local")
})
