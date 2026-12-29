import { recapYear } from "@recap/shared"
import { env } from "@recap/shared/env"
import sharp from "sharp"

import { renderCard } from "@/cards/render"
import { CARD, EXAMPLE_USERNAME } from "@/config/cards"
import { cardKinds, exampleRecap } from "@/lib/cards"
import { imageCache } from "@/lib/image-cache"
import { imageResponse } from "@/lib/image-response"
import { createI18n } from "@/lib/messages"
import { tooManyRenders } from "@/lib/rate-limit"
import { findRecap } from "@/lib/recap"

type Context = { params: Promise<{ username: string; year: string; file: string }> }

export const GET = async (request: Request, { params }: Context) => {
  const { username, year, file } = await params
  const [
    ,
    number,
    format,
  ] = /^(\d{1,2})\.(png|webp)$/.exec(file) ?? []

  const query = new URL(request.url).searchParams
  const locale = query.get("lang") === "en" ? "en" : "uk"

  if (!number) return new Response(null, { status: 404 })

  const recap =
    username === EXAMPLE_USERNAME && year === String(recapYear(new Date(), env.RECAP_TZ))
      ? { ...exampleRecap(Number(year)), version: "example", media: { avatar: null, photo: null, emoji: {} } }
      : await findRecap(username, year)

  const kind = recap && cardKinds(recap.data)[Number(number) - 1]
  if (!kind) return new Response(null, { status: 404 })

  const size = format === "png" ? "png" : query.get("size") === "full" ? "full" : "deck"
  const key = [
    size,
    recap.username,
    recap.year,
    recap.version,
    kind,
    locale,
  ].join(":")

  const refusal = imageCache.has(key) ? null : tooManyRenders(request)
  if (refusal) return refusal

  const image = await imageCache.get(key, async () => {
    const png = await renderCard(recap, kind, createI18n(locale), recap.media)
    if (size === "png") return png

    return sharp(png)
      .resize(size === "full" ? CARD.width : CARD.deckWidth)
      .webp({ quality: CARD.quality })
      .toBuffer()
  })

  return imageResponse(request, image, size === "png" ? "png" : "webp")
}
