import { z } from "zod"

import { localTimeIn } from "./time"
import type { RawPost } from "./metrics"

export const RARE_TYPES = [
  "clown",
  "ragebaiter",
  "aunt",
  "grandpa",
  "alt",
  "skuf",
  "schoolkid",
  "sigma",
  "hype",
] as const
export const COMMON_TYPES = [
  "bench",
  "boomer",
  "stuffy",
  "memelord",
  "nerd",
  "office",
  "flooder",
  "normis",
] as const

export const ADMIN_TYPES = [...RARE_TYPES, ...COMMON_TYPES] as const
export type AdminTypeId = (typeof ADMIN_TYPES)[number]

export const adminTypeSchema = z.object({
  id: z.enum(ADMIN_TYPES),
  count: z.number().int().nonnegative().optional(),
})
export type AdminType = z.infer<typeof adminTypeSchema>

export const CONTENT_TYPES = [
  "memelord",
  "nerd",
  "bench",
  "skuf",
  "aunt",
  "alt",
  "boomer",
  "normis",
] as const

const DAY_MS = 86_400_000

const MIN_SUBSCRIBERS = 100
const MIN_SPAN_DAYS = 14

const MIN_REACTIONS = 20
const MIN_TOP_FORWARDS = 50

const MIN_FORWARDS_SHARE = 0.05
const MOURNING_TEXTS = 0.1

const MIN_LETTERS = 20
const MOURNING_SHARE = 0.15

const MOURNING_BEYOND_HEARTS = 0.05
const MAX_SCORE = 2

const DARK = /[🖤🥀🕸🕷🦇🌑⛓]/u
const FLOWERS = /[🌹💐🌷🌸🌺]/u

const EMOJI = /\p{Extended_Pictographic}/u
const BRACKETS = /\){2,}/

const SKUF =
  /(?<!\p{L})(пив[оакцнч]|танк[иіао]?(?!\p{L})|танчик|рибал|рыбал|гараж|футбол|матч|шашлик|шашлык|машин|авто(?!\p{L})|самогон)/iu
const GOSSIP =
  /(?<!\p{L})(блог[еі]р|блоггер|тіктокер|тиктокер|стр[иі]мер|скандал|хейт|драм[аиіуы](?!\p{L})|розійшли|расстал|посвар|поссор|посра[вл]|срач|кр[иі]нжов|зашквар)/iu

const KNOWLEDGE =
  /(?<!\p{L})(гайд|інструмент|инструмент|інструкц|инструкц|туторіал|туториал|алгоритм|розбір|разбор|бібліотек|библиотек|дослідженн|исследован|функці|функци|теорем|формул|код[уаі]?(?!\p{L})|github|python|javascript|linux|osint|к[іи]бер|вразлив|уязвим|хакер|шкідлив|exploit|malware|ransomware|vulnerab|payload|нейромереж|нейросет|програм|theorem|library|tutorial|guide|function)/iu
const GREETING =
  /(?<!\p{L})(доброго ранку|добрий ранок|добрим ранком|на добраніч|доброе утро|с добрым утром|спокойной ночи|доброй ночи|тихої ночі|зі святом|зі святами|с праздник|вітаємо з|вітаю з|з новим роком|с новым годом|good morning|good night|happy birthday)/iu

const MOURNING =
  /(?<!\p{L})(загину|загибл|погиб|вічна пам|вечная память|похорон|поховал|співчутт|соболезнован|r\.?i\.?p)/iu
const OLD_SMILEYS = /[:;=]-?[)(D](?!\p{L})|(?<!\p{L})[xх]D+(?!\p{L})|\^_+\^/u

const DOTS = /\.{2,}|…/
const NOSTALGIA =
  /(?<!\p{L})(аськ|асьц|icq|в[іи]намп|winamp|касет|кассет|дискет|ностальг|нульов|нулевы|олдскул|тамагоч|одноклас|превед|2007|були часи|были времена|в наш[іе] час|в наше время|раніше було|раньше было)/iu

const SHOUTING = /!{3,}/
const SLANG = /(?<!\p{L})(кр[іи]нж|рофл|[іи]мба|жиза|лол|ч[іи]л|вайб|ск[іи]б[іи]д[іи]|[ао]хах|бебік|училк|уроки)/iu

const lettersOf = (text: string): string => text.replace(/\P{L}/gu, "")
const isShouting = (text: string): boolean => {
  const letters = lettersOf(text)
  if (SHOUTING.test(text)) return true
  return letters.length >= MIN_LETTERS && (text.match(/\p{Lu}/gu)?.length ?? 0) / letters.length > 0.6
}

const hasLooseBrackets = (text: string): boolean =>
  BRACKETS.test(text) && text.split(")").length - text.split("(").length >= 2
const isLowerCase = (text: string): boolean => /\p{L}/u.test(text) && !/\p{Lu}/u.test(text)

const shareOf = <T>(items: T[], match: (item: T) => boolean): number =>
  items.length === 0 ? 0 : items.filter(match).length / items.length

const sumOf = <T>(items: T[], value: (item: T) => number): number => items.reduce((sum, item) => sum + value(item), 0)

type Input = { posts: RawPost[]; subscribers: number | null; timeZone: string }
type Rule = { score: number; count?: number }

const measure = ({ posts, subscribers, timeZone }: Input) => {
  const local = posts.map(({ date }) => date).map(localTimeIn(timeZone))
  const texts = posts.map(({ text }) => text.trim()).filter(text => text !== "")

  const times = posts.map(({ date }) => date.getTime())
  const spanDays = Math.max(
    MIN_SPAN_DAYS,
    (times.reduce((a, b) => Math.max(a, b)) - times.reduce((a, b) => Math.min(a, b))) / DAY_MS + 1
  )

  const reactions = posts.flatMap(post => post.reactions)
  const reactionCount = sumOf(reactions, ({ count }) => count)

  const reacted = (...emoji: string[]) =>
    sumOf(reactions, ({ emoji: own, count }) => (own !== null && emoji.includes(own.replace("\uFE0F", "")) ? count : 0))
  const reactedShare = (...emoji: string[]) => (reactionCount < MIN_REACTIONS ? 0 : reacted(...emoji) / reactionCount)

  const views = sumOf(posts, post => post.views)
  const inMonths = (...months: number[]) => local.filter(({ month }) => months.includes(month)).length

  return {
    perDay: posts.length / spanDays,
    reach: subscribers ? views / posts.length / subscribers : 0,
    topForwards: posts.reduce((max, { forwards }) => Math.max(max, forwards), 0),
    comments: views === 0 ? 0 : sumOf(posts, ({ replies }) => replies ?? 0) / views,
    reacted,
    reactedShare,
    office: shareOf(local, ({ weekday, hour }) => weekday <= 5 && hour >= 9 && hour < 18),
    night: shareOf(local, ({ hour }) => hour >= 22 || hour < 5),
    afterSchool: shareOf(local, ({ hour }) => hour >= 15),
    summer: inMonths(7, 8),
    autumn: inMonths(9, 10),
    photos: shareOf(posts, ({ mediaType }) => mediaType === "photo"),
    visual: shareOf(posts, ({ mediaType }) =>
      [
        "photo",
        "video",
        "gif",
      ].includes(mediaType)
    ),
    wordy: shareOf(posts, ({ text }) => text.trim().length > 40),
    length: Math.round(sumOf(texts, text => text.length) / Math.max(1, texts.length)),
    inTexts: (match: (text: string) => boolean) => shareOf(texts, match),
  }
}

export type AdminTypeGuess = { mourning: boolean; sure: boolean; options: AdminType[]; best: AdminType | null }

export const guessAdminType = (input: Input): AdminTypeGuess => {
  if (input.posts.length === 0) return { mourning: false, sure: false, options: [], best: null }

  const m = measure(input)
  const has = (pattern: RegExp) => m.inTexts(text => pattern.test(text))

  const sad = m.reactedShare("😢", "💔", "🕊", "🕯") >= MOURNING_SHARE
  const mourning = sad && m.reactedShare("😢", "🕊", "🕯") >= MOURNING_BEYOND_HEARTS

  const altSigns = [
    m.reactedShare("🖤", "🥀", "🕸", "🕷", "🦇", "🌑") >= 0.05 || has(DARK) >= 0.05,
    m.inTexts(isLowerCase) >= 0.4,
    m.night >= 0.22,
  ].filter(Boolean).length

  const oldSigns = [
    m.inTexts(hasLooseBrackets) >= 0.04,
    has(OLD_SMILEYS) >= 0.03,
    has(DOTS) >= 0.1,
    has(NOSTALGIA) >= 0.03,
  ].filter(Boolean).length

  const laughing = m.reactedShare("😁", "🤣", "😂", "😆")
  const summerDrop = m.summer / Math.max(1, m.autumn)

  const isSchoolkid = m.summer >= 20 && m.autumn > 0 && m.afterSchool >= 0.5 && has(SLANG) >= 0.02
  const isBig = (input.subscribers ?? 0) >= MIN_SUBSCRIBERS

  const isSpread = m.topForwards >= Math.max(MIN_TOP_FORWARDS, (input.subscribers ?? 0) * MIN_FORWARDS_SHARE)

  const rules: Record<Exclude<AdminTypeId, "normis">, Rule> = {
    clown: { score: m.reactedShare("🤡") / 0.12, count: m.reacted("🤡") },
    ragebaiter: { score: Math.min(m.reactedShare("👎", "💩") / 0.08, m.comments / 0.005) },
    aunt: { score: Math.max(has(GREETING) / 0.08, has(FLOWERS) / 0.1) },
    grandpa: { score: m.inTexts(isShouting) / 0.1 },
    alt: { score: m.photos >= 0.7 && m.wordy <= 0.2 && altSigns >= 2 ? MAX_SCORE : 0 },
    skuf: { score: has(SKUF) / 0.2 },
    schoolkid: { score: isSchoolkid ? summerDrop / 2.5 : 0 },
    sigma: { score: isBig && m.perDay <= 0.6 ? m.reach : 0 },
    hype: { score: isBig && m.perDay > 0.6 && isSpread ? m.reach / 0.85 : 0, count: m.topForwards },
    bench: { score: has(GOSSIP) / 0.12 },
    boomer: { score: has(EMOJI) <= 0.35 ? oldSigns / 2 : 0 },
    stuffy: { score: Math.min(m.length / 600, 1), count: m.length },
    memelord: { score: m.visual >= 0.5 && m.length <= 300 ? laughing / 0.45 : 0 },
    nerd: { score: has(KNOWLEDGE) / 0.3 },
    office: { score: m.office / 0.65 },
    flooder: { score: m.perDay / 10, count: Math.round(m.perDay) },
  }

  const passed = (ids: readonly AdminTypeId[]): AdminType[] =>
    ids
      .flatMap(id => (id === "normis" ? [] : [{ id, ...rules[id] }]))
      .filter(({ score }) => score >= 1)
      .sort((a, b) => Math.min(b.score, MAX_SCORE) - Math.min(a.score, MAX_SCORE))
      .map(({ id, count }) => ({ id, ...(count !== undefined && { count }) }))
  const rare = passed(RARE_TYPES)

  const common = passed(COMMON_TYPES)
  const flooder = common.filter(({ id }) => id === "flooder")

  const isMemeFlood = rules.memelord.score >= 1 && rules.memelord.score > rules.flooder.score
  const leaders = flooder.length > 0 && isMemeFlood ? common.filter(({ id }) => id === "memelord") : flooder

  const options = [
    ...rare,
    ...leaders,
    ...common.filter(option => !leaders.includes(option)),
  ]
  const best = sad || has(MOURNING) >= MOURNING_TEXTS ? null : (options[0] ?? { id: "normis" as const })
  return { mourning, sure: rare.length + leaders.length > 0, options, best }
}
