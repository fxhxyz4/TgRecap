"use client"

import { useEffect, useRef, useState } from "react"
import { useInView } from "motion/react"
import type { ReactNode } from "react"

import { TELEGRAM_WIDGET } from "@/config/site"

type Props = { post: string; dark: boolean; title: string; children: ReactNode }

export const TelegramPost = ({ post, dark, title, children }: Props) => {
  const root = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)

  const near = useInView(root, { once: true, margin: "400px" })
  const [height, setHeight] = useState(0)

  const [scale, setScale] = useState(1)
  const ready = height > 0

  useEffect(() => {
    if (ready) host.current?.querySelector("iframe")?.setAttribute("title", title)
  }, [ready, title])

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, (entry?.contentRect.width || TELEGRAM_WIDGET.minWidth) / TELEGRAM_WIDGET.minWidth))
    )

    observer.observe(root.current!)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const box = host.current
    if (!near || !box) return

    const script = document.createElement("script")
    script.src = TELEGRAM_WIDGET.script
    script.async = true
    script.dataset.telegramPost = post
    script.dataset.width = "100%"
    script.dataset.userpic = "false"
    if (dark) script.dataset.dark = "1"
    box.append(script)

    const observer = new ResizeObserver(() =>
      setHeight(box.querySelector("iframe")?.style.height ? box.offsetHeight : 0)
    )

    observer.observe(box)

    return () => {
      observer.disconnect()
      box.replaceChildren()
      setHeight(0)
    }
  }, [
    near,
    post,
    dark,
  ])

  return (
    <div
      ref={root}
      data-ready={ready || undefined}
      className='peer'
    >
      {!ready && children}
      <div
        className={`max-w-lg [color-scheme:light] ${ready && scale === 1 ? "" : "overflow-hidden"}`}
        style={{ height: ready ? (scale < 1 ? height * scale : undefined) : 0 }}
      >
        <div
          ref={host}
          className='origin-top-left'
          style={scale < 1 ? { width: TELEGRAM_WIDGET.minWidth, transform: `scale(${scale})` } : undefined}
        />
      </div>
    </div>
  )
}
