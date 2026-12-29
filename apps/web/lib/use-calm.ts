"use client"

import { useSyncExternalStore } from "react"

const QUERY = "(prefers-reduced-motion: reduce)"

const subscribe = (notify: () => void) => {
  const media = matchMedia(QUERY)
  media.addEventListener("change", notify)

  return () => media.removeEventListener("change", notify)
}

export const useCalm = () =>
  useSyncExternalStore(
    subscribe,
    () => matchMedia(QUERY).matches,
    () => false
  )
