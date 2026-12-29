import { recapYear } from "@recap/shared"
import { env } from "@recap/shared/env"
import type { Metadata } from "next"

import { Hero } from "@/components/hero"
import { JsonLd } from "@/components/json-ld"
import { Faq, How, Inside } from "@/components/sections"
import { PATHS } from "@/config/site"
import { QUERY_MAX_LENGTH } from "@/config/ui"
import { countChannels } from "@/lib/channels"
import { siteLinks } from "@/lib/site-env"
import { homeData } from "@/lib/structured-data"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { alternates: { canonical: PATHS.home } }

type Props = { searchParams: Promise<{ channel?: string | string[] }> }

const Home = async ({ searchParams }: Props) => {
  const { channel } = await searchParams
  const year = recapYear(new Date(), env.RECAP_TZ)

  return (
    <div className='mx-auto max-w-6xl px-5 sm:px-8'>
      <JsonLd data={homeData(siteLinks.channel !== "")} />
      <Hero
        year={year}
        channels={await countChannels()}
        initialUsername={typeof channel === "string" ? channel.slice(0, QUERY_MAX_LENGTH) : ""}
      />
      <Inside year={year} />
      <How />
      <Faq channelUrl={siteLinks.channel} />
    </div>
  )
}

export default Home
