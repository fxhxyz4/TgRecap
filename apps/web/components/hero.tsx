"use client"

import Link from "next/link"
import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import type { FormEvent } from "react"

import { PATHS } from "@/config/site"
import { useI18n } from "@/lib/i18n"
import { useRecapJob } from "@/lib/use-recap-job"
import { YearDots } from "./year-dots"

const swap = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.2 },
}

type Props = { year: number; channels: number; initialUsername: string }

export const Hero = ({ year, channels, initialUsername }: Props) => {
  const { t, error, step } = useI18n()

  const { state, start } = useRecapJob()
  const [username, setUsername] = useState(initialUsername)

  const running = state.status === "running"
  const progress = running ? (state.job?.progress ?? 0) : null

  const queue = running ? (state.job?.queue ?? null) : null
  const problem = state.status === "idle" ? state.error : null

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void start(username)
  }

  return (
    <section className='flex min-h-[34rem] flex-col items-center pt-8 pb-6 text-center sm:h-[calc(100svh-4rem)] sm:pt-[5svh]'>
      <h1 className='animate-lift font-display text-[clamp(1.75rem,min(4.2vw,7.5svh),3.4rem)] leading-[1.1] font-semibold tracking-tight text-balance'>
        {t("hero.title")}
      </h1>
      <p className='mt-4 max-w-[60ch] animate-lift text-lg leading-snug text-balance text-muted select-text [animation-delay:80ms]'>
        {t("hero.lead")}
      </p>

      <div className='mt-6 min-h-24 w-full max-w-xl animate-rise [animation-delay:160ms]'>
        <AnimatePresence
          mode='wait'
          initial={false}
        >
          {running ? (
            <motion.div
              key='progress'
              {...swap}
            >
              <p className='font-display text-lg font-semibold break-all'>
                {t("progress.title", { username: state.job?.username ?? username.replace(/^.*[@/]/, "") })}
              </p>
              <div
                role='progressbar'
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress ?? 0}
                aria-label={t("progress.title", { username: state.job?.username ?? "" })}
                className='mt-4 h-3 overflow-hidden rounded-full bg-line'
              >
                <motion.div
                  className='h-full origin-left bg-[url(/heat.webp)] bg-cover'
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: (progress ?? 0) / 100 }}
                  transition={{ ease: "easeOut", duration: 0.8 }}
                />
              </div>
              <div className='mt-3 flex justify-between gap-4'>
                <p role='status'>
                  {state.job?.step
                    ? step(state.job.step)
                    : queue
                      ? t("progress.place", {
                          position: queue.position,
                          minutes: Math.max(1, Math.ceil(queue.seconds / 60)),
                        })
                      : t("progress.queued")}
                </p>
                <p className='text-muted tabular-nums'>{progress}%</p>
              </div>
              <p className='mt-3 text-sm text-muted'>{t(queue ? "progress.queuedHint" : "progress.hint")}</p>
            </motion.div>
          ) : (
            <motion.form
              key='form'
              onSubmit={submit}
              noValidate
              {...swap}
            >
              <div className='flex flex-col gap-3 sm:flex-row sm:gap-0 sm:rounded-full sm:border sm:border-line sm:bg-surface/90 sm:p-1.5 sm:transition-colors sm:focus-within:border-ink'>
                <input
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  name='channel'
                  placeholder='@username'
                  enterKeyHint='go'
                  autoComplete='off'
                  aria-label={t("hero.inputLabel")}
                  aria-invalid={problem !== null}
                  aria-describedby='hero-note'
                  autoCapitalize='none'
                  autoCorrect='off'
                  spellCheck={false}
                  className='h-14 w-full min-w-0 rounded-full border border-line bg-surface/90 px-6 text-lg outline-none placeholder:text-muted focus:border-ink sm:flex-1 sm:border-0 sm:bg-transparent'
                />
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={state.status === "sending"}
                  className='h-14 shrink-0 rounded-full bg-cta px-8 text-lg font-semibold text-on-cta transition-opacity hover:opacity-90 disabled:opacity-60'
                >
                  {t("hero.submit")}
                </motion.button>
              </div>
              <div
                id='hero-note'
                className='mt-3 text-sm'
              >
                {problem ? (
                  <motion.p
                    role='alert'
                    className='text-base text-accent-text select-text'
                    initial={{ x: 0 }}
                    animate={{
                      x: [
                        0,
                        -6,
                        5,
                        -3,
                        0,
                      ],
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    {error(problem)}
                  </motion.p>
                ) : (
                  <p className='flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-muted'>
                    {t("hero.note")}
                    {channels > 0 && (
                      <>
                        <span aria-hidden>·</span>
                        <Link
                          href={PATHS.channels}
                          className='text-accent-text hover:underline'
                        >
                          {t("channels.count", { count: channels })}
                        </Link>
                      </>
                    )}
                  </p>
                )}
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      <div className='mt-4 h-[46vw] w-full max-w-5xl sm:h-auto sm:min-h-40 sm:flex-1'>
        <YearDots
          year={year}
          progress={progress}
        />
      </div>
    </section>
  )
}
