import { notFound } from "next/navigation"
import { env } from "@recap/shared/env"
import type { Metadata } from "next"

import { JsonLd } from "@/components/json-ld"
import { RecapView } from "@/components/recap-view"
import { PREVIEW } from "@/config/cards"
import { PATHS, SITE } from "@/config/site"
import { adminType } from "@/lib/cards"
import { createI18n } from "@/lib/messages"
import { findRecap } from "@/lib/recap"
import { breadcrumbs } from "@/lib/structured-data"

type Props = { params: Promise<{ username: string; year: string }> }

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { username, year } = await params
  const recap = await findRecap(username, year)
  if (!recap) return { title: createI18n("uk").t("notFound.title") }

  const title = `${recap.title}: підсумки ${recap.year} року`

  const number = new Intl.NumberFormat("uk-UA")
  const { posts, views } = recap.data.totals

  const type = adminType(createI18n("uk"), recap)
  const description = type
    ? `${type.name}. ${type.line}`
    : `Постів: ${number.format(posts)}, переглядів: ${number.format(views)}. Улюблені реакції та найкращі пости @${recap.username} за ${recap.year} рік.`

  const url = PATHS.recap(recap.username, recap.year)
  const image = {
    url: PATHS.preview(recap.username, recap.year, recap.version),
    width: PREVIEW.width,
    height: PREVIEW.height,
    alt: title,
  }

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: SITE.name, locale: SITE.ogLocale, title, description, url, images: image },
  }
}

const RecapPage = async ({ params }: Props) => {
  const { username, year } = await params
  const recap = await findRecap(username, year)
  if (!recap) notFound()

  const { subscribers, version, title, data, media } = recap
  const avatar = media.avatar && PATHS.avatar(recap.username, version)

  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Канали з рекапом", path: PATHS.channels },
          { name: title, path: PATHS.recap(recap.username, recap.year) },
        ])}
      />
      <RecapView
        recap={{ username: recap.username, year: recap.year, title, data }}
        subscribers={subscribers}
        version={version}
        avatar={avatar}
        timeZone={env.RECAP_TZ}
      />
    </>
  )
}

export default RecapPage
