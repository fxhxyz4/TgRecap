"use client"

import Link from "next/link"
import { useRef, useSyncExternalStore } from "react"
import type { Recap } from "@/lib/cards"
import type { TopPost } from "@recap/shared"

import { PATHS, telegramUrl } from "@/config/site"
import { adminType } from "@/lib/cards"
import { useI18n } from "@/lib/i18n"
import { themePref } from "@/lib/prefs"
import { useView } from "@/lib/use-view"
import { CardDeck } from "./card-deck"
import { ExternalIcon } from "./icons"
import { TelegramPost } from "./telegram-post"

const TOP = [
  ["byViews", "views"],
  ["byReactions", "reactions"],
  ["byForwards", "forwards"],
  ["byReplies", "replies"],
] as const

type Props = { recap: Recap; subscribers: number | null; version: string; avatar: string | null; timeZone: string }

export const RecapView = ({ recap, subscribers, version, avatar, timeZone }: Props) => {
  const i18n = useI18n()
  const { t, number, date } = i18n

  const type = adminType(i18n, recap)

  useView(recap.username, recap.year)

  const stats = useRef<HTMLDivElement>(null)
  const showStats = () => requestAnimationFrame(() => stats.current?.scrollIntoView())

  const { username, year, title, data } = recap

  const theme = useSyncExternalStore(themePref.subscribe, themePref.get, themePref.getServer)
  const top = new Map<number, { post: TopPost; wins: { kind: (typeof TOP)[number][0]; count: number }[] }>()
  for (const [kind, counter] of TOP) {
    const post: TopPost | null = data.topPosts[kind]
    if (!post) continue

    const entry = top.get(post.id) ?? { post, wins: [] }
    entry.wins.push({ kind, count: post[counter] ?? 0 })
    top.set(post.id, entry)
  }

  return (
    <div>
      <section
        data-theme='dark'
        className='relative isolate h-svh min-h-[30rem] overflow-clip bg-bg pt-16 text-ink [--card-h:max(18rem,min(calc(100svh-10rem),calc((100vw-1.5rem)*16/9)))]'
      >
        <h1 className='sr-only'>{`${title}. ${t("recap.year", { year: String(year) })}`}</h1>
        <CardDeck
          recap={recap}
          source={PATHS.cards(username, year)}
          version={version}
          stage
          onEnd={showStats}
        />
      </section>

      <div
        ref={stats}
        className='mx-auto max-w-4xl -scroll-mt-16 px-5 pt-16 text-center sm:px-8'
      >
        {avatar && (
          <img
            src={avatar}
            alt=''
            width={96}
            height={96}
            loading='lazy'
            draggable={false}
            className='mx-auto mb-5 size-24 rounded-full object-cover'
          />
        )}
        <p className='text-accent-text'>{t("recap.year", { year: String(year) })}</p>
        <p className='mt-1 font-display text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-4xl'>
          {title}
        </p>
        <p className='mt-3 flex flex-wrap justify-center gap-x-2.5 text-muted'>
          <a
            href={telegramUrl(username)}
            target='_blank'
            rel='noreferrer'
            className='transition-colors hover:text-ink'
          >
            @{username}
          </a>
          {subscribers !== null && (
            <>
              <span aria-hidden>·</span>
              <span>{t("recap.subscribers", { count: subscribers })}</span>
            </>
          )}
        </p>
        {(data.ai || type) && (
          <>
            {type && (
              <p className='mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty select-text'>
                <b>{type.name}.</b> {type.line}
              </p>
            )}
            <p className='mt-4 text-sm text-muted'>{t("recap.aiNote")}</p>
          </>
        )}
      </div>

      {top.size > 0 && (
        <section className='mx-auto max-w-4xl px-5 py-12 sm:px-8'>
          <h2 className='text-center font-display text-xl font-semibold tracking-tight sm:text-2xl'>
            {t("top.title")}
          </h2>
          <ul className='mt-8 divide-y divide-line'>
            {[...top.values()].map(({ post, wins }) => (
              <li
                key={post.id}
                className='grid gap-x-8 gap-y-4 py-8 md:grid-cols-[15rem_1fr]'
              >
                <div className='flex flex-col gap-4'>
                  {wins.map(({ kind, count }) => (
                    <div key={kind}>
                      <p className='text-muted'>{t(`top.${kind}`)}</p>
                      <p className='font-display text-2xl font-semibold'>{number(count)}</p>
                    </div>
                  ))}
                </div>
                <div className='min-w-0'>
                  <TelegramPost
                    post={`${username}/${post.id}`}
                    dark={theme === "dark"}
                    title={t("top.widget", { username })}
                  >
                    <p className='leading-relaxed wrap-anywhere select-text'>
                      {post.preview || t(`media.${post.mediaType}`)}
                    </p>
                  </TelegramPost>
                  <p className='mt-2 flex flex-wrap items-center gap-x-2.5 text-sm text-muted peer-data-ready:pl-[25px] sm:peer-data-ready:pl-[31px]'>
                    <time
                      dateTime={post.date}
                      suppressHydrationWarning
                    >
                      {date(post.date, timeZone)}
                    </time>
                    <span aria-hidden>·</span>
                    <a
                      href={telegramUrl(username, post.id)}
                      target='_blank'
                      rel='noreferrer'
                      className='flex items-center gap-1 text-accent-text hover:underline'
                    >
                      {t("top.open")}
                      <ExternalIcon />
                    </a>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className='pt-4 pb-20 text-center'>
        <Link
          href={PATHS.home}
          className='inline-flex h-14 items-center rounded-full border border-line px-8 text-lg font-semibold transition-colors hover:border-ink'
        >
          {t("recap.another")}
        </Link>
      </div>
    </div>
  )
}
