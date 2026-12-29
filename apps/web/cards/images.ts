import sharp from "sharp"
import type { RecapMedia } from "@/lib/recap"
import type { TopReaction } from "@recap/shared"

import { readMedia } from "@/lib/media"
import { emojiImage } from "./assets"

export type Picture = { src: string; ratio: number }

export type CardImages = {
  avatar: string | null
  photo: (Picture & { video: boolean; backdrop: string }) | null
  emoji: Map<string, string>
}

export const reactionKey = ({ customId, emoji }: Pick<TopReaction, "customId" | "emoji">) => customId ?? emoji

const load = async (path: string | null | undefined, format: "png" | "jpeg"): Promise<Picture | null> => {
  const file = path ? await readMedia(path) : null
  if (!file) return null

  const { data, info } = await sharp(file)[format]().toBuffer({ resolveWithObject: true })

  return { src: `data:image/${format};base64,${data.toString("base64")}`, ratio: info.width / info.height }
}

const loadBackdrop = async (path: string | undefined): Promise<string> => {
  const file = path ? await readMedia(path) : null
  if (!file) return ""

  const data = await sharp(file)
    .resize(228, 228, { fit: "cover" })
    .blur(12)
    .modulate({ brightness: 0.6 })
    .jpeg()
    .toBuffer()

  return `data:image/jpeg;base64,${data.toString("base64")}`
}

export const loadImages = async (reactions: TopReaction[], media: RecapMedia): Promise<CardImages> => {
  const [
    avatar,
    photo,
    backdrop,
    ...emoji
  ] = await Promise.all([
    load(media.avatar, "jpeg"),
    load(media.photo?.path, "jpeg"),
    loadBackdrop(media.photo?.path),
    ...reactions.map(async reaction => {
      const custom = reaction.customId && (await load(media.emoji[reaction.customId], "png"))
      return [reactionKey(reaction), custom ? custom.src : await emojiImage(reaction.emoji)] as const
    }),
  ])

  return {
    avatar: avatar?.src ?? null,
    photo: photo && { ...photo, backdrop, video: media.photo!.video },
    emoji: new Map(emoji.filter((entry): entry is [string, string] => entry[1] !== null)),
  }
}
