import type { RecapData } from "@recap/shared"

import { MIN_STREAK } from "@/config/cards"
import { isDrawable } from "../cards/text"
import type { I18n, MessageKey } from "./messages"

export type CardKind = "cover" | "views" | "reactions" | "post" | "month" | "streak" | "topics" | "persona" | "summary"
export type Recap = { username: string; year: number; title: string; data: RecapData }

export const cardKinds = ({ topReactions, topPosts, activity, ai, type }: RecapData): CardKind[] => {
  const kinds: (CardKind | false)[] = [
    "cover",
    "views",
    topReactions.length > 0 && "reactions",
    topPosts.byViews !== null && "post",
    "month",
    activity.longestStreak.days >= MIN_STREAK && "streak",
    ai != null && ai.topics.every(topic => isDrawable(topic.name)) && "topics",
    type != null && "persona",
    "summary",
  ]

  return kinds.filter(kind => kind !== false)
}

const hash = (text: string): number => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7)

type Typed = Pick<Recap, "username" | "year"> & { data: Pick<RecapData, "type"> }

export const adminType = ({ t }: I18n, { username, year, data: { type } }: Typed) => {
  if (!type) return null

  const names = t(`types.${type.id}.names`).split("|")

  return {
    name: names[hash(`${username}/${year}`) % names.length]!,
    line: t(`types.${type.id}.line`, type.count === undefined ? {} : { count: type.count }),
  }
}

export const monthName = ({ t }: I18n, month: number): string => {
  const name = t(`months.${month}` as MessageKey)
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export const cardAlt = (i18n: I18n, recap: Recap, kind: CardKind): string => {
  const { title, year, data } = recap
  const { t, number } = i18n

  const { totals, topReactions, topPosts, activity, monthly, ai } = data
  const totalsText = `${t("cards.posts")}: ${number(totals.posts)}. ${t("cards.views")}: ${number(totals.views)}`
  switch (kind) {
    case "cover":
      return `${t("cards.coverLabel")} ${year}: ${title}`
    case "views":
      return `${totalsText}. ${t("cards.avgViews")}: ${number(totals.avgViews)}`
    case "reactions":
      return `${t("cards.reactionLabel")}: ${topReactions.map(r => `${r.emoji} ${number(r.count)}`).join(", ")}`
    case "post": {
      const post = topPosts.byViews
      if (!post) return t("cards.postLabel")

      const text = post.preview || t(`media.${post.mediaType}`)

      return `${t("cards.postLabel")}: ${text}. ${t("cards.postViews", { count: post.views })}`
    }
    case "month":
      return `${t("cards.monthLabel")}: ${monthName(i18n, activity.topMonth)}. ${t("cards.monthPosts", { count: monthly[activity.topMonth - 1]!.posts })}`
    case "streak":
      return `${t("cards.streakLabel")}: ${number(activity.longestStreak.days)}`
    case "topics":
      return `${t("cards.topicsLabel")}: ${ai?.topics.map(topic => `${topic.name} ${topic.percent}%`).join(", ")}`
    case "persona": {
      const type = adminType(i18n, recap)
      return `${t("cards.personaLabel")}: ${type?.name}. ${type?.line}`
    }
    case "summary":
      return `${t("cards.summaryLabel")}. ${totalsText}`
  }
}

export const exampleRecap = (year: number): Recap => {
  const post = {
    date: `${year}-10-14T16:20:00.000Z`,
    forwards: 0,
    reactions: 0,
    replies: null,
    mediaType: "photo" as const,
  }

  return {
    username: "kava_z_kotom",
    year,
    title: "Кава з котом",
    data: {
      version: 1,
      totals: { posts: 612, views: 4_873_200, avgViews: 7963 },
      topReactions: [
        ["😻", 18_420],
        ["🔥", 12_306],
        ["🥰", 8911],
        ["😂", 7450],
        ["🎉", 5208],
        ["👏", 3190],
        ["🤩", 2874],
        ["😱", 1702],
        ["💘", 1244],
        ["🦄", 980],
        ["🍾", 611],
        ["🤯", 402],
      ].map(([emoji, count]) => ({ emoji: String(emoji), count: Number(count) })),
      topPosts: {
        byViews: {
          ...post,
          id: 1,
          views: 64_210,
          preview: "Кіт навчився вмикати кавоварку. Кави поки немає, але гордості повна кухня ☕🐈",
        },
        byReactions: null,
        byForwards: null,
        byReplies: null,
      },
      activity: {
        topMonth: 10,
        topWeekday: 2,
        topHour: 9,
        longestStreak: { days: 47, from: `${year}-09-01`, to: `${year}-10-17` },
      },
      mediaShare: [],
      monthly: [
        38,
        41,
        52,
        47,
        60,
        33,
        21,
        36,
        71,
        89,
        66,
        58,
      ].map((posts, i) => ({ month: i + 1, posts, views: posts * 7900 })),
      type: { id: "office" },
      ai: {
        v: 9,
        texts: 574,
        topics: [
          { name: "Витівки кота", percent: 38 },
          { name: "Кава й рецепти", percent: 27 },
          { name: "Робочі будні", percent: 17 },
          { name: "Книжки", percent: 11 },
          { name: "Подорожі", percent: 7 },
        ],
      },
    },
  }
}
