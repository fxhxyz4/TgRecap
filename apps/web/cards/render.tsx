import { Resvg } from "@resvg/resvg-js"
import satori from "satori"
import type { CardKind, Recap } from "@/lib/cards"
import type { I18n } from "@/lib/messages"
import type { RecapMedia } from "@/lib/recap"
import type { CSSProperties, ReactNode } from "react"

import { CARD } from "@/config/cards"
import { COLORS, SITE } from "@/config/site"
import { adminType, monthName } from "@/lib/cards"
import { background, BODY, DISPLAY, emojiImage, loadFonts } from "./assets"
import { loadImages, reactionKey } from "./images"
import { packCircles } from "./pack"
import { cardTitle, cleanText, fitBlock, fitSize, wholeWords } from "./text"
import type { CardImages } from "./images"

const { ink: INK, paper: PAPER } = COLORS

const PAD = 84
const INNER = CARD.width - PAD * 2

const TINT: Record<CardKind, string> = {
  cover: "#ffb48a",
  views: "#9fe6ff",
  reactions: "#ffd0ea",
  post: "#e2f77f",
  month: "#ffb48a",
  streak: "#b8ffcf",
  topics: "#ffc9e4",
  persona: "#b8ffcf",
  summary: "#ffc9e4",
}

export const column: CSSProperties = { display: "flex", flexDirection: "column" }

export const display = (size: number, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: DISPLAY,
  fontWeight: 800,
  fontSize: size,
  lineHeight: 1.05,
  letterSpacing: -size * 0.03,
  ...extra,
})

type Props = { recap: Recap; i18n: I18n; tint: string; images: CardImages }

export const Avatar = ({ src, size, ring }: { src: string; size: number; ring: number }) => (
  <img
    src={src}
    width={size}
    height={size}
    style={{ borderRadius: size, border: `${ring}px solid ${PAPER}`, flexShrink: 0 }}
  />
)

const Label = ({ tint, children }: { tint: string; children: ReactNode }) => (
  <div style={{ display: "flex", color: tint, fontSize: 46, fontWeight: 700 }}>{children}</div>
)

const Stat = ({ label, value, tint, gap = 0 }: { label: string; value: string; tint: string; gap?: number }) => (
  <div style={{ ...column, boxSizing: "border-box", width: "50%", paddingRight: 24, marginBottom: gap }}>
    <div style={{ display: "flex", color: tint, fontSize: 34 }}>{label}</div>
    <div
      style={{ display: "flex", ...display(fitSize(value, INNER / 2 - 24, 72), { fontWeight: 600, marginTop: 10 }) }}
    >
      {value}
    </div>
  </div>
)

const Cover = ({ recap, i18n, tint, images }: Props) => {
  const title = cardTitle(recap.title, recap.username)
  const { size, maxLines } = fitBlock(title, { width: INNER, height: 420, max: 96, min: 44, lineHeight: 1.15 })

  return (
    <div style={{ ...column, flex: 1, justifyContent: "center", marginTop: images.avatar ? 250 : 420 }}>
      {images.avatar && (
        <div style={{ display: "flex", marginBottom: 56 }}>
          <Avatar
            src={images.avatar}
            size={260}
            ring={8}
          />
        </div>
      )}
      <Label tint={tint}>{i18n.t("cards.coverLabel")}</Label>
      <div style={{ display: "flex", ...display(278, { marginTop: 20, marginLeft: -12, letterSpacing: -16 }) }}>
        {recap.year}
      </div>
      <div
        style={{
          ...display(size, {
            fontWeight: 600,
            marginTop: 64,
            lineHeight: 1.15,
            lineClamp: maxLines,
            display: "block",
            wordBreak: "break-word",
          }),
        }}
      >
        {title}
      </div>
    </div>
  )
}

const Views = ({ recap, i18n, tint }: Props) => {
  const { views, posts, avgViews } = recap.data.totals
  const [value, ...unit] = i18n.compact(views).split(/\s/)

  return (
    <div style={{ ...column, flex: 1, justifyContent: "flex-end" }}>
      <Label tint={tint}>{i18n.t("cards.viewsLabel")}</Label>
      <div style={{ display: "flex", ...display(fitSize(value!, INNER, 380), { marginTop: 24, marginLeft: -8 }) }}>
        {value}
      </div>
      {unit.length > 0 && <div style={{ display: "flex", ...display(120, { fontWeight: 600 }) }}>{unit.join(" ")}</div>}
      <div
        style={{ display: "flex", marginTop: 110, marginBottom: 70, paddingTop: 48, borderTop: `3px solid ${tint}55` }}
      >
        <Stat
          tint={tint}
          label={i18n.t("cards.posts")}
          value={i18n.number(posts)}
        />
        <Stat
          tint={tint}
          label={i18n.t("cards.avgViews")}
          value={i18n.number(avgViews)}
        />
      </div>
    </div>
  )
}

const CROWD = [
  [
    170,
    330,
    150,
    -14,
  ],
  [
    905,
    300,
    170,
    12,
  ],
  [
    540,
    215,
    120,
    6,
  ],
  [
    120,
    720,
    130,
    10,
  ],
  [
    965,
    690,
    140,
    -10,
  ],
  [
    250,
    1010,
    150,
    14,
  ],
  [
    830,
    1020,
    160,
    -8,
  ],
  [
    540,
    1110,
    110,
    0,
  ],
  [
    330,
    170,
    90,
    18,
  ],
  [
    760,
    150,
    96,
    -16,
  ],
  [
    70,
    520,
    90,
    -8,
  ],
  [
    1000,
    500,
    90,
    16,
  ],
  [
    90,
    930,
    84,
    20,
  ],
  [
    990,
    880,
    88,
    -18,
  ],
] as const

const Reactions = ({ recap, i18n, tint, images: { emoji } }: Props) => {
  const items = recap.data.topReactions.filter(r => emoji.has(reactionKey(r)))
  const [first, ...rest] = items
  if (!first) return null

  const crowd = rest.length > 0 ? rest : [first]

  return (
    <div style={{ display: "flex", flex: 1 }}>
      {CROWD.map(
        (
          [
            x,
            y,
            size,
            angle,
          ],
          i
        ) => (
          <img
            key={i}
            src={emoji.get(reactionKey(crowd[i % crowd.length]!))!}
            width={size}
            height={size}
            style={{
              position: "absolute",
              left: x - size / 2 - PAD,
              top: y - size / 2 - PAD,
              transform: `rotate(${angle}deg)`,
            }}
          />
        )
      )}
      <img
        src={emoji.get(reactionKey(first))!}
        width={460}
        height={460}
        style={{ position: "absolute", left: (INNER - 460) / 2, top: 400 }}
      />
      <div style={{ ...column, flex: 1, justifyContent: "flex-end", alignItems: "center", marginBottom: 60 }}>
        <Label tint={tint}>{i18n.t("cards.reactionLabel")}</Label>
        <div style={{ display: "flex", ...display(fitSize(i18n.number(first.count), INNER, 170), { marginTop: 14 }) }}>
          {i18n.number(first.count)}
        </div>
        <div style={{ display: "flex", marginTop: 56 }}>
          {rest.slice(0, 4).map(r => (
            <div
              key={reactionKey(r)}
              style={{ ...column, alignItems: "center", width: INNER / 4 }}
            >
              <img
                src={emoji.get(reactionKey(r))!}
                width={84}
                height={84}
              />
              <div style={{ display: "flex", marginTop: 16, fontSize: 40, fontWeight: 700 }}>
                {i18n.compact(r.count)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const POST_HEIGHT = 1130

const POST_LINE = 1.28
const BODY_NARROWER = 1.35

const Post = ({ recap, i18n, tint, images: { photo } }: Props) => {
  const post = recap.data.topPosts.byViews
  if (!post) return null

  const caption = cleanText(wholeWords(post.preview))

  const text = caption || (photo ? "" : i18n.t(`media.${post.mediaType}`))
  const { size, maxLines, lines } = fitBlock(text, {
    width: (INNER - 120) * BODY_NARROWER,
    height: photo ? 450 : 800,
    max: photo ? 46 : 70,
    min: 38,
    lineHeight: POST_LINE,
  })

  const room = POST_HEIGHT - 130 - (text ? lines * size * POST_LINE + 36 : 0)

  const photoHeight = photo ? Math.round(Math.min(INNER / photo.ratio, room)) : 0
  const photoWidth = photo ? Math.min(INNER, Math.ceil(photoHeight * photo.ratio)) : 0

  return (
    <div style={{ ...column, flex: 1, justifyContent: "flex-end" }}>
      <Label tint={tint}>{i18n.t("cards.postLabel")}</Label>
      <div
        style={{
          ...column,
          marginTop: 40,
          borderRadius: "72px 72px 72px 14px",
          overflow: "hidden",
          backgroundColor: PAPER,
          color: INK,
        }}
      >
        {photo && (
          <div
            style={{
              display: "flex",
              position: "relative",
              alignItems: "center",
              justifyContent: "center",
              height: photoHeight,
            }}
          >
            {photoWidth < INNER && (
              <img
                src={photo.backdrop}
                width={INNER}
                height={photoHeight}
                style={{ position: "absolute", left: 0, top: 0, objectFit: "cover" }}
              />
            )}
            <img
              src={photo.src}
              width={photoWidth}
              height={photoHeight}
              style={{ position: "absolute", left: (INNER - photoWidth) / 2, top: 0 }}
            />
            {photo.video && (
              <svg
                width={170}
                height={170}
                viewBox='0 0 24 24'
                style={{ position: "relative" }}
              >
                <circle
                  cx='12'
                  cy='12'
                  r='12'
                  fill={INK}
                  fillOpacity='0.65'
                />
                <path
                  d='M9.5 7.5v9l7.5-4.5z'
                  fill={PAPER}
                />
              </svg>
            )}
          </div>
        )}
        <div style={{ ...column, padding: photo ? "40px 60px 40px" : "60px 60px 44px" }}>
          {text && (
            <div
              style={{
                display: "block",
                marginBottom: 36,
                fontSize: size,
                fontWeight: 700,
                lineHeight: POST_LINE,
                lineClamp: maxLines,
                wordBreak: "break-word",
              }}
            >
              {text}
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", fontSize: 34, color: "#6b6268" }}>
            {i18n.date(post.date, "UTC")}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", ...display(fitSize(i18n.number(post.views), INNER, 170), { marginTop: 70 }) }}>
        {i18n.number(post.views)}
      </div>
      <div style={{ display: "flex", color: tint, fontSize: 46, fontWeight: 700, marginTop: 10, marginBottom: 60 }}>
        {i18n.t("cards.views")}
      </div>
    </div>
  )
}

const Month = ({ recap, i18n, tint }: Props) => {
  const { monthly, activity } = recap.data

  const max = Math.max(...monthly.map(m => m.posts), 1)
  const name = monthName(i18n, activity.topMonth)

  return (
    <div style={{ ...column, flex: 1 }}>
      <div style={{ ...column, marginTop: 190 }}>
        <Label tint={tint}>{i18n.t("cards.monthLabel")}</Label>
        <div style={{ display: "flex", ...display(fitSize(name, INNER, 190), { marginTop: 24, marginLeft: -6 }) }}>
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 54, fontWeight: 700, marginTop: 28 }}>
          {i18n.t("cards.monthPosts", { count: monthly[activity.topMonth - 1]!.posts })}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flex: 1,
          alignItems: "flex-end",
          justifyContent: "space-between",
          marginTop: 80,
          marginBottom: 60,
        }}
      >
        {monthly.map(({ month, posts }) => {
          const best = month === activity.topMonth
          return (
            <div
              key={month}
              style={{
                display: "flex",
                width: INNER / 12 - 12,
                height: Math.max((posts / max) * 900, 22),
                borderRadius: 32,
                backgroundImage: best
                  ? "linear-gradient(to top, #d9342b, #ff8a3d 45%, #ffe08a 80%, #c9fff0)"
                  : "linear-gradient(to top, #3a1218, #8e2a28)",
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

const Streak = ({ recap, i18n, tint }: Props) => {
  const { days, from, to } = recap.data.activity.longestStreak
  const value = i18n.number(days)

  return (
    <div style={{ ...column, flex: 1, alignItems: "center" }}>
      <div style={{ display: "flex", height: 1370, alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            color: INK,
            ...display(
              [
                0,
                480,
                390,
                270,
              ][value.length] ?? 200
            ),
          }}
        >
          {value}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          ...display(60, { fontWeight: 600, textAlign: "center", letterSpacing: -1, lineHeight: 1.2 }),
        }}
      >
        {i18n.t("cards.streakLabel")}
      </div>
      <div style={{ display: "flex", color: tint, fontSize: 44, fontWeight: 700, marginTop: 30 }}>
        {i18n.date(from, "UTC")} – {i18n.date(to, "UTC")}
      </div>
    </div>
  )
}

const Summary = ({ recap, i18n, tint, images: { emoji, avatar } }: Props) => {
  const { totals, topReactions, activity } = recap.data

  const title = cardTitle(recap.title, recap.username)
  const { size, maxLines } = fitBlock(title, {
    width: avatar ? INNER - 220 : INNER,
    height: 300,
    max: avatar ? 88 : 104,
    min: 40,
    lineHeight: 1.12,
  })

  const icons = topReactions.filter(r => emoji.has(reactionKey(r))).slice(0, 5)

  return (
    <div style={{ ...column, flex: 1, justifyContent: "flex-end" }}>
      {icons.length > 0 && (
        <div style={{ display: "flex", marginBottom: 56 }}>
          {icons.map((r, i) => (
            <img
              key={reactionKey(r)}
              src={emoji.get(reactionKey(r))!}
              width={150 - i * 14}
              height={150 - i * 14}
              style={{ marginRight: 26, alignSelf: "flex-end" }}
            />
          ))}
        </div>
      )}
      <Label tint={tint}>{`${i18n.t("cards.summaryLabel")} · ${recap.year}`}</Label>
      <div style={{ display: "flex", alignItems: "center", marginTop: 24 }}>
        {avatar && (
          <div style={{ display: "flex", marginRight: 40 }}>
            <Avatar
              src={avatar}
              size={180}
              ring={6}
            />
          </div>
        )}
        <div
          style={{
            ...display(size, {
              display: "block",
              flex: 1,
              lineHeight: 1.12,
              lineClamp: maxLines,
              wordBreak: "break-word",
            }),
          }}
        >
          {title}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          marginTop: 70,
          paddingTop: 56,
          borderTop: `3px solid ${tint}55`,
          marginBottom: 40,
        }}
      >
        {[
          [i18n.t("cards.posts"), i18n.number(totals.posts)],
          [i18n.t("cards.views"), i18n.compact(totals.views).replace(/\s/g, "\u00a0")],
          [i18n.t("cards.month"), monthName(i18n, activity.topMonth)],
          [i18n.t("cards.streak"), i18n.number(activity.longestStreak.days)],
        ].map(([label, value]) => (
          <Stat
            key={label}
            label={label!}
            value={value!}
            tint={tint}
            gap={56}
          />
        ))}
      </div>
    </div>
  )
}

const TOPIC_COLORS = [
  ["#ffe08a", "#ff5a3c"],
  ["#ffd0ea", "#ff5fae"],
  ["#d3c2ff", "#7d4dff"],
  ["#c4fff2", "#2f9ff0"],
  ["#f3ffb0", "#7fb81c"],
] as const

const BUBBLES = 860

const Topics = ({ recap, i18n, tint }: Props) => {
  const topics = recap.data.ai?.topics ?? []
  const circles = packCircles(
    topics.map(topic => topic.percent),
    INNER,
    BUBBLES
  )

  return (
    <div style={{ ...column, flex: 1 }}>
      <div style={{ display: "flex", marginTop: 60 }}>
        <Label tint={tint}>{i18n.t("cards.topicsLabel")}</Label>
      </div>
      {recap.data.ai?.texts !== undefined && (
        <div style={{ display: "flex", marginTop: 14, fontSize: 34, color: PAPER, opacity: 0.75 }}>
          {i18n.t("cards.topicsNote", { count: recap.data.ai.texts, total: recap.data.totals.posts })}
        </div>
      )}
      <div style={{ display: "flex", position: "relative", width: INNER, height: BUBBLES, marginTop: 50 }}>
        {circles.map(({ x, y, r }, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              position: "absolute",
              left: x - r + 5,
              top: y - r + 5,
              width: r * 2 - 10,
              height: r * 2 - 10,
              borderRadius: r,
              alignItems: "center",
              justifyContent: "center",
              color: INK,
              backgroundImage: `radial-gradient(circle at 35% 30%, ${TOPIC_COLORS[i]![0]}, ${TOPIC_COLORS[i]![1]} 85%)`,
              ...display(Math.min(r * 0.5, 150)),
            }}
          >
            {topics[i]!.percent}%
          </div>
        ))}
      </div>
      <div style={{ ...column, flex: 1, justifyContent: "center" }}>
        {topics.map(({ name, percent }, i) => (
          <div
            key={i}
            style={{ display: "flex", alignItems: "center", height: 92 }}
          >
            <div
              style={{
                display: "flex",
                width: 34,
                height: 34,
                borderRadius: 17,
                marginRight: 30,
                backgroundColor: TOPIC_COLORS[i]![1],
              }}
            />
            <div
              style={{
                display: "flex",
                flex: 1,
                ...display(fitSize(name.replaceAll(" ", "\u00a0"), INNER - 200, 50), {
                  fontWeight: 600,
                  letterSpacing: -1,
                }),
              }}
            >
              {cleanText(name)}
            </div>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: tint }}>{percent}%</div>
          </div>
        ))}
      </div>
    </div>
  )
}

const Persona = ({ recap, i18n, tint, images }: Props) => {
  const persona = adminType(i18n, recap)
  if (!persona) return null

  const title = cleanText(persona.name)
  const { size, maxLines } = fitBlock(title, { width: INNER, height: 520, max: 168, min: 64, lineHeight: 1.06 })

  return (
    <div style={{ ...column, flex: 1, justifyContent: "flex-end" }}>
      {images.avatar && (
        <div style={{ display: "flex", marginBottom: 90 }}>
          <Avatar
            src={images.avatar}
            size={380}
            ring={10}
          />
        </div>
      )}
      <Label tint={tint}>{i18n.t("cards.personaLabel")}</Label>
      <div
        style={{
          ...display(size, {
            display: "block",
            marginTop: 26,
            lineHeight: 1.06,
            lineClamp: maxLines,
            wordBreak: "break-word",
          }),
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "block",
          marginTop: 56,
          marginBottom: 90,
          fontSize: 54,
          fontWeight: 500,
          lineHeight: 1.36,
          lineClamp: 6,
          wordBreak: "break-word",
        }}
      >
        {cleanText(persona.line)}
      </div>
    </div>
  )
}

const LAYOUTS: Record<CardKind, (props: Props) => ReactNode> = {
  cover: Cover,
  views: Views,
  reactions: Reactions,
  post: Post,
  month: Month,
  streak: Streak,
  topics: Topics,
  persona: Persona,
  summary: Summary,
}

const Logo = () => (
  <div style={{ display: "flex", flexWrap: "wrap", width: 60, height: 60 }}>
    {COLORS.logo.map((color, i) => (
      <div
        key={i}
        style={{ display: "flex", width: 16, height: 16, margin: 2, borderRadius: 8, backgroundColor: color }}
      />
    ))}
  </div>
)

export const Brand = () => (
  <div style={{ display: "flex", alignItems: "center" }}>
    <Logo />
    <div style={{ display: "flex", marginLeft: 20, fontFamily: DISPLAY, fontWeight: 600, fontSize: 34 }}>
      {SITE.name}
    </div>
  </div>
)

export const renderCard = async (recap: Recap, kind: CardKind, i18n: I18n, media: RecapMedia): Promise<Buffer> => {
  const [
    bg,
    fonts,
    images,
  ] = await Promise.all([
    background(kind),
    loadFonts(),
    loadImages(recap.data.topReactions, media),
  ])

  const tint = TINT[kind]
  const Layout = LAYOUTS[kind]

  const svg = await satori(
    <div
      style={{
        ...column,
        boxSizing: "border-box",
        width: CARD.width,
        height: CARD.height,
        padding: PAD,
        backgroundColor: INK,
        color: PAPER,
        fontFamily: BODY,
        fontWeight: 500,
      }}
    >
      {bg && (
        <img
          src={bg}
          width={CARD.width}
          height={CARD.height}
          style={{ position: "absolute", left: 0, top: 0 }}
        />
      )}
      <div style={{ ...column, flex: 1, position: "relative" }}>
        <Layout
          recap={recap}
          i18n={i18n}
          tint={tint}
          images={images}
        />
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
        <div style={{ display: "flex", fontSize: recap.username.length > 22 ? 26 : 34, fontWeight: 700 }}>
          @{recap.username}
        </div>
      </div>
    </div>,
    {
      width: CARD.width,
      height: CARD.height,
      fonts,
      loadAdditionalAsset: async (code, segment) => (code === "emoji" ? ((await emojiImage(segment)) ?? []) : []),
    }
  )

  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng()
}
