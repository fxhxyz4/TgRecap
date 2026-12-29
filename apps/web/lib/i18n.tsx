"use client"

import { createContext, useContext, useLayoutEffect, useMemo, useSyncExternalStore } from "react"
import type { ReactNode } from "react"

import { createI18n } from "./messages"
import { localePref } from "./prefs"

const I18nContext = createContext(createI18n("uk"))
export const useI18n = () => useContext(I18nContext)

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const locale = useSyncExternalStore(localePref.subscribe, localePref.get, localePref.getServer)
  const value = useMemo(() => createI18n(locale), [locale])

  useLayoutEffect(() => {
    if (document.documentElement.lang === locale) delete document.documentElement.dataset.pending
  }, [locale])

  return <I18nContext value={value}>{children}</I18nContext>
}
