import bigInt from "big-integer"
import sharp from "sharp"
import { Api, errors } from "teleproto"
import type { RecapData } from "@recap/shared"

import { MEDIA } from "../config"
import { RecapError } from "../errors"
import { sleep, withFloodWait } from "./request"
import type { Telegram } from "./session"

export type MediaKind = "avatar" | "photo" | "video_thumb" | "emoji"
export type MediaFile = { kind: MediaKind; postId: number; name: string; image: Buffer }

type Options = {
  telegram: Telegram
  signal: AbortSignal
  pauseMs?: number
  onError?: (what: string, err: unknown) => void
}

const wait = <T>(signal: AbortSignal, request: () => Promise<T>) => withFloodWait(request, signal, async () => {})

const emojiDocuments = async (ids: string[], { telegram, signal }: Options): Promise<Map<string, Api.Document>> => {
  if (ids.length === 0) return new Map()

  const found = await wait(signal, () =>
    telegram.invoke(new Api.messages.GetCustomEmojiDocuments({ documentId: ids.map(id => bigInt(id)) }))
  )

  return new Map(found.flatMap(doc => (doc instanceof Api.Document ? [[doc.id.toString(), doc] as const] : [])))
}

const customEmojiOf = (doc: Api.Document) => doc.attributes.find(a => a instanceof Api.DocumentAttributeCustomEmoji)

export const nameCustomEmoji = async (data: RecapData, options: Options): Promise<RecapData> => {
  const ids = data.topReactions.flatMap(r => r.customId ?? [])
  const documents = await emojiDocuments(ids, options)

  return {
    ...data,
    topReactions: data.topReactions.flatMap(reaction => {
      if (reaction.customId === undefined) return [reaction]

      const doc = documents.get(reaction.customId)
      const emoji = doc && customEmojiOf(doc)?.alt

      return emoji ? [{ ...reaction, emoji }] : []
    }),
  }
}

export const pickSize = (sizes: Api.TypePhotoSize[], width: number): Api.PhotoSize | undefined => {
  const sorted = sizes.filter(size => size instanceof Api.PhotoSize).sort((a, b) => a.w - b.w)
  return sorted.find(size => size.w >= width) ?? sorted.at(-1)
}

const emojiImage = async (doc: Api.Document, { telegram, signal }: Options): Promise<Buffer | null> => {
  const thumb = doc.mimeType === "image/webp" ? undefined : pickSize(doc.thumbs ?? [], 100)
  if (doc.mimeType !== "image/webp" && !thumb) return null

  const file = await wait(signal, () => telegram.download(new Api.MessageMediaDocument({ document: doc }), thumb))
  if (!file) return null

  const image = sharp(file)
    .resize(MEDIA.emojiSize, MEDIA.emojiSize, { fit: "contain", background: "#0000" })
    .ensureAlpha()

  if (!customEmojiOf(doc)?.textColor) return image.webp({ quality: 85 }).toBuffer()

  const alpha = await image.extractChannel("alpha").toColourspace("b-w").raw().toBuffer()

  return sharp({ create: { width: MEDIA.emojiSize, height: MEDIA.emojiSize, channels: 3, background: "#f8f2ec" } })
    .joinChannel(alpha, { raw: { width: MEDIA.emojiSize, height: MEDIA.emojiSize, channels: 1 } })
    .webp({ quality: 85 })
    .toBuffer()
}

const postImage = async (
  channel: Api.Channel,
  postId: number,
  { telegram, signal }: Options
): Promise<MediaFile | null> => {
  const page = await wait(signal, () =>
    telegram.invoke(new Api.channels.GetMessages({ channel, id: [new Api.InputMessageID({ id: postId })] }))
  )

  const message = "messages" in page ? page.messages[0] : undefined

  const media = message instanceof Api.Message ? message.media : undefined
  const isPhoto = media instanceof Api.MessageMediaPhoto
  if (!isPhoto && !(media instanceof Api.MessageMediaDocument)) return null

  const source = isPhoto ? media.photo : media.document

  const sizes = source instanceof Api.Photo ? source.sizes : source instanceof Api.Document ? source.thumbs : undefined
  const size = pickSize(sizes ?? [], MEDIA.postWidth)
  if (!size) return null

  const file = await wait(signal, () => telegram.download(media, size))
  if (!file) return null

  const image = await sharp(file).rotate().resize(MEDIA.postWidth).webp({ quality: 82 }).toBuffer()

  return { kind: isPhoto ? "photo" : "video_thumb", postId, name: "post.webp", image }
}

export const fetchMedia = async (channel: Api.Channel, data: RecapData, options: Options): Promise<MediaFile[]> => {
  const { telegram, signal, pauseMs = MEDIA.pauseMs, onError } = options

  const files: MediaFile[] = []
  const attempt = async (what: string, load: () => Promise<MediaFile | null>) => {
    try {
      const file = await load()
      if (file) files.push(file)
    } catch (err) {
      signal.throwIfAborted()
      if (err instanceof errors.FloodWaitError || err instanceof RecapError) throw err

      onError?.(what, err)
    }

    await sleep(pauseMs, signal)
  }

  await attempt("avatar", async () => {
    const file = await wait(signal, () => telegram.avatar(channel))
    if (!file) return null

    const image = await sharp(file).resize(MEDIA.avatarSize, MEDIA.avatarSize).webp({ quality: 85 }).toBuffer()

    return { kind: "avatar", postId: 0, name: "avatar.webp", image }
  })

  const post = data.topPosts.byViews
  if (
    post &&
    [
      "photo",
      "video",
      "gif",
    ].includes(post.mediaType)
  ) {
    await attempt("post", () => postImage(channel, post.id, options))
  }

  const ids = data.topReactions.flatMap(r => r.customId ?? [])
  let documents = new Map<string, Api.Document>()

  await attempt("emoji list", async () => {
    documents = await emojiDocuments(ids, options)
    return null
  })

  for (const [i, id] of ids.entries()) {
    const doc = documents.get(id)
    if (!doc) continue

    await attempt("emoji", async () => {
      const image = await emojiImage(doc, options)
      return image && { kind: "emoji", postId: -1 - i, name: `emoji-${id}.webp`, image }
    })
  }

  return files
}
