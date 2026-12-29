import bigInt from "big-integer"
import sharp from "sharp"
import { Api } from "teleproto"
import { describe, expect, it, vi } from "vitest"
import type { RecapData } from "@recap/shared"

import { fetchMedia, nameCustomEmoji, pickSize } from "./media"
import type { Telegram } from "./session"

const signal = new AbortController().signal

const png = (width: number, height: number, alpha = 1) =>
  sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha } } })
    .png()
    .toBuffer()

const size = (type: string, w: number) => new Api.PhotoSize({ type, w, h: w, size: w })

const emojiDoc = (id: string, alt: string, extra: object = {}, textColor = false) =>
  new Api.Document({
    id: bigInt(id),
    accessHash: bigInt(1),
    fileReference: Buffer.alloc(0),
    date: 0,
    mimeType: "image/webp",
    size: bigInt(1),
    dcId: 1,
    attributes: [new Api.DocumentAttributeCustomEmoji({ alt, textColor, stickerset: new Api.InputStickerSetEmpty() })],
    ...extra,
  })

const channel = new Api.Channel({ id: bigInt(1), title: "Т", photo: new Api.ChatPhotoEmpty(), date: 0 })

const photo = new Api.MessageMediaPhoto({
  photo: new Api.Photo({
    id: bigInt(1),
    accessHash: bigInt(1),
    fileReference: Buffer.alloc(0),
    date: 0,
    dcId: 1,
    sizes: [
      size("m", 320),
      size("x", 800),
      size("y", 1280),
    ],
  }),
})

const BIG = "5368324170671202286"

const data = (mediaType: string, ids: string[]) =>
  ({
    topReactions: [{ emoji: "👍", count: 9 }, ...ids.map(customId => ({ emoji: "", customId, count: 5 }))],
    topPosts: { byViews: { id: 42, mediaType } },
  }) as unknown as RecapData

const fake = (docs: Api.TypeDocument[], media?: Api.TypeMessageMedia) => {
  const download = vi.fn(async (_media: Api.TypeMessageMedia, _thumb?: Api.TypePhotoSize): Promise<Buffer | null> =>
    png(800, 400)
  )

  const invoke = vi.fn(async (request: unknown) => {
    if (request instanceof Api.messages.GetCustomEmojiDocuments) return docs
    return {
      messages: [
        new Api.Message({ id: 42, peerId: new Api.PeerChannel({ channelId: bigInt(1) }), date: 0, message: "", media }),
      ],
    }
  })

  const telegram: Telegram = {
    invoke: invoke as unknown as Telegram["invoke"],
    avatar: async () => png(640, 640),
    download,
  }

  return { telegram, download, invoke }
}

it("picks the smallest sufficient size, otherwise the largest", () => {
  const sizes = [
    size("y", 1280),
    size("m", 320),
    size("x", 800),
  ]

  expect(pickSize(sizes, 600)?.type).toBe("x")
  expect(pickSize(sizes, 5000)?.type).toBe("y")
  expect(pickSize([], 600)).toBeUndefined()
})

describe("custom emoji", () => {
  it("get a regular equivalent, deleted ones disappear", async () => {
    const tg = fake([emojiDoc(BIG, "🔥"), new Api.DocumentEmpty({ id: bigInt(5) })])
    const result = await nameCustomEmoji(data("text", [BIG, "5"]), { telegram: tg.telegram, signal })
    expect(result.topReactions).toEqual([
      { emoji: "👍", count: 9 },
      { emoji: "🔥", customId: BIG, count: 5 },
    ])
  })

  it("no extra request without them", async () => {
    const tg = fake([])
    await nameCustomEmoji(data("text", []), { telegram: tg.telegram, signal })
    expect(tg.invoke).not.toHaveBeenCalled()
  })
})

describe("fetchMedia", () => {
  it("returns the avatar, post photo and emoji in the right sizes", async () => {
    const tg = fake([emojiDoc(BIG, "🔥")], photo)
    const files = await fetchMedia(channel, data("photo", [BIG]), { telegram: tg.telegram, signal, pauseMs: 0 })

    expect(
      files.map(f => [
        f.kind,
        f.postId,
        f.name,
      ])
    ).toEqual([
      [
        "avatar",
        0,
        "avatar.webp",
      ],
      [
        "photo",
        42,
        "post.webp",
      ],
      [
        "emoji",
        -1,
        `emoji-${BIG}.webp`,
      ],
    ])

    const meta = await Promise.all(files.map(f => sharp(f.image).metadata()))
    expect(
      meta.map(m => [
        m.format,
        m.width,
        m.height,
      ])
    ).toEqual([
      [
        "webp",
        320,
        320,
      ],
      [
        "webp",
        600,
        300,
      ],
      [
        "webp",
        256,
        256,
      ],
    ])

    expect(tg.download.mock.calls[0]![1]).toMatchObject({ type: "x" })
  })

  it("does not download whole videos or animated emoji", async () => {
    const video = new Api.MessageMediaDocument({ document: emojiDoc("8", "", { mimeType: "video/mp4" }) })

    const tg = fake([emojiDoc("7", "🔥", { mimeType: "application/x-tgsticker" })], video)
    const files = await fetchMedia(channel, data("video", ["7"]), { telegram: tg.telegram, signal, pauseMs: 0 })
    expect(files.map(f => f.kind)).toEqual(["avatar"])
    expect(tg.download).not.toHaveBeenCalled()
  })

  it("makes a single-colour emoji light", async () => {
    const tg = fake([emojiDoc("7", "🔥", {}, true)])
    const [, emoji] = await fetchMedia(channel, data("text", ["7"]), { telegram: tg.telegram, signal, pauseMs: 0 })

    const { data: raw, info } = await sharp(emoji!.image).raw().toBuffer({ resolveWithObject: true })
    const center = (128 * 256 + 128) * info.channels

    expect(info.channels).toBe(4)
    expect(raw[center]!).toBeGreaterThan(230)
    expect([raw[3], raw[center + 3]]).toEqual([0, 255])
  })

  it("one failed image does not affect the others", async () => {
    const tg = fake([emojiDoc("7", "🔥")], photo)
    tg.download.mockRejectedValueOnce(new Error("failure"))

    const onError = vi.fn()
    const files = await fetchMedia(channel, data("photo", ["7"]), {
      telegram: tg.telegram,
      signal,
      pauseMs: 0,
      onError,
    })

    expect(files.map(f => f.kind)).toEqual(["avatar", "emoji"])
    expect(onError).toHaveBeenCalledOnce()
  })
})
