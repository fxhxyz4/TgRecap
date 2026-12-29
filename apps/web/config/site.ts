const NAME = "TgRecap"
const TELEGRAM = "https://t.me"

export const SITE = {
  name: NAME,
  title: `${NAME} | підсумки року Telegram-каналу`,
  titleTemplate: `%s | ${NAME}`,
  description:
    "Введи @username публічного каналу й отримай підсумки року: пости, перегляди, улюблені реакції та найкращі пости.",
  tagline: "Підсумки року для публічного Telegram-каналу",
  lang: "uk",
  ogLocale: "uk_UA",
  ogLocaleAlternate: "en_GB",
} as const

export const COLORS = {
  ink: "#121114",
  paper: "#f8f2ec",
  logo: [
    "#5b5262",
    "#a884ff",
    "#ffd36b",
    "#a884ff",
    "#ff5a3c",
    "#a884ff",
    "#ffd36b",
    "#a884ff",
    "#ff5a3c",
  ],
} as const

export const BACKGROUND = "/aura-dark.webp"

export const TELEGRAM_WIDGET = { script: "https://telegram.org/js/telegram-widget.js?22", minWidth: 320 } as const

export const PATHS = {
  home: "/",
  channels: "/channels",
  recap: (username: string, year: number) => `/r/${username}/${year}`,
  preview: (username: string, year: number, version: string) => `/r/${username}/${year}/og.jpg?v=${version}`,
  cards: (username: string, year: number) => `/api/card/${username}/${year}`,
  avatar: (username: string, version: string) => `/api/avatar/${username}?v=${version}`,
  job: (id: string) => `/api/job/${id}`,
  createRecap: "/api/recap",
  view: "/api/view",
} as const

export const telegramUrl = (username: string, postId?: number) =>
  postId === undefined ? `${TELEGRAM}/${username}` : `${TELEGRAM}/${username}/${postId}`
