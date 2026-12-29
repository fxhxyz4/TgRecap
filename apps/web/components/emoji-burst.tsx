"use client"

import { useEffect, useState } from "react"
import { motion } from "motion/react"

const COUNT = 18

const FROM_CHANNEL = 9
const EXTRA = [..."✨💫🌟⚡💥🌈🌀🔮🪐🚀👀🧠💎🎯🎲🧩🎧📡🛸🌶🍿🍩🍋🥑🌵🍄🐙🦊🐸🦉🐝🦖👾🤖👻🗿"]

const colored = (emoji: string) =>
  /^\p{Emoji_Presentation}/u.test(emoji) || /[\u200d\ufe0f]/.test(emoji) ? emoji : `${emoji}\ufe0f`

const between = (min: number, max: number) => min + Math.random() * (max - min)

const shuffle = <T,>(items: T[]): T[] => {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }

  return result
}

const createParticles = (channel: string[]) => {
  const own = shuffle([...new Set(channel.filter(Boolean).map(colored))]).slice(0, FROM_CHANNEL)
  const extra = shuffle(EXTRA.filter(emoji => !own.includes(colored(emoji)))).slice(0, COUNT - own.length)

  const turn = between(0, Math.PI * 2)

  return shuffle([...own, ...extra]).map((emoji, i) => {
    const angle = turn + ((i + between(-0.35, 0.35)) / COUNT) * Math.PI * 2
    const reach = between(0.7, 1.35)

    return {
      emoji: colored(emoji),
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach * 0.8,
      scale: between(0.9, 1.75),
      rotate: between(-360, 360),
      duration: between(1.4, 1.95),
      delay: between(0, 0.1),
    }
  })
}

const at = (value: number) => `calc(var(--story-h) * ${value.toFixed(3)})`

export const EmojiBurst = ({ emoji, delay }: { emoji: string[]; delay: number }) => {
  const [particles, setParticles] = useState<ReturnType<typeof createParticles>>([])
  useEffect(() => {
    setParticles(current => (current.length > 0 ? current : createParticles(emoji)))
  }, [emoji])

  return (
    <div
      aria-hidden
      className='pointer-events-none absolute top-1/2 left-1/2 z-20'
    >
      {particles.map(({ emoji, x, y, scale, rotate, duration, delay: extra }) => (
        <motion.span
          key={emoji}
          className='absolute -mt-6 -ml-6 grid size-12 place-items-center text-4xl'
          initial={{ x: at(0), y: at(0), scale: 0, opacity: 0, rotate: 0 }}
          animate={{
            x: [
              at(0),
              at(x * 0.62),
              at(x * 0.8),
            ],
            y: [
              at(0),
              at(y * 0.62),
              at(y * 0.62 + 0.55),
            ],
            scale: [
              0,
              scale,
              0.7,
            ],
            opacity: [
              0,
              1,
              0,
            ],
            rotate,
          }}
          transition={{
            duration,
            delay: delay + extra,
            times: [
              0,
              0.38,
              1,
            ],
            ease: ["easeOut", "easeIn"],
          }}
        >
          {emoji}
        </motion.span>
      ))}
    </div>
  )
}
