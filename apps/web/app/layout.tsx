import { Onest, Unbounded } from "next/font/google"
import { preload } from "react-dom"
import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"

import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { PrefsLoader } from "@/components/prefs-loader"
import { Providers } from "@/components/providers"
import { BACKGROUND, COLORS, SITE } from "@/config/site"
import { site, siteLinks } from "@/lib/site-env"

import "./globals.css"

const heading = Unbounded({ subsets: ["latin", "cyrillic"], variable: "--font-heading" })
const body = Onest({ subsets: ["latin", "cyrillic"], variable: "--font-body" })

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  metadataBase: new URL(site.SITE_URL),
  title: { default: SITE.title, template: SITE.titleTemplate },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.ogLocale,
    alternateLocale: SITE.ogLocaleAlternate,
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = { themeColor: COLORS.ink, colorScheme: "dark light" }

const RootLayout = ({ children }: { children: ReactNode }) => {
  preload(BACKGROUND, { as: "image", type: "image/webp", fetchPriority: "high" })
  return (
    <html
      lang={SITE.lang}
      data-scroll-behavior='smooth'
      className={`${heading.variable} ${body.variable}`}
      suppressHydrationWarning
    >
      <head>
        <PrefsLoader />
      </head>
      <body className='antialiased'>
        <div
          aria-hidden
          className='fixed inset-0 -z-10 overflow-hidden'
        >
          <div className='size-full animate-drift will-change-transform bg-(image:--aura) bg-cover bg-center opacity-(--aura-opacity)' />
        </div>
        <Providers>
          <div className='flex min-h-dvh flex-col overflow-x-clip'>
            <Header channelUrl={siteLinks.channel} />
            <main
              id='content'
              tabIndex={-1}
              className='w-full flex-1 outline-none'
            >
              {children}
            </main>
            <Footer
              links={siteLinks}
              year={new Date().getFullYear()}
            />
          </div>
        </Providers>
      </body>
    </html>
  )
}

export default RootLayout
