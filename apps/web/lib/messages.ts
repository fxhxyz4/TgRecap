import type { ErrorNotice, NoticeParams, StepNotice } from "@recap/shared"

import en from "@/i18n/en.json"
import uk from "@/i18n/uk.json"
import type { Locale } from "./prefs"

type Dictionary = typeof uk
type Paths<T> = { [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}` }[keyof T & string]

export type MessageKey = Paths<Dictionary>
export type ErrorView = ErrorNotice | { code: "network"; params?: undefined }

const dictionaries: Record<Locale, Dictionary> = { uk, en }
const intlLocale: Record<Locale, string> = { uk: "uk-UA", en: "en-GB" }

export const createI18n = (locale: Locale) => {
  const numbers = new Intl.NumberFormat(intlLocale[locale])
  const compact = new Intl.NumberFormat(intlLocale[locale], { notation: "compact", maximumFractionDigits: 1 })

  const t = (key: MessageKey, params: NoticeParams = {}) => {
    const text = key
      .split(".")
      .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], dictionaries[locale])

    return String(text).replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = params[name]
      return typeof value === "number" ? numbers.format(value) : (value ?? match)
    })
  }

  return {
    locale,
    t,
    number: (value: number) => numbers.format(value),
    compact: (value: number) => compact.format(value),
    date: (iso: string, timeZone: string) =>
      new Intl.DateTimeFormat(intlLocale[locale], { day: "numeric", month: "long", timeZone }).format(new Date(iso)),
    error: (notice: ErrorView) => t(`errors.${notice.code}`, notice.params),
    step: (notice: StepNotice) => t(`steps.${notice.code}`, notice.params),
  }
}

export type I18n = ReturnType<typeof createI18n>
