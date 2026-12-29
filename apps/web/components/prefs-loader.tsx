"use client"

import { useLayoutEffect } from "react"

import { localePref, themePref } from "@/lib/prefs"
import { prefsScript } from "@/lib/prefs-script"

export const PrefsLoader = () => {
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = themePref.get()
    document.documentElement.lang = localePref.get()
  }, [])

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: prefsScript }}
    />
  )
}
