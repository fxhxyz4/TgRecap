"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { AnimatePresence, motion } from "motion/react"

import { COLORS, PATHS, SITE } from "@/config/site"
import { useI18n } from "@/lib/i18n"
import { localePref, LOCALES, switchTheme, themePref } from "@/lib/prefs"
import { MenuIcon, MoonIcon, SunIcon } from "./icons"

const LOCALE_LABELS = { uk: "УКР", en: "EN" } as const
const LOGO = ["var(--dot)", ...COLORS.logo.slice(1)]

const SECTIONS = [
  "inside",
  "how",
  "faq",
] as const

const LocaleSwitch = () => {
  const { locale, t } = useI18n()
  return (
    <div
      role='group'
      aria-label={t("prefs.language")}
      className='flex rounded-full border border-line p-0.5 text-xs font-semibold'
    >
      {LOCALES.map(value => (
        <button
          key={value}
          type='button'
          lang={value}
          aria-pressed={value === locale}
          onClick={() => localePref.set(value)}
          className={`relative rounded-full px-2 py-2 transition-colors sm:px-3 ${value === locale ? "text-bg" : "text-muted hover:text-ink"}`}
        >
          {value === locale && (
            <motion.span
              layoutId='locale'
              className='absolute inset-0 rounded-full bg-ink'
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
            />
          )}
          <span className='relative'>{LOCALE_LABELS[value]}</span>
        </button>
      ))}
    </div>
  )
}

const ThemeToggle = () => {
  const { t } = useI18n()

  const theme = useSyncExternalStore(themePref.subscribe, themePref.get, themePref.getServer)
  const label = t(theme === "dark" ? "prefs.toLight" : "prefs.toDark")

  return (
    <button
      type='button'
      aria-label={label}
      title={label}
      onClick={event => {
        const box = event.currentTarget.getBoundingClientRect()
        switchTheme(theme === "dark" ? "light" : "dark", box.x + box.width / 2, box.y + box.height / 2)
      }}
      className='grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-line text-muted transition-colors hover:text-ink'
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

export const Header = ({ channelUrl }: { channelUrl: string }) => {
  const { t } = useI18n()

  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)

  const path = usePathname()
  const overlay = path.startsWith("/r/")

  useEffect(() => {
    if (!open) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return

      setOpen(false)
      menu.current?.focus()
    }

    window.addEventListener("keydown", onKey)

    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const links = (className: string) => (
    <>
      <Link
        href={PATHS.channels}
        aria-current={path === PATHS.channels ? "page" : undefined}
        onClick={() => setOpen(false)}
        className={className}
      >
        {t("nav.channels")}
      </Link>
      {SECTIONS.map(id => (
        <Link
          key={id}
          href={`/#${id}`}
          onClick={() => setOpen(false)}
          className={className}
        >
          {t(`nav.${id}`)}
        </Link>
      ))}
      {channelUrl && (
        <a
          href={channelUrl}
          target='_blank'
          rel='noreferrer'
          onClick={() => setOpen(false)}
          className={className}
        >
          {t("nav.channel")}
        </a>
      )}
    </>
  )

  return (
    <header
      data-theme={overlay ? "dark" : undefined}
      className={`top-0 z-20 text-ink ${overlay ? `absolute inset-x-0 ${open ? "bg-bg" : "bg-linear-to-b from-bg/70 to-transparent"}` : "sticky bg-bg/75 backdrop-blur-md"}`}
    >
      <a
        href='#content'
        className='sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:rounded-full focus:bg-cta focus:px-5 focus:py-3 focus:text-on-cta'
      >
        {t("nav.skip")}
      </a>
      <div className='mx-auto flex h-16 max-w-6xl items-center gap-2 px-5 max-[359px]:px-3 sm:gap-3 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr]'>
        <Link
          href={PATHS.home}
          className='mr-auto flex items-center gap-2.5 lg:justify-self-start font-display text-base font-semibold'
        >
          <span
            aria-hidden
            className='grid grid-cols-3 gap-0.5 max-[379px]:hidden'
          >
            {LOGO.map((color, i) => (
              <span
                key={i}
                className='size-1.5 rounded-full'
                style={{ background: color }}
              />
            ))}
          </span>
          <span className='flex items-start gap-0.5 sm:gap-1'>
            {SITE.name}
            <span className='-mt-1 rounded-full border border-line px-1 py-0.5 font-sans text-[10px] leading-none font-semibold text-accent-text sm:px-1.5'>
              beta
            </span>
          </span>
        </Link>
        <nav
          aria-label={t("nav.label")}
          className='hidden items-center gap-6 text-sm lg:flex'
        >
          {links("text-muted transition-colors hover:text-ink")}
        </nav>
        <div className='flex items-center gap-2 sm:gap-3 lg:justify-self-end'>
          <LocaleSwitch />
          <ThemeToggle />
        </div>
        <button
          ref={menu}
          type='button'
          aria-label={t("nav.menu")}
          aria-expanded={open}
          aria-controls={open ? "mobile-nav" : undefined}
          onClick={() => setOpen(!open)}
          className='grid size-10 shrink-0 place-items-center rounded-full border border-line lg:hidden'
        >
          <MenuIcon open={open} />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            id='mobile-nav'
            aria-label={t("nav.label")}
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ duration: 0.22 }}
            className='overflow-hidden lg:hidden'
          >
            <div className='flex flex-col border-t border-line px-5 py-2 sm:px-8'>{links("py-3 text-lg")}</div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
