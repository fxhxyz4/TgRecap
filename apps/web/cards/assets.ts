import { readFile } from "node:fs/promises"
import { join } from "node:path"
import type { Font } from "satori"

const ASSETS = join(process.cwd(), "assets")
const EMOJI = join(process.cwd(), "node_modules/@twemoji/svg")

const SUBSETS = [
  "latin",
  "cyrillic",
  "latin-ext",
  "cyrillic-ext",
] as const

const FALLBACK = [
  "noto-greek",
  "noto-symbols",
  "noto-symbols2",
  "noto-math",
]

const cache = new Map<string, Promise<string | null>>()

const dataUri = (path: string, type: string): Promise<string | null> => {
  let entry = cache.get(path)
  if (!entry) {
    entry = readFile(path).then(
      file => `data:${type};base64,${file.toString("base64")}`,
      () => null
    )

    cache.set(path, entry)
  }

  return entry
}

export const background = (name: string) => dataUri(join(ASSETS, "bg", `${name}.jpg`), "image/jpeg")

export const emojiImage = (emoji: string): Promise<string | null> => {
  const plain = emoji.includes("\u200d") ? emoji : emoji.replaceAll("\ufe0f", "")
  const name = [...plain].map(char => char.codePointAt(0)!.toString(16)).join("-")

  return dataUri(join(EMOJI, `${name}.svg`), "image/svg+xml")
}

const family = (name: string) => [...SUBSETS.map(subset => `${name}-${subset}`), ...FALLBACK].join(", ")
export const DISPLAY = family("unbounded")

export const BODY = family("onest")

let fonts: Promise<Font[]> | null = null

export const loadFonts = (): Promise<Font[]> => {
  const files = SUBSETS.flatMap(subset => [
    { font: "unbounded", subset, weight: 600 as const },
    { font: "unbounded", subset, weight: 800 as const },
    { font: "onest", subset, weight: 500 as const },
    { font: "onest", subset, weight: 700 as const },
  ])

  const load = async (name: string, file: string, weight: Font["weight"]): Promise<Font> => ({
    name,
    weight,
    style: "normal",
    data: await readFile(join(ASSETS, "fonts", `${file}.woff`)),
  })

  fonts ??= Promise.all([
    ...files.map(({ font, subset, weight }) => load(`${font}-${subset}`, `${font}-${subset}-${weight}-normal`, weight)),
    ...FALLBACK.map(name => load(name, name, 700)),
  ])

  return fonts
}
