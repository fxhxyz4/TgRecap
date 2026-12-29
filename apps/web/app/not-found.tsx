"use client"

import Link from "next/link"

import { PATHS } from "@/config/site"
import { useI18n } from "@/lib/i18n"

const NotFound = () => {
  const { t } = useI18n()
  return (
    <div className='mx-auto max-w-6xl px-5 py-24 text-center'>
      <h1 className='font-display text-3xl font-semibold tracking-tight'>{t("notFound.title")}</h1>
      <p className='mx-auto mt-4 max-w-[46ch] text-lg text-balance text-muted select-text'>{t("notFound.text")}</p>
      <Link
        href={PATHS.home}
        className='mt-8 inline-flex h-14 items-center rounded-full bg-cta px-8 text-lg font-semibold text-on-cta'
      >
        {t("notFound.home")}
      </Link>
    </div>
  )
}

export default NotFound
