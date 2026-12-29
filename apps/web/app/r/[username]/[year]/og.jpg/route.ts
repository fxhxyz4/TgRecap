import sharp from "sharp"

import { renderPreview } from "@/cards/preview"
import { PREVIEW } from "@/config/cards"
import { imageCache } from "@/lib/image-cache"
import { imageResponse } from "@/lib/image-response"
import { createI18n } from "@/lib/messages"
import { tooManyRenders } from "@/lib/rate-limit"
import { findRecap } from "@/lib/recap"

type Context = { params: Promise<{ username: string; year: string }> }

export const GET = async (request: Request, { params }: Context) => {
  const { username, year } = await params
  const recap = await findRecap(username, year)
  if (!recap) return imageResponse(request, null, "jpeg")

  const key = `preview:${recap.username}:${recap.year}:${recap.version}`
  const refusal = imageCache.has(key) ? null : tooManyRenders(request)
  if (refusal) return refusal

  const image = await imageCache.get(key, async () =>
    sharp(await renderPreview(recap, createI18n("uk"), recap.media))
      .jpeg({ quality: PREVIEW.quality })
      .toBuffer()
  )

  return imageResponse(request, image, "jpeg")
}
