import { describe, expect, it } from "vitest"

import { createRecapSchema, errorFromZod, recapKeySchema, toJobView, usernameSchema } from "./index"

describe("usernameSchema", () => {
  it.each([
    "@Durov",
    "durov",
    " https://t.me/durov ",
    "t.me/durov",
  ])("normalises %s", input => {
    expect(usernameSchema.parse(input)).toBe("durov")
  })
  it.each([
    "",
    "abc",
    "1abcd",
    "t.me/+secret",
    "имя_канала",
  ])("rejects %j", input => {
    expect(usernameSchema.safeParse(input).success).toBe(false)
  })
})

it("the year is optional on creation but required in a recap address", () => {
  expect(createRecapSchema.parse({ username: "@Durov" })).toEqual({ username: "durov" })
  expect(recapKeySchema.safeParse({ username: "durov" }).success).toBe(false)
})

it("rejects a future year", () => {
  const year = new Date().getFullYear() + 1
  expect(createRecapSchema.safeParse({ username: "durov", year }).success).toBe(false)
})

describe("errorFromZod", () => {
  it.each([
    [null, "badRequest"],
    [{}, "usernameRequired"],
    [{ username: "  " }, "usernameRequired"],
    [{ username: "ab" }, "invalidUsername"],
    [{ username: "durov", year: "x" }, "badYear"],
    [{ username: "durov", year: 1999 }, "badYear"],
  ])("%j -> %s", (input, code) => {
    const result = createRecapSchema.safeParse(input)
    expect(errorFromZod(result.error!)).toEqual({ code })
  })
})

describe("toJobView", () => {
  const job = { id: "1", username: "durov", year: 2026, status: "running", progress: 5, step: null, error: null }
  it("parses a step with parameters", () => {
    const step = { code: "collecting", params: { count: 12 } }
    expect(toJobView({ ...job, step: JSON.stringify(step) }).step).toEqual(step)
  })
  it("does not fail on the old text format", () => {
    expect(toJobView({ ...job, status: "error", step: "Начинаем", error: "Ой" })).toMatchObject({
      step: null,
      error: { code: "internal" },
    })
  })
})
