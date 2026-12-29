import { ERROR_CODES, mediaTypeSchema, STEP_CODES } from "@recap/shared"
import { expect, it } from "vitest"

import en from "./en.json"
import uk from "./uk.json"

const flatten = (value: object, prefix = ""): [string, string][] =>
  Object.entries(value).flatMap(([key, v]) =>
    typeof v === "string" ? [[prefix + key, v] as [string, string]] : flatten(v, `${prefix}${key}.`)
  )

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()

it("uk and en have the same keys and placeholders", () => {
  const shape = (dict: object) => Object.fromEntries(flatten(dict).map(([k, v]) => [k, placeholders(v)]))
  expect(shape(en)).toEqual(shape(uk))
})

it("has no empty strings or Russian letters", () => {
  for (const [key, text] of [...flatten(uk), ...flatten(en)]) {
    expect(text.trim(), key).not.toBe("")
    expect(text, key).not.toMatch(/[ыэъё]/i)
  }
})

it("every server code is translated", () => {
  expect(Object.keys(uk.errors)).toEqual(expect.arrayContaining([...ERROR_CODES]))
  expect(Object.keys(uk.steps)).toEqual(expect.arrayContaining([...STEP_CODES]))
  expect(Object.keys(uk.media)).toEqual(expect.arrayContaining(mediaTypeSchema.options))
})
