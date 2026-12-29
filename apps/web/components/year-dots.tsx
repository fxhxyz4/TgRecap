"use client"

import { useEffect, useRef } from "react"
import type { HeatField } from "@/lib/heat"

import { FRAME_MS } from "@/config/ui"
import { loadHeat } from "@/lib/heat"
import { themePref } from "@/lib/prefs"

const DAY_MS = 86_400_000
const COLUMNS = 31

const ROWS = 12
const REACH = 3.4

const DIGITS = [
  ".###. ##### ##.## ##.## ##.## ##.## ##.## ##### .###.",
  "..##. .###. ####. ..##. ..##. ..##. ..##. ##### #####",
  ".###. ##### ##.## ...## ..### .###. ###.. ##### #####",
  "####. ##### ...## ...## .###. ...## ...## ##### ####.",
  "...## ..### .#### ##.## ##.## ##### ##### ...## ...##",
  "##### ##### ##... ####. ##### ...## ##.## ##### .###.",
  ".###. ##### ##... ####. ##### ##.## ##.## ##### .###.",
  "##### ##### ...## ...## ..##. ..##. .##.. .##.. .##..",
  ".###. ##### ##.## ##### .###. ##### ##.## ##### .###.",
  ".###. ##### ##.## ##.## ##### .#### ...## ##### .###.",
].map(digit => digit.split(" "))

const DIGIT_PITCH = 7

const inYearNumber = (year: number, month: number, column: number): boolean => {
  const x = column - 1
  const digit = String(year)[Math.floor(x / DIGIT_PITCH)]

  return x >= 0 && digit !== undefined && DIGITS[Number(digit)]?.[month - 1]?.[x % DIGIT_PITCH] === "#"
}

type Dot = { column: number; row: number; day: number; digit: boolean; size: number }

const createDots = (year: number): Dot[] => {
  const start = Date.UTC(year, 0, 1)
  return Array.from({ length: ROWS }, (_, row) => {
    const days = new Date(Date.UTC(year, row + 1, 0)).getUTCDate()
    const first = (Date.UTC(year, row, 1) - start) / DAY_MS

    return Array.from({ length: days }, (_, column) => ({
      column,
      row,
      day: first + column,
      digit: inYearNumber(year, row, column),
      size: 0,
    }))
  }).flat()
}

const FLOATS = [
  { emoji: "🔥", left: "22%", top: "42%", delay: 1.8 },
  { emoji: "❤️", left: "70%", top: "34%", delay: 3.1 },
  { emoji: "👍", left: "44%", top: "66%", delay: 4.3 },
  { emoji: "🎉", left: "80%", top: "70%", delay: 5.4 },
  { emoji: "😁", left: "31%", top: "80%", delay: 6.6 },
  { emoji: "🤩", left: "57%", top: "50%", delay: 7.7 },
]

export const YearDots = ({ year, progress }: { year: number; progress: number | null }) => {
  const ref = useRef<HTMLCanvasElement>(null)

  const target = useRef(progress)
  const redraw = useRef(() => {})

  useEffect(() => {
    target.current = progress
    redraw.current()
  }, [progress])

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches

    const dots = createDots(year)
    const pointer = { x: -99, y: -99 }

    let heat: HeatField | null = null
    let faint = ""

    let grid = { width: 0, height: 0, pitch: 0, left: 0, top: 0, ratio: 1 }
    let started = 0

    let frame = 0
    let visible = true

    let previous = 0
    const pause = matchMedia("(pointer: coarse)").matches ? FRAME_MS - 2 : 0

    const draw = (now: number) => {
      frame = 0
      if (!heat || grid.pitch === 0) return
      if (!calm && now - previous < pause) return request()

      const ease = 1 - Math.pow(0.86, Math.min(now - previous, 100) / 16.7)

      previous = now
      started ||= now

      const time = (now - started) / 1000
      const lit = target.current === null ? 0 : dots.length * (1 - target.current / 100)

      context.setTransform(grid.ratio, 0, 0, grid.ratio, 0, 0)
      context.clearRect(0, 0, grid.width, grid.height)

      for (const dot of dots) {
        const near = Math.max(0, 1 - Math.hypot(dot.column - pointer.x, dot.row - pointer.y) / REACH)
        const on = dot.digit && dot.day >= lit

        const wave = calm ? 0 : Math.sin(time * 1.6 + dot.column * 0.45 - dot.row * 0.6) * 0.035
        const goal = on ? 0.4 + wave + near * 0.1 : 0.11 + near * 0.24

        const wait = 0.15 + dot.column * 0.028 + (dot.digit ? 0.25 : 0)
        if (calm) dot.size = goal
        else if (time > wait) dot.size += (goal - dot.size) * ease

        context.beginPath()

        context.arc(
          grid.left + (dot.column + 0.5) * grid.pitch,
          grid.top + (dot.row + 0.5) * grid.pitch,
          dot.size * grid.pitch,
          0,
          7
        )

        context.fillStyle =
          on || near > 0
            ? heat(
                dot.column / COLUMNS + time * 0.035,
                dot.row / ROWS / 1.4 + Math.sin(time * 0.22 + dot.column * 0.08) * 0.25
              )
            : faint

        context.fill()
      }

      if (!calm && visible) frame = requestAnimationFrame(draw)
    }

    const request = () => {
      frame ||= requestAnimationFrame(draw)
    }

    redraw.current = request

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = canvas

      const ratio = Math.min(devicePixelRatio, 2)
      const pitch = Math.min(width / COLUMNS, height / ROWS)

      canvas.width = width * ratio
      canvas.height = height * ratio
      grid = { width, height, pitch, ratio, left: (width - pitch * COLUMNS) / 2, top: (height - pitch * ROWS) / 2 }
      request()
    }

    const readTheme = () => {
      faint = getComputedStyle(canvas).getPropertyValue("--dot")
      request()
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return

      const box = canvas.getBoundingClientRect()
      pointer.x = (event.clientX - box.x - grid.left) / grid.pitch - 0.5
      pointer.y = (event.clientY - box.y - grid.top) / grid.pitch - 0.5
      request()
    }

    readTheme()

    void loadHeat().then(
      field => {
        heat = field
        request()
      },
      () => {}
    )

    const sizes = new ResizeObserver(resize)
    sizes.observe(canvas)

    const views = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
      if (visible) request()
    })

    views.observe(canvas)

    const unsubscribe = themePref.subscribe(readTheme)

    window.addEventListener("pointermove", onMove)

    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      views.disconnect()
      unsubscribe()
      window.removeEventListener("pointermove", onMove)
      redraw.current = () => {}
    }
  }, [year])

  return (
    <div
      aria-hidden
      className='relative size-full'
    >
      <canvas
        ref={ref}
        className='absolute inset-0 size-full'
      />
      {FLOATS.map(({ emoji, left, top, delay }) => (
        <span
          key={emoji}
          className='pointer-events-none absolute animate-float text-3xl opacity-0 sm:text-4xl'
          style={{ left, top, animationDelay: `${delay}s` }}
        >
          {emoji}
        </span>
      ))}
    </div>
  )
}
