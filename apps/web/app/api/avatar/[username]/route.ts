import { db } from "@recap/shared/db"
import sharp from "sharp"

import { AVATAR_SMALL, CARD } from "@/config/cards"
import { imageCache } from "@/lib/image-cache"
import { imageResponse } from "@/lib/image-response"
import { readMedia } from "@/lib/media"

export const GET = async (request: Request, { params }: { params: Promise<{ username: string }> }) => {
  const { username } = await params
  const recap = await db.recap.findFirst({
    where: { username, channelPhoto: { gt: "" } },
    orderBy: { year: "desc" },
    select: { channelPhoto: true, createdAt: true },
  })

  const photo = recap?.channelPhoto ? await readMedia(recap.channelPhoto) : null
  if (!recap || !photo || new URL(request.url).searchParams.get("size") !== "small")
    return imageResponse(request, photo, "webp")

  const small = await imageCache.get(`avatar:${username}:${recap.createdAt.getTime()}:${photo.length}`, () =>
    sharp(photo).resize(AVATAR_SMALL, AVATAR_SMALL).webp({ quality: CARD.quality }).toBuffer()
  )

  return imageResponse(request, small, "webp")
}
