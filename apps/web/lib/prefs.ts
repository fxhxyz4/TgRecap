"use client"

import { flushSync } from "react-dom"

export const THEMES = ["dark", "light"] as const
export const LOCALES = ["uk", "en"] as const

export type Theme = (typeof THEMES)[number]
export type Locale = (typeof LOCALES)[number]

const createPref = <T extends string>(key: string, values: readonly [T, ...T[]], apply: (value: T) => void) => {
  const listeners = new Set<() => void>()
  let current: T | undefined

  const read = (): T => {
    try {
      const stored = localStorage.getItem(key)
      return values.find(v => v === stored) ?? values[0]
    } catch {
      return values[0]
    }
  }

  const update = (value: T) => {
    current = value
    apply(value)
    listeners.forEach(notify => notify())
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) update(read())
  }

  return {
    get: () => (current ??= read()),
    getServer: () => values[0],
    set: (value: T) => {
      try {
        localStorage.setItem(key, value)
      } catch {}

      update(value)
    },
    subscribe: (notify: () => void) => {
      if (listeners.size === 0) window.addEventListener("storage", onStorage)
      listeners.add(notify)

      return () => {
        listeners.delete(notify)
        if (listeners.size === 0) window.removeEventListener("storage", onStorage)
      }
    },
  }
}

export const themePref = createPref("theme", THEMES, theme => {
  const root = document.documentElement
  root.dataset.switching = ""
  root.dataset.theme = theme
  void root.offsetHeight
  requestAnimationFrame(() => delete root.dataset.switching)
})

export const localePref = createPref("locale", LOCALES, locale => {
  document.documentElement.lang = locale
})

export const switchTheme = (theme: Theme, x: number, y: number) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
  if (calm || !("startViewTransition" in document)) return themePref.set(theme)

  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const transition = document.startViewTransition(() => flushSync(() => themePref.set(theme)))
  transition.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 320, easing: "ease-out", pseudoElement: "::view-transition-new(root)" }
      )
    )
    .catch(() => {})
}
