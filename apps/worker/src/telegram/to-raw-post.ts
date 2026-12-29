import { Api } from "teleproto"
import type { MediaType, RawPost, Reaction } from "@recap/shared"

const SPECIAL = [
  ["story", Api.MessageMediaStory],
  ["giveaway", Api.MessageMediaGiveaway],
  ["giveaway", Api.MessageMediaGiveawayResults],
  ["location", Api.MessageMediaGeo],
  ["location", Api.MessageMediaGeoLive],
  ["location", Api.MessageMediaVenue],
  ["contact", Api.MessageMediaContact],
  ["paid", Api.MessageMediaPaidMedia],
  ["invoice", Api.MessageMediaInvoice],
  ["game", Api.MessageMediaGame],
  ["dice", Api.MessageMediaDice],
  ["todo", Api.MessageMediaToDo],
] as const

const mediaTypeOf = (media: Api.TypeMessageMedia | undefined): MediaType => {
  if (!media || media instanceof Api.MessageMediaEmpty || media instanceof Api.MessageMediaWebPage) return "text"
  if (media instanceof Api.MessageMediaPhoto) return "photo"
  if (media instanceof Api.MessageMediaPoll) return "poll"

  if (!(media instanceof Api.MessageMediaDocument))
    return SPECIAL.find(([, kind]) => media instanceof kind)?.[0] ?? "other"

  const attributes = media.document instanceof Api.Document ? media.document.attributes : []
  const audio = attributes.find(a => a instanceof Api.DocumentAttributeAudio)

  if (attributes.some(a => a instanceof Api.DocumentAttributeSticker)) return "sticker"
  if (attributes.some(a => a instanceof Api.DocumentAttributeAnimated)) return "gif"

  if (media.video || media.round || attributes.some(a => a instanceof Api.DocumentAttributeVideo)) return "video"
  if (media.voice || audio?.voice) return "voice"

  return audio ? "audio" : "file"
}

const toReaction = ({ reaction, count }: Api.TypeReactionCount): Reaction => {
  if (reaction instanceof Api.ReactionEmoji) return { emoji: reaction.emoticon, count }
  if (reaction instanceof Api.ReactionPaid) return { emoji: "⭐", count }

  if (reaction instanceof Api.ReactionCustomEmoji)
    return { emoji: null, customId: reaction.documentId.toString(), count }

  return { emoji: null, count }
}

export const toRawPost = (message: Api.Message): RawPost => {
  return {
    id: message.id,
    date: new Date(message.date * 1000),
    text: message.message ?? "",
    views: message.views ?? 0,
    forwards: message.forwards ?? 0,
    reactions: message.reactions?.results.map(toReaction) ?? [],
    replies: message.replies?.comments ? message.replies.replies : null,
    mediaType: mediaTypeOf(message.media),
    groupedId: message.groupedId?.toString() ?? null,
  }
}
