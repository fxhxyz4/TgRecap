"use client"

import { useRouter } from "next/navigation"
import { startTransition } from "react"

import { useI18n } from "@/lib/i18n"

const ErrorPage = ({ reset }: { reset: () => void }) => {
  const { t } = useI18n()
  const router = useRouter()

  return (
    <div className='mx-auto max-w-6xl px-5 py-24 text-center'>
      <h1 className='font-display text-3xl font-semibold tracking-tight'>{t("crash.title")}</h1>
      <p className='mx-auto mt-4 max-w-[46ch] text-lg text-balance text-muted select-text'>{t("crash.text")}</p>
      <button
        type='button'
        onClick={() => {
          startTransition(() => {
            router.refresh()
            reset()
          })
        }}
        className='mt-8 inline-flex h-14 items-center rounded-full bg-cta px-8 text-lg font-semibold text-on-cta'
      >
        {t("crash.retry")}
      </button>
    </div>
  )
}

export default ErrorPage
