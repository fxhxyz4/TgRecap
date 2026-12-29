"use client"

import { MotionConfig } from "motion/react"
import type { ReactNode } from "react"

import { I18nProvider } from "@/lib/i18n"

export const Providers = ({ children }: { children: ReactNode }) => {
  return (
    <MotionConfig reducedMotion='user'>
      <I18nProvider>{children}</I18nProvider>
    </MotionConfig>
  )
}
