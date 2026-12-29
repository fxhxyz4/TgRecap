"use client"

import type { SiteLinks } from "@/lib/site-env"

import { SITE } from "@/config/site"
import { useI18n } from "@/lib/i18n"
import { ExternalIcon } from "./icons"

export const Footer = ({ links, year }: { links: SiteLinks; year: number }) => {
  const { t } = useI18n()
  const items = [
    { href: links.channel, label: t("footer.updates") },
    { href: links.github, label: t("footer.github") },
  ].filter(item => item.href)

  return (
    <footer>
      <div className='mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8'>
        <p>
          © {year} {SITE.name}
        </p>
        <div className='flex flex-col gap-3 sm:flex-row sm:gap-8'>
          {items.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              target='_blank'
              rel='noreferrer'
              className='flex items-center gap-1 transition-colors hover:text-ink'
            >
              {label}
              <ExternalIcon />
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}
