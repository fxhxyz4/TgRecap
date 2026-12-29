import type { Metadata } from "next"

import { ChannelsView } from "@/components/channels-view"
import { PATHS } from "@/config/site"
import { CHANNELS_MAX, CHANNELS_PAGE_SIZE, QUERY_MAX_LENGTH } from "@/config/ui"
import { countChannels, findChannels } from "@/lib/channels"

type Props = { searchParams: Promise<{ q?: string | string[]; limit?: string | string[] }> }

export const generateMetadata = async ({ searchParams }: Props): Promise<Metadata> => ({
  title: "Канали з рекапом",
  description: "Подивись, як минув рік у різних Telegram-каналах: перегляди, реакції, найкращі пости.",
  alternates: { canonical: PATHS.channels },
  ...((await searchParams).q && { robots: { index: false } }),
})

const ChannelsPage = async ({ searchParams }: Props) => {
  const params = await searchParams
  const query = typeof params.q === "string" ? params.q.slice(0, QUERY_MAX_LENGTH) : ""

  const limit = Math.min(Math.max(Number(params.limit) || CHANNELS_PAGE_SIZE, CHANNELS_PAGE_SIZE), CHANNELS_MAX)
  const [total, { rows, found }] = await Promise.all([countChannels(), findChannels(query, limit)])

  return (
    <ChannelsView
      total={total}
      found={found}
      rows={rows}
      query={query}
      nextLimit={found > limit && limit < CHANNELS_MAX ? limit + CHANNELS_PAGE_SIZE : null}
    />
  )
}

export default ChannelsPage
