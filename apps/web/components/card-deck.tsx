"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useInView, useMotionValue, useSpring } from "motion/react"
import type { CardKind, Recap } from "@/lib/cards"
import type { KeyboardEvent, PointerEvent } from "react"

import { CARD } from "@/config/cards"
import { DECK_AUTOPLAY_MS } from "@/config/ui"
import { cardAlt, cardKinds } from "@/lib/cards"
import { useI18n } from "@/lib/i18n"
import { useCalm } from "@/lib/use-calm"
import { CardStory } from "./card-story"
import { ArrowIcon, DownloadIcon, ExpandIcon, PauseIcon, PlayIcon } from "./icons"
import type { StageName } from "./heat-field"

const MOOD: Record<CardKind, { glow: string; stage: StageName }> = {
  cover: { glow: "#ff6a3d", stage: "heat" },
  views: { glow: "#3d7bff", stage: "tide" },
  reactions: { glow: "#a05cff", stage: "dusk" },
  post: { glow: "#a6d62b", stage: "acid" },
  month: { glow: "#d9342b", stage: "heat" },
  streak: { glow: "#36c5f0", stage: "tide" },
  topics: { glow: "#ff8fc0", stage: "dusk" },
  persona: { glow: "#36c5f0", stage: "tide" },
  summary: { glow: "#ff7fc4", stage: "dusk" },
}

const STAGES: StageName[] = [
  "heat",
  "tide",
  "dusk",
  "acid",
]

type Props = {
  recap: Recap
  source: string
  version?: string
  stage?: boolean
  autoplay?: boolean
  onEnd?: () => void
  start?: number
}

export const CardDeck = ({ recap, source, version, stage = false, autoplay = false, onEnd, start = 0 }: Props) => {
  const i18n = useI18n()
  const { t, locale } = i18n

  const kinds = cardKinds(recap.data)
  const [index, setIndex] = useState(start)

  const [notice, setNotice] = useState<"copied" | "failed" | null>(null)
  const [story, setStory] = useState<"window" | "fullscreen" | null>(stage ? "window" : null)

  const [visible, setVisible] = useState(!stage)
  const showDeck = () => setVisible(true)

  const [busy, setBusy] = useState(false)
  const reduced = useCalm()

  const root = useRef<HTMLDivElement>(null)
  const inView = useInView(root, { amount: 0.4 })

  const near = useInView(root, { margin: "300px 0px", once: true })
  const [held, setHeld] = useState(false)

  const [paused, setPaused] = useState(false)
  const playing = autoplay && inView && !held && !paused && !reduced && !story

  useEffect(() => {
    if (!playing) return

    const timer = setInterval(() => {
      if (!document.hidden) setIndex(current => (current + 1) % kinds.length)
    }, DECK_AUTOPLAY_MS)

    return () => clearInterval(timer)
  }, [
    playing,
    index,
    kinds.length,
  ])

  const spring = { stiffness: 220, damping: 22 }
  const tiltX = useSpring(useMotionValue(0), spring)

  const tiltY = useSpring(useMotionValue(0), spring)

  const url = (i: number, format: "png" | "webp") =>
    `${source}/${i + 1}.${format}?lang=${locale}${version ? `&v=${version}` : ""}`

  const picture = (i: number) => `${url(i, "webp")}${stage ? "&size=full" : ""}`

  const go = (next: number) => {
    setNotice(null)
    setIndex(Math.min(Math.max(next, 0), kinds.length - 1))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") go(index - 1)
    else if (event.key === "ArrowRight") go(index + 1)
  }

  const onTilt = (event: PointerEvent<HTMLElement>) => {
    if (reduced || event.pointerType !== "mouse") return

    const box = event.currentTarget.getBoundingClientRect()
    tiltY.set(((event.clientX - box.x) / box.width - 0.5) * 14)
    tiltX.set((0.5 - (event.clientY - box.y) / box.height) * 10)
  }

  const resetTilt = () => {
    tiltX.set(0)
    tiltY.set(0)
  }

  const share = async () => {
    setBusy(true)
    setNotice(null)

    try {
      const page = location.href
      if (typeof navigator.share === "function") {
        const response = await fetch(url(index, "png"))
        if (!response.ok) throw new Error(String(response.status))

        const file = new File([await response.blob()], `${recap.username}-${recap.year}-${index + 1}.png`, {
          type: "image/png",
        })

        const data = { files: [file], text: page }
        await navigator.share(navigator.canShare?.(data) ? data : { url: page, title: recap.title })
      } else {
        await navigator.clipboard.writeText(page)
        setNotice("copied")
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setNotice("failed")
    } finally {
      setBusy(false)
    }
  }

  const arrow =
    "absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-cta text-on-cta transition-[scale,opacity] hover:scale-110 disabled:pointer-events-none disabled:opacity-0 md:grid"

  const actions = (
    <div className='relative flex justify-center'>
      <div className='flex items-center gap-3'>
        <motion.button
          type='button'
          whileTap={{ scale: 0.96 }}
          disabled={busy}
          onClick={() => void share()}
          className='h-12 rounded-full bg-cta px-10 text-lg font-semibold text-on-cta transition-opacity hover:opacity-90 disabled:opacity-60'
        >
          {t("deck.share")}
        </motion.button>
        <a
          href={url(index, "png")}
          download={`${recap.username}-${recap.year}-${index + 1}.png`}
          aria-label={t("deck.download")}
          title={t("deck.download")}
          className='grid size-12 place-items-center rounded-full border border-ink/40 bg-bg/60 transition-colors hover:border-ink'
        >
          <DownloadIcon />
        </a>
        {!story && (
          <button
            type='button'
            aria-label={t("deck.expand")}
            title={t("deck.expand")}
            onClick={() => setStory("fullscreen")}
            className='grid size-12 place-items-center rounded-full border border-ink/40 bg-bg/60 transition-colors hover:border-ink'
          >
            <ExpandIcon />
          </button>
        )}
      </div>
      <p
        role='status'
        className={`absolute bottom-full mb-14 rounded-full bg-cta px-5 py-2.5 text-sm font-semibold text-on-cta ${notice ? "" : "sr-only"}`}
      >
        {notice && t(`deck.${notice}`)}
      </p>
    </div>
  )

  return (
    <div
      ref={root}
      onPointerEnter={event => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onPointerDown={() => setHeld(true)}
      onPointerUp={event => event.pointerType !== "mouse" && setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onFocus={event => event.target.matches(":focus-visible") && setHeld(true)}
      onBlur={() => setHeld(false)}
      role='group'
      aria-roledescription='carousel'
      aria-label={t("deck.label")}
      onKeyDown={onKeyDown}
    >
      {stage &&
        STAGES.map(name => (
          <div
            key={name}
            aria-hidden
            className='absolute inset-0 -z-20 bg-size-[100%_100%] transition-opacity duration-700'
            style={{ backgroundImage: `url(/stage/${name}.webp)`, opacity: MOOD[kinds[index]!].stage === name ? 1 : 0 }}
          />
        ))}
      <div
        className='relative h-(--card-h) [--card-w:calc(var(--card-h)*9/16)]'
        style={{ perspective: 1400 }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={kinds[index]}
            aria-hidden
            className='pointer-events-none absolute inset-0 -z-10'
            style={{ background: `radial-gradient(closest-side, ${MOOD[kinds[index]!].glow}, transparent)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.35 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        </AnimatePresence>

        <motion.div
          className='absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing'
          drag='x'
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.25}
          dragSnapToOrigin
          onDragEnd={(_, { offset, velocity }) => {
            const push = offset.x + velocity.x * 0.2
            if (Math.abs(push) > 60) go(index - Math.sign(push))
          }}
        >
          {kinds.map((kind, i) => {
            const offset = i - index
            const distance = Math.abs(offset)
            if (distance > 3) return null

            const active = offset === 0

            return (
              <motion.div
                key={kind}
                aria-hidden={!active}
                tabIndex={-1}
                className='absolute top-0 left-1/2 h-full w-(--card-w)'
                style={{ marginLeft: "calc(var(--card-w) / -2)", zIndex: 5 - distance }}
                initial={{ x: `${offset * 40}%`, scale: 0.7, opacity: 0 }}
                animate={{
                  x: `${offset * 74}%`,
                  scale: 1 - distance * 0.15,
                  rotate: offset * 3.5,
                  opacity: distance > 2 ? 0 : 1 - distance * 0.28,
                }}
                transition={{ type: "spring", stiffness: 240, damping: 28 }}
                onTap={() => (active ? stage && setStory("fullscreen") : go(i))}
              >
                <motion.img
                  src={visible && near ? picture(i) : undefined}
                  alt={active ? cardAlt(i18n, recap, kind) : ""}
                  width={CARD.deckWidth}
                  height={(CARD.deckWidth * CARD.height) / CARD.width}
                  draggable={false}
                  onPointerMove={active ? onTilt : undefined}
                  onPointerLeave={resetTilt}
                  style={active ? { rotateX: tiltX, rotateY: tiltY } : undefined}
                  className='size-full rounded-[calc(var(--card-w)*0.06)] bg-surface object-cover shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)]'
                />
              </motion.div>
            )
          })}
        </motion.div>

        <button
          type='button'
          aria-label={t("deck.prev")}
          disabled={index === 0}
          onClick={() => go(index - 1)}
          className={`${arrow} left-2 rotate-180 lg:left-[8%]`}
        >
          <ArrowIcon />
        </button>
        <button
          type='button'
          aria-label={t("deck.next")}
          disabled={index === kinds.length - 1}
          onClick={() => go(index + 1)}
          className={`${arrow} right-2 lg:right-[8%]`}
        >
          <ArrowIcon />
        </button>
      </div>

      <div className={`flex items-center justify-center ${stage ? "mt-2" : "mt-5"}`}>
        {kinds.map((kind, i) => (
          <button
            key={kind}
            type='button'
            aria-label={t("deck.goTo", { n: i + 1, total: kinds.length })}
            aria-current={i === index}
            onClick={() => go(i)}
            className='group p-2'
          >
            <span
              className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${i === index ? "w-7 bg-ink" : "w-2 bg-ink/30 group-hover:bg-ink/60"}`}
            />
          </button>
        ))}
        {autoplay && !reduced && (
          <button
            type='button'
            aria-label={t(paused ? "deck.play" : "deck.pause")}
            title={t(paused ? "deck.play" : "deck.pause")}
            onClick={() => setPaused(!paused)}
            className='ml-1 grid size-8 place-items-center text-muted transition-colors hover:text-ink'
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
        )}
      </div>

      {stage && !story && <div className='mt-1'>{actions}</div>}
      {story && (
        <CardStory
          images={kinds.map((kind, i) => ({ src: picture(i), alt: cardAlt(i18n, recap, kind) }))}
          index={index}
          stage={MOOD[kinds[index]!].stage}
          emoji={recap.data.topReactions.map(r => r.emoji)}
          actions={actions}
          onGo={next => {
            showDeck()
            go(next)
          }}
          fullscreen={story === "fullscreen"}
          onClose={() => {
            showDeck()
            setStory(null)
          }}
          onEnd={() => {
            showDeck()
            setStory(null)
            onEnd?.()
          }}
        />
      )}
    </div>
  )
}
