import { Resvg } from "@resvg/resvg-js"
import satori from "satori"
import type { Recap } from "@/lib/cards"
import type { I18n } from "@/lib/messages"
import type { RecapMedia } from "@/lib/recap"

import { PREVIEW } from "@/config/cards"
import { COLORS } from "@/config/site"
import { adminType } from "@/lib/cards"
import { background, BODY, emojiImage, loadFonts } from "./assets"
import { loadImages } from "./images"
import { Avatar, Brand, column, display } from "./render"
import { cardTitle, fitBlock } from "./text"

const PAD = 64

const TINT = "#ffd0b0"
const AVATAR = 300

export const renderPreview = async (recap: Recap, i18n: I18n, media: RecapMedia): Promise<Buffer> => {
  const [
    bg,
    fonts,
    { avatar },
  ] = await Promise.all([
    background("preview"),
    loadFonts(),
    loadImages([], { ...media, photo: null }),
  ])

  const { totals } = recap.data

  const persona = adminType(i18n, recap)?.name
  const channel = cardTitle(recap.title, recap.username)

  const width = PREVIEW.width - PAD * 2 - (avatar ? AVATAR + 56 : 280)
  const name = fitBlock(channel, {
    width,
    height: persona ? 60 : 270,
    max: persona ? 42 : 92,
    min: persona ? 30 : 44,
    lineHeight: 1.12,
  })

  const hero = persona && fitBlock(persona, { width, height: 240, max: 104, min: 46, lineHeight: 1.06 })
  const stats = `${i18n.t("cards.posts")}: ${i18n.number(totals.posts)} · ${i18n.t("cards.views")}: ${i18n.compact(totals.views)}`

  const svg = await satori(
    <div
      style={{
        ...column,
        boxSizing: "border-box",
        width: PREVIEW.width,
        height: PREVIEW.height,
        padding: PAD,
        backgroundColor: COLORS.ink,
        color: COLORS.paper,
        fontFamily: BODY,
        fontWeight: 500,
      }}
    >
      {bg && (
        <img
          src={bg}
          width={PREVIEW.width}
          height={PREVIEW.height}
          style={{ position: "absolute", left: 0, top: 0 }}
        />
      )}
      <div style={{ display: "flex", flex: 1, alignItems: "center", position: "relative" }}>
        <div style={{ ...column, width }}>
          <div
            style={{
              ...display(name.size, {
                display: "block",
                fontWeight: persona ? 600 : 800,
                lineHeight: 1.12,
                lineClamp: persona ? 1 : name.maxLines,
                wordBreak: "break-word",
                letterSpacing: persona ? -0.5 : -2,
                color: persona ? TINT : COLORS.paper,
              }),
            }}
          >
            {channel}
          </div>
          {persona && hero && (
            <div
              style={{
                ...display(hero.size, {
                  display: "block",
                  marginTop: 18,
                  lineHeight: 1.06,
                  lineClamp: hero.maxLines,
                  wordBreak: "break-word",
                }),
              }}
            >
              {persona}
            </div>
          )}
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: TINT }}>{stats}</div>
        </div>
        {avatar && (
          <div style={{ display: "flex", marginLeft: 56 }}>
            <Avatar
              src={avatar}
              size={AVATAR}
              ring={8}
            />
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
          height: 60,
        }}
      >
        <Brand />
        <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
          {i18n.t("recap.year", { year: String(recap.year) })}
        </div>
      </div>
    </div>,
    {
      width: PREVIEW.width,
      height: PREVIEW.height,
      fonts,
      loadAdditionalAsset: async (code, segment) => (code === "emoji" ? ((await emojiImage(segment)) ?? []) : []),
    }
  )

  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng()
}
