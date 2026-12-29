import bigInt from "big-integer"
import { Api } from "teleproto"
import { expect, it } from "vitest"

import { toRawPost } from "./to-raw-post"

const make = (extra: object) =>
  toRawPost(
    new Api.Message({
      id: 7,
      peerId: new Api.PeerChannel({ channelId: bigInt(1) }),
      date: 1_750_000_000,
      message: "text",
      ...extra,
    })
  )

const doc = (...attributes: Api.TypeDocumentAttribute[]) =>
  new Api.MessageMediaDocument({
    document: new Api.Document({
      id: bigInt(1),
      accessHash: bigInt(1),
      fileReference: Buffer.alloc(0),
      date: 0,
      mimeType: "",
      size: bigInt(1),
      dcId: 1,
      attributes,
    }),
  })

const video = new Api.DocumentAttributeVideo({ duration: 1, w: 1, h: 1 })

it("copies counters, reactions and the album", () => {
  const post = make({
    views: 10,
    forwards: 2,
    groupedId: bigInt("13900000000000000001"),
    replies: new Api.MessageReplies({ comments: true, replies: 3, repliesPts: 0 }),
    reactions: new Api.MessageReactions({
      results: [
        new Api.ReactionCount({ reaction: new Api.ReactionEmoji({ emoticon: "👍" }), count: 5 }),
        new Api.ReactionCount({ reaction: new Api.ReactionPaid(), count: 2 }),
        new Api.ReactionCount({ reaction: new Api.ReactionCustomEmoji({ documentId: bigInt(9) }), count: 1 }),
      ],
    }),
  })

  expect(post).toEqual({
    id: 7,
    date: new Date(1_750_000_000_000),
    text: "text",
    views: 10,
    forwards: 2,
    replies: 3,
    mediaType: "text",
    groupedId: "13900000000000000001",
    reactions: [
      { emoji: "👍", count: 5 },
      { emoji: "⭐", count: 2 },
      { emoji: null, customId: "9", count: 1 },
    ],
  })
})

it("empty fields become zeros, replies become null", () => {
  expect(make({})).toMatchObject({ views: 0, forwards: 0, reactions: [], replies: null, groupedId: null })
})

it.each([
  ["photo", new Api.MessageMediaPhoto({})],
  ["video", doc(video)],
  ["gif", doc(video, new Api.DocumentAttributeAnimated())],
  ["voice", doc(new Api.DocumentAttributeAudio({ voice: true, duration: 1 }))],
  ["audio", doc(new Api.DocumentAttributeAudio({ duration: 1 }))],
  ["file", doc(new Api.DocumentAttributeFilename({ fileName: "a.pdf" }))],
  ["text", new Api.MessageMediaWebPage({ webpage: new Api.WebPageEmpty({ id: bigInt(1) }) })],
  ["location", new Api.MessageMediaGeo({ geo: new Api.GeoPointEmpty() })],
  ["dice", new Api.MessageMediaDice({ value: 6, emoticon: "🎲" })],
  [
    "giveaway",
    new Api.MessageMediaGiveaway({ channels: [], quantity: 1, untilDate: 1_750_000_000 }),
  ],
  ["sticker", doc(new Api.DocumentAttributeSticker({ alt: "👍", stickerset: new Api.InputStickerSetEmpty() }))],
  ["other", new Api.MessageMediaUnsupported()],
])("media type %s", (type, media) => {
  expect(make({ media }).mediaType).toBe(type)
})
