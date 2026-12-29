"use client"

import { motion } from "motion/react"

import { EXAMPLE_USERNAME, EXAMPLE_VERSION } from "@/config/cards"
import { PATHS } from "@/config/site"
import { exampleRecap } from "@/lib/cards"
import { useI18n } from "@/lib/i18n"
import { QUESTIONS } from "@/lib/questions"
import { CardDeck } from "./card-deck"

const heading = "text-center font-display text-3xl font-semibold tracking-tight text-balance sm:text-5xl"

const STEPS = [
  "one",
  "two",
  "three",
] as const

export const Inside = ({ year }: { year: number }) => {
  const { t } = useI18n()
  return (
    <section
      id='inside'
      className='py-16 sm:py-24'
    >
      <h2 className={heading}>{t("inside.title")}</h2>
      <p className='mx-auto mt-4 max-w-[52ch] text-center text-lg leading-relaxed text-balance text-muted select-text'>
        {t("inside.example")}
      </p>
      <div className='mt-10 [--card-h:max(22rem,min(calc(100svh-9rem),calc((100vw-4rem)*16/9),52rem))]'>
        <CardDeck
          autoplay
          recap={exampleRecap(year)}
          source={PATHS.cards(EXAMPLE_USERNAME, year)}
          version={EXAMPLE_VERSION}
          start={2}
        />
      </div>
    </section>
  )
}

export const How = () => {
  const { t } = useI18n()
  return (
    <section
      id='how'
      className='py-16 sm:py-24'
    >
      <h2 className={heading}>{t("how.title")}</h2>
      <ol className='mt-12 grid gap-12 md:grid-cols-3 md:gap-8'>
        {STEPS.map((step, i) => (
          <motion.li
            key={step}
            className='flex flex-col items-center text-center'
            initial={{ y: 28 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ type: "spring", stiffness: 120, damping: 18, delay: i * 0.08 }}
          >
            <span
              aria-hidden
              className='bg-[url(/heat.webp)] bg-size-[300%_200%] bg-clip-text font-display text-8xl font-extrabold text-transparent'
              style={{ backgroundPosition: `${i * 45}% ${20 + i * 25}%` }}
            >
              {i + 1}
            </span>
            <h3 className='mt-4 text-xl font-semibold text-balance'>{t(`how.${step}Title`)}</h3>
            <p className='mt-2 max-w-[36ch] leading-relaxed text-balance text-muted select-text'>
              {t(`how.${step}Text`)}
            </p>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}

export const Faq = ({ channelUrl }: { channelUrl: string }) => {
  const { t } = useI18n()
  return (
    <section
      id='faq'
      className='py-16 sm:py-24'
    >
      <h2 className={heading}>{t("faq.title")}</h2>
      <dl className='mt-12 grid gap-4 md:grid-cols-2'>
        {QUESTIONS.filter(id => id !== "remove" || channelUrl).map(id => (
          <div
            key={id}
            className='rounded-[2rem] bg-surface/80 p-7 transition-[translate] duration-200 hover:-translate-y-1 sm:p-9 md:last:odd:col-span-2'
          >
            <dt className='text-xl font-semibold text-balance'>{t(`faq.${id}Q`)}</dt>
            <dd className='mt-3 leading-relaxed text-muted select-text'>
              {t(`faq.${id}A`)}
              {id === "remove" && (
                <>
                  {" "}
                  <a
                    href={channelUrl}
                    target='_blank'
                    rel='noreferrer'
                    className='text-accent-text underline'
                  >
                    {t("faq.removeLink")}
                  </a>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
