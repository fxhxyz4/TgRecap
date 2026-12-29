"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import { usernameSchema } from "@recap/shared"
import { motion } from "motion/react"
import type { ChannelRow } from "@/lib/channels"

import { PATHS } from "@/config/site"
import { QUERY_MAX_LENGTH, SEARCH_DEBOUNCE_MS } from "@/config/ui"
import { adminType } from "@/lib/cards"
import { useI18n } from "@/lib/i18n"

const address = (query: string, limit?: number) => {
  const params = new URLSearchParams({ ...(query && { q: query }), ...(limit && { limit: String(limit) }) })
  return params.size > 0 ? `${PATHS.channels}?${params}` : PATHS.channels
}

const Channel = ({ channel, index }: { channel: ChannelRow; index: number }) => {
  const i18n = useI18n()
  const { t, compact } = i18n

  const { username, title, years, emoji, avatar, type } = channel
  const persona = adminType(i18n, { username, year: years[0]!, data: { type } })?.name

  return (
    <motion.li
      initial={{ y: 16 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 24, delay: Math.min(index, 10) * 0.03 }}
      className='group relative flex items-center gap-4 rounded-[2rem] bg-surface/80 p-4 pr-6 transition-colors hover:bg-surface sm:gap-5'
    >
      <span
        aria-hidden
        className='grid size-14 shrink-0 place-items-center rounded-full bg-[url(/heat.webp)] bg-size-[400%_300%] font-display text-2xl font-semibold text-[#121114] transition-[scale] duration-200 group-hover:scale-110'
        style={{ backgroundPosition: `${(username.charCodeAt(0) * 37) % 100}% ${(username.length * 23) % 100}%` }}
      >
        {avatar ? (
          <img
            src={`${avatar}&size=small`}
            alt=''
            width={56}
            height={56}
            loading='lazy'
            draggable={false}
            className='size-full rounded-full object-cover'
          />
        ) : (
          (emoji ?? [...title][0]?.toUpperCase())
        )}
      </span>
      <div className='min-w-0 flex-1'>
        <Link
          href={PATHS.recap(username, years[0]!)}
          className='block truncate text-lg font-semibold after:absolute after:inset-0 after:rounded-[2rem]'
        >
          {title}
        </Link>
        <p className='truncate text-sm text-muted'>
          @{username}
          {persona && ` · ${persona}`}
        </p>
      </div>
      <div className='hidden text-right text-sm text-muted sm:block'>
        <p>{t("channels.posts", { count: channel.posts })}</p>
        <p>{t("channels.views", { count: compact(channel.views) })}</p>
      </div>
      <div className='relative z-10 flex flex-col gap-1.5 sm:flex-row'>
        {years.slice(0, 3).map(year => (
          <Link
            key={year}
            href={PATHS.recap(username, year)}
            aria-label={`${title}, ${year}`}
            className='rounded-full border border-line px-3 py-1.5 text-sm font-semibold tabular-nums transition-colors hover:border-ink'
          >
            {year}
          </Link>
        ))}
      </div>
    </motion.li>
  )
}

type Props = { total: number; found: number; rows: ChannelRow[]; query: string; nextLimit: number | null }

export const ChannelsView = ({ total, found, rows, query, nextLimit }: Props) => {
  const { t } = useI18n()

  const router = useRouter()
  const [text, setText] = useState(query)

  const [pending, startTransition] = useTransition()
  const sent = useRef(query)

  useEffect(() => {
    if (text === sent.current) return

    const timer = setTimeout(() => {
      sent.current = text
      startTransition(() => router.replace(address(text.trim()), { scroll: false }))
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [text, router])

  useEffect(() => {
    if (query === sent.current.trim()) return

    sent.current = query
    setText(query)
  }, [query])

  const candidate = usernameSchema.safeParse(query)

  return (
    <div className='mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16'>
      <div className='text-center'>
        <h1 className='animate-lift font-display text-3xl font-semibold tracking-tight text-balance sm:text-5xl'>
          {t("channels.title")}
        </h1>
        {total > 0 && (
          <p className='mt-4 animate-lift text-lg text-muted [animation-delay:80ms]'>
            {t("channels.count", { count: total })}
          </p>
        )}
      </div>

      {total > 0 && (
        <form
          role='search'
          action={PATHS.channels}
          onSubmit={event => event.preventDefault()}
          className='mt-8'
        >
          <input
            type='search'
            name='q'
            value={text}
            onChange={event => setText(event.target.value)}
            placeholder={t("channels.search")}
            aria-label={t("channels.search")}
            autoCapitalize='none'
            autoCorrect='off'
            spellCheck={false}
            maxLength={QUERY_MAX_LENGTH}
            className='h-16 w-full rounded-full border border-line bg-surface/90 px-7 text-lg outline-none placeholder:text-muted focus:border-ink'
          />
        </form>
      )}

      <p
        role='status'
        className='sr-only'
      >
        {query && !pending && t("channels.found", { count: found })}
      </p>
      <div
        aria-busy={pending}
        className={`mt-6 transition-opacity ${pending ? "opacity-60" : ""}`}
      >
        {rows.length > 0 ? (
          <ul className='grid grid-cols-1 gap-3'>
            {rows.map((channel, i) => (
              <Channel
                key={channel.username}
                channel={channel}
                index={i}
              />
            ))}
          </ul>
        ) : (
          <div className='py-14 text-center'>
            <p className='font-display text-xl font-semibold wrap-anywhere'>
              {query ? t("channels.empty", { q: query }) : t("channels.none")}
            </p>
            <p className='mt-3 text-muted'>{t(query ? "channels.emptyText" : "channels.noneText")}</p>
            <Link
              href={candidate.success ? `${PATHS.home}?channel=${candidate.data}` : PATHS.home}
              className='mt-7 inline-flex h-14 items-center rounded-full bg-cta px-8 text-lg font-semibold text-on-cta transition-opacity hover:opacity-90'
            >
              {t("channels.build")}
            </Link>
          </div>
        )}
        {nextLimit !== null && (
          <div className='mt-8 text-center'>
            <Link
              href={address(query, nextLimit)}
              scroll={false}
              className='inline-flex h-12 items-center rounded-full border border-line px-7 font-semibold transition-colors hover:border-ink'
            >
              {t("channels.more")}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
