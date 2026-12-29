import { SYMBOLS } from "./symbols"

const UNSUPPORTED = new RegExp(
  String.raw`[^\p{Script=Latin}\p{Script=Cyrillic}\p{Nd}\p{P}\p{Zs}\p{Sc}+=<>|~^№°\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f\u20e3${SYMBOLS}]`,
  "gu"
)

export const cleanText = (text: string): string => {
  return text.normalize("NFKC").replace(UNSUPPORTED, "").replace(/\s+/g, " ").trim()
}

export const wholeWords = (text: string): string => text.replace(/[\s\p{P}]+\S*…$/u, "…")

export const isDrawable = (text: string): boolean => cleanText(text).length >= Math.ceil(text.length * 0.8)

export const cardTitle = (title: string, username: string): string => {
  const clean = cleanText(title)
  return clean.length >= Math.ceil(title.length / 2) ? clean : `@${username}`
}

const GLYPHS: [number, string][] = [
  [0.35, " \u00a0ijlії.,'’:;!|"],
  [0.5, "IІЇ-1_()"],
  [0.65, "frtгґ"],
  [0.8, "abcdeghknopqsuvxyzEFJLPTZабвеєзийклнопрстухчсьэяГЕРТЬ2357"],
  [1.15, "NOQVмыюИЛОЦД@"],
  [1.3, "mwMжшщфМФЮЫ"],
  [1.5, "WЖШЩ"],
]

const WIDTH = new Map(GLYPHS.flatMap(([width, chars]) => [...chars].map(char => [char, width] as const)))

const GAP = 0.35
const wordWidth = (word: string) => [...word].reduce((sum, char) => sum + (WIDTH.get(char) ?? 0.95), 0)

export const fitBlock = (
  text: string,
  box: { width: number; height: number; max: number; min: number; lineHeight: number }
) => {
  const words = text.split(" ").map(wordWidth)
  for (let size = box.max; ; size -= 2) {
    const limit = box.width / size

    let lines = 1
    let used = 0
    for (const word of words) {
      if (used > 0 && used + GAP + word > limit) {
        lines += 1
        used = 0
      }

      used += (used > 0 ? GAP : 0) + word

      while (used > limit) {
        lines += 1
        used -= limit
      }
    }

    const maxLines = Math.floor(box.height / (size * box.lineHeight))
    const broken = words.some(word => word > limit)
    if ((lines <= maxLines && !broken) || size <= box.min) return { size, maxLines, lines: Math.min(lines, maxLines) }
  }
}

export const fitSize = (text: string, width: number, max: number, floor = 0.35): number => {
  const words = text.split(" ").map(wordWidth)
  return Math.floor(Math.min(max, Math.max(width / Math.max(...words, 0.5), max * floor)))
}
