import { localTimeIn } from "@recap/shared"
import type { RawPost } from "@recap/shared"

import { SAMPLE } from "../config"

export type SamplePost = { month: number; text: string }

export type Sample = {
  posts: SamplePost[]
  textsByMonth: Map<number, number>
  total: number
}

const cleanLines = (text: string): string[] =>
  text
    .replace(/https?:\/\/\S+|\bt\.me\/\S+/gi, "")
    .replace(/[\w.+-]{1,64}@[\w-]{1,63}\.[\w.]+/g, "")
    .replace(/\+?\d[\d\s()-]{8,}\d/g, "")
    .split("\n")
    .map(line => line.replace(/\s+/g, " ").trim())
    .filter(line => line !== "")

const cut = (lines: string[]): string => [...lines.join(" ")].slice(0, SAMPLE.maxChars).join("")

export const cleanPosts = (texts: string[]): string[] => {
  const posts = texts.map(cleanLines)
  const repeats = new Map<string, number>()
  for (const line of posts.flatMap(lines => [...new Set(lines)])) repeats.set(line, (repeats.get(line) ?? 0) + 1)

  const limit = Math.max(SAMPLE.minRepeats, posts.length * SAMPLE.repeatShare)

  return posts.map(lines => cut(lines.filter(line => repeats.get(line)! < limit)))
}

const spread = <T>(items: T[], count: number): T[] =>
  count >= items.length
    ? items
    : Array.from({ length: count }, (_, i) => items[Math.floor(((i + 0.5) * items.length) / count)]!)

export const sampleTexts = (posts: RawPost[], timeZone: string): Sample | null => {
  const localTime = localTimeIn(timeZone)
  const sorted = posts.toSorted((a, b) => a.id - b.id)

  const months = new Map<number, Sample["posts"]>()
  cleanPosts(sorted.map(post => post.text)).forEach((text, i) => {
    if (text.length < SAMPLE.minChars) return

    const { month } = localTime(sorted[i]!.date)
    months.set(month, [...(months.get(month) ?? []), { month, text }])
  })

  let left = SAMPLE.maxPosts
  const groups = [...months.values()].sort((a, b) => a.length - b.length)

  const picked = groups
    .flatMap((group, i) => {
      const part = spread(group, Math.floor(left / (groups.length - i)))
      left -= part.length

      return part
    })
    .sort((a, b) => a.month - b.month)

  const chars = picked.reduce((sum, { text }) => sum + text.length, 0)
  if (picked.length < SAMPLE.minPosts || chars < SAMPLE.minTotal) return null

  return {
    posts: picked,
    textsByMonth: new Map([...months].map(([month, group]) => [month, group.length])),
    total: posts.length,
  }
}

export const findLanguage = (posts: SamplePost[]): string | null => {
  const count = (text: string, letters: RegExp) => text.match(letters)?.length ?? 0

  let ukrainian = 0
  let russian = 0
  for (const { text } of posts) {
    const balance = count(text, /[іїєґ]/gi) - count(text, /[ыэъё]/gi)
    if (balance > 0) ukrainian += 1
    if (balance < 0) russian += 1
  }

  if ((ukrainian + russian) * 3 < posts.length) return null

  return ukrainian >= russian ? "Ukrainian" : "Russian"
}
