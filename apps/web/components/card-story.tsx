"use client"

import { useEffect, useRef, useState } from "react"
import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react"
import type { MotionValue, PanInfo } from "motion/react"
import type { KeyboardEvent, PointerEvent, ReactNode } from "react"

import { CARD } from "@/config/cards"
import { STORY } from "@/config/ui"
import { useI18n } from "@/lib/i18n"
import { useCalm } from "@/lib/use-calm"
import { EmojiBurst } from "./emoji-burst"
import { HeatField } from "./heat-field"
import { ArrowIcon, CloseIcon } from "./icons"
import type { StageName } from "./heat-field"

const TURN = { type: "spring", stiffness: 170, damping: 21 } as const

type FaceProps = { src: string; alt: string; order: number; active: boolean; turn: MotionValue<number>; flat: boolean }

const Face = ({ src, alt, order, active, turn, flat }: FaceProps) => {
  const angle = useTransform(turn, value => (order - value) * 90)
  const transform = useTransform(angle, value =>
    flat
      ? "none"
      : `translateZ(calc(var(--story-w) / -2)) rotateY(${value.toFixed(3)}deg) translateZ(calc(var(--story-w) / 2))`
  )

  const visibility = useTransform(angle, value => (Math.abs(value) < (flat ? 45 : 89.9) ? "visible" : "hidden"))
  const shade = useTransform(angle, value => Math.min(Math.abs(value) / 90, 1) * 0.75)

  return (
    <motion.div
      aria-hidden={!active}
      className='absolute inset-0'
      style={{ transform, visibility }}
    >
      <img
        src={src}
        alt={active ? alt : ""}
        width={CARD.width}
        height={CARD.height}
        fetchPriority={active ? "high" : "low"}
        draggable={false}
        className='pointer-events-none size-full bg-surface object-cover select-none'
      />
      <motion.div
        className='absolute inset-0 bg-black'
        style={{ opacity: shade }}
      />
    </motion.div>
  )
}

type Props = {
  images: { src: string; alt: string }[]
  index: number
  stage: StageName
  emoji: string[]
  actions: ReactNode
  fullscreen: boolean
  onGo: (index: number) => void
  onClose: () => void
  onEnd: () => void
}

export const CardStory = ({ images, index, stage, emoji, actions, fullscreen, onGo, onClose, onEnd }: Props) => {
  const { t } = useI18n()
  const calm = useCalm()

  const dialog = useRef<HTMLDialogElement>(null)
  const shell = useRef<HTMLDivElement>(null)

  const card = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  const current = useRef(index)
  const pressed = useRef({ x: 0, y: 0 })

  const opened = useRef(false)
  const first = useRef(images[index]!.src)

  const [loaded, setLoaded] = useState(false)
  const [waited, setWaited] = useState(fullscreen)

  const ready = loaded && waited
  const [leaving, setLeaving] = useState<"close" | "end" | null>(null)

  const turn = useMotionValue(index)

  const tiltX = useSpring(0, { stiffness: 140, damping: 18 })
  const tiltY = useSpring(0, { stiffness: 140, damping: 18 })

  useEffect(() => {
    const box = dialog.current!
    const root = shell.current!

    box.showModal()

    let entered = false
    const onChange = () => {
      if (document.fullscreenElement === root) entered = true
      else if (entered) close.current()
    }

    document.addEventListener("fullscreenchange", onChange)
    if (fullscreen) root.requestFullscreen?.().catch(() => {})

    return () => {
      document.removeEventListener("fullscreenchange", onChange)
      box.close()
    }
  }, [fullscreen])

  useEffect(() => {
    let active = true
    const finish = () => active && setLoaded(true)

    const image = new Image()
    image.src = first.current
    image.decode().then(finish, finish)

    const limit = setTimeout(finish, STORY.loadLimitMs)
    const intro = setTimeout(() => setWaited(true), STORY.introMs)

    return () => {
      active = false
      clearTimeout(limit)
      clearTimeout(intro)
    }
  }, [])

  useEffect(() => {
    if (!ready) return

    const timer = setTimeout(() => (opened.current = true), 600)

    return () => clearTimeout(timer)
  }, [ready])

  useEffect(() => {
    current.current = index
    if (calm) return turn.set(index)

    const controls = animate(turn, index, TURN)

    return () => controls.stop()
  }, [
    index,
    calm,
    turn,
  ])

  useEffect(() => {
    if (!leaving) return

    const timer = setTimeout(leaving === "end" ? onEnd : onClose, calm ? 0 : STORY.leaveMs)

    return () => clearTimeout(timer)
  }, [
    leaving,
    calm,
    onEnd,
    onClose,
  ])

  const step = (by: number) => {
    const next = current.current + by
    if (!ready || leaving || next < 0) return
    if (next >= images.length) return setLeaving("end")

    current.current = next
    onGo(next)
  }

  const onPan = (_: unknown, { offset }: PanInfo) => {
    if (calm || !ready) return

    const pull = Math.min(Math.max(-offset.x / card.current!.offsetWidth, -1), 1)
    const outside = (index === 0 && pull < 0) || (index === images.length - 1 && pull > 0)
    turn.set(index + pull * (outside ? 0.25 : 1))
  }

  const onPanEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    const push = offset.x + velocity.x * 0.2
    const next = Math.abs(push) > 60 ? index - Math.sign(push) : index
    if (!calm && (next === index || next < 0 || next >= images.length)) animate(turn, index, TURN)
    if (next !== index) step(next - index)
  }

  const onTap = (event: Event) => {
    const { clientX, clientY } = event as globalThis.PointerEvent
    if (Math.hypot(clientX - pressed.current.x, clientY - pressed.current.y) > 3) return

    const box = card.current!.getBoundingClientRect()
    step(clientX < box.x + box.width / 3 ? -1 : 1)
  }

  const onTilt = (event: PointerEvent) => {
    if (calm || event.pointerType !== "mouse") return

    tiltY.set((event.clientX / innerWidth - 0.5) * 16)
    tiltX.set((0.5 - event.clientY / innerHeight) * 12)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return

    event.stopPropagation()
    step(event.key === "ArrowLeft" ? -1 : 1)
  }

  const arrow =
    "absolute top-1/2 z-30 hidden size-14 -translate-y-1/2 place-items-center rounded-full bg-cta text-on-cta transition-[scale,opacity] hover:scale-110 disabled:pointer-events-none disabled:opacity-0 landscape:md:grid"

  return (
    <dialog
      ref={dialog}
      aria-label={t("deck.label")}
      data-theme='dark'
      onKeyDown={onKeyDown}
      onCancel={event => {
        event.preventDefault()
        setLeaving("close")
      }}
      className={`m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-bg text-ink transition-opacity duration-300 ${leaving ? "opacity-0" : ""}`}
    >
      <div
        ref={shell}
        tabIndex={-1}
        autoFocus
        onPointerMove={onTilt}
        className='relative flex size-full outline-none select-none flex-col items-center justify-center gap-4 overflow-hidden bg-bg bg-size-[100%_100%] [--story-h:min(100dvh,calc(100vw*16/9))] [--story-w:calc(var(--story-h)*9/16)] portrait:[--story-h:min(calc(100dvh-5.5rem),calc(100vw*16/9))]'
        style={{ backgroundImage: `url(/stage/${stage}.webp)` }}
      >
        {!calm && ready && (
          <HeatField
            stage={stage}
            pulseKey={index}
          />
        )}

        <p
          role='status'
          className={`pointer-events-none absolute inset-x-6 top-1/2 z-10 -translate-y-1/2 text-center text-xl font-semibold transition-opacity duration-500 ${ready ? "opacity-0" : "motion-safe:animate-pulse"}`}
        >
          {!ready && t("deck.preparing")}
        </p>

        <p
          aria-live='polite'
          className='sr-only'
        >
          {ready && images[index]!.alt}
        </p>

        <motion.div
          ref={card}
          tabIndex={-1}
          className='relative z-10 outline-none h-(--story-h) w-(--story-w) shrink-0 cursor-pointer touch-none'
          style={{ perspective: 1500 }}
          initial={{ scale: calm ? 1 : 0.88, y: calm ? "0%" : "4%", opacity: 0 }}
          animate={
            leaving && !calm
              ? { scale: leaving === "end" ? 1.15 : 0.6, y: leaving === "end" ? "-60%" : "20%", opacity: 0 }
              : ready
                ? { scale: 1, y: "0%", opacity: 1 }
                : undefined
          }
          transition={
            leaving
              ? { duration: STORY.leaveMs / 1000, ease: "easeIn" }
              : {
                  duration: calm ? 0 : 0.9,
                  ease: [
                    0.22,
                    1,
                    0.36,
                    1,
                  ],
                }
          }
          onPointerDown={event => (pressed.current = { x: event.clientX, y: event.clientY })}
          onPan={onPan}
          onPanEnd={onPanEnd}
          onTap={onTap}
        >
          <motion.div
            className='absolute inset-0 transform-3d'
            style={{ rotateX: tiltX, rotateY: tiltY }}
          >
            {images.map(({ src, alt }, i) =>
              Math.abs(i - index) > (loaded ? 2 : 0) ? null : (
                <Face
                  key={src}
                  src={src}
                  alt={alt}
                  order={i}
                  active={i === index}
                  turn={turn}
                  flat={calm}
                />
              )
            )}
          </motion.div>
          {!calm && ready && (
            <div
              aria-hidden
              className='pointer-events-none absolute inset-0 overflow-hidden'
            >
              <motion.div
                key={index}
                className='absolute -inset-y-1/4 left-0 w-1/2 bg-linear-to-r from-transparent via-white/35 to-transparent mix-blend-overlay'
                initial={{ x: "-160%", rotate: 18 }}
                animate={{ x: "320%", rotate: 18 }}
                transition={{ duration: 0.9, delay: 0.25, ease: "easeInOut" }}
              />
            </div>
          )}
          <div
            aria-hidden
            className='absolute inset-x-3 top-3 flex gap-1.5'
          >
            {images.map(({ src }, i) => (
              <span
                key={src}
                className='h-1 flex-1 overflow-hidden rounded-full bg-ink/35'
              >
                <span
                  className={`block size-full origin-left rounded-full bg-ink transition-transform duration-500 ${i <= index ? "" : "scale-x-0"}`}
                />
              </span>
            ))}
          </div>
        </motion.div>

        {!calm && ready && (
          <EmojiBurst
            key={index}
            emoji={emoji}
            delay={opened.current ? 0.08 : 0.4}
          />
        )}

        <button
          type='button'
          aria-label={t("deck.prev")}
          disabled={!ready || index === 0}
          onClick={() => step(-1)}
          className={`${arrow} left-[max(1rem,calc(50%-var(--story-h)*9/32-6rem))] rotate-180`}
        >
          <ArrowIcon />
        </button>
        <button
          type='button'
          aria-label={t(index === images.length - 1 ? "deck.toStats" : "deck.next")}
          disabled={!ready}
          onClick={() => step(1)}
          className={`${arrow} right-[max(1rem,calc(50%-var(--story-h)*9/32-6rem))]`}
        >
          <ArrowIcon />
        </button>
        <button
          type='button'
          aria-label={t("deck.close")}
          title={t("deck.close")}
          onClick={() => setLeaving("close")}
          className='absolute top-7 right-3 z-30 grid size-11 place-items-center rounded-full bg-bg/60 text-ink transition-colors hover:bg-bg landscape:top-5 landscape:right-5'
        >
          <CloseIcon />
        </button>
        <div
          inert={!ready}
          className={`relative z-30 transition-opacity duration-700 landscape:absolute landscape:right-5 landscape:bottom-5 ${ready ? "" : "opacity-0"}`}
        >
          {actions}
        </div>
      </div>
    </dialog>
  )
}
