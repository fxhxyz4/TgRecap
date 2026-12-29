import sharp from "sharp"

import { COLORS } from "../config/site"

type Rgb = [
  number,
  number,
  number,
]

type Blob = { x: number; y: number; rx: number; ry: number; angle: number; heat: number }
type Scene = { ramp: string[]; blobs: Blob[]; warp: number; seed: number }

const INK = COLORS.ink

const hex = (color: string): Rgb =>
  [
    1,
    3,
    5,
  ].map(i => parseInt(color.slice(i, i + 2), 16)) as Rgb

const flow = (x: number, y: number, seed: number): number => {
  return (
    Math.sin(x * 2.1 + y * 1.3 + seed) * 0.5 +
    Math.sin(x * -1.7 + y * 2.9 + seed * 2.3) * 0.3 +
    Math.sin(x * 4.3 + y * 3.1 + seed * 0.7) * 0.2
  )
}

const rampColor = (ramp: Rgb[], t: number): Rgb => {
  const at = Math.min(Math.max(t, 0), 1) * (ramp.length - 1)
  const i = Math.min(Math.floor(at), ramp.length - 2)

  const k = at - i
  const s = k * k * (3 - 2 * k)

  return [
    0,
    1,
    2,
  ].map(c => ramp[i]![c]! + (ramp[i + 1]![c]! - ramp[i]![c]!) * s) as Rgb
}

const render = async (scene: Scene, width: number, height: number, grain: number) => {
  const ramp = scene.ramp.map(hex)
  const pixels = Buffer.alloc(width * height * 3)

  const aspect = height / width
  let random = scene.seed * 7919 + 1

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const u = px / width

      const v = (py / height) * aspect
      const x = u + flow(u * 2, v * 2, scene.seed) * scene.warp

      const y = v + flow(v * 2 + 5, u * 2, scene.seed + 3) * scene.warp
      let heat = 0
      for (const blob of scene.blobs) {
        const dx = x - blob.x

        const dy = y - blob.y * aspect
        const cos = Math.cos(blob.angle)

        const sin = Math.sin(blob.angle)
        const d = ((dx * cos + dy * sin) / blob.rx) ** 2 + ((dy * cos - dx * sin) / blob.ry) ** 2
        heat += blob.heat * Math.exp(-d)
      }

      random = (random * 48271) % 2147483647

      const noise = (random / 2147483647 - 0.5) * grain
      const color = rampColor(ramp, heat)
      for (let c = 0; c < 3; c++) pixels[(py * width + px) * 3 + c] = Math.min(Math.max(color[c]! + noise, 0), 255)
    }
  }

  return sharp(pixels, { raw: { width, height, channels: 3 } })
}

const HEAT = [
  INK,
  "#4a1420",
  "#d9342b",
  "#ff8a3d",
  "#ffe08a",
  "#c9fff0",
  "#ffffff",
]

const TIDE = [
  INK,
  "#16244f",
  "#2f55e8",
  "#36c5f0",
  "#b8ffcf",
  "#fff6c2",
]

const ACID = [
  INK,
  "#1f3315",
  "#5f9e1c",
  "#d7f24a",
  "#ffd0e4",
  "#ff7ab8",
]

const DUSK = [
  INK,
  "#331a55",
  "#7d4dff",
  "#ff7fc4",
  "#ffc58a",
  "#fff3d6",
]

const cards: Record<string, Scene> = {
  cover: {
    ramp: HEAT,
    warp: 0.13,
    seed: 1,
    blobs: [
      { x: 0.95, y: 0.08, rx: 0.42, ry: 0.2, angle: 0.7, heat: 0.95 },
      { x: -0.04, y: 0.2, rx: 0.2, ry: 0.34, angle: 0.4, heat: 0.75 },
      { x: 0.7, y: 1.05, rx: 0.6, ry: 0.13, angle: -0.1, heat: 0.45 },
    ],
  },
  views: {
    ramp: TIDE,
    warp: 0.16,
    seed: 4,
    blobs: [
      { x: 0.2, y: 0.12, rx: 0.5, ry: 0.22, angle: -0.5, heat: 0.9 },
      { x: 1.0, y: 0.32, rx: 0.2, ry: 0.36, angle: 0.3, heat: 0.75 },
      { x: 0.2, y: 1.05, rx: 0.5, ry: 0.13, angle: 0.1, heat: 0.45 },
    ],
  },
  reactions: {
    ramp: DUSK,
    warp: 0.12,
    seed: 8,
    blobs: [
      { x: 0.5, y: 0.36, rx: 0.52, ry: 0.5, angle: 0, heat: 0.72 },
      { x: 0.05, y: 0.02, rx: 0.3, ry: 0.2, angle: 0.5, heat: 0.5 },
    ],
  },
  post: {
    ramp: ACID,
    warp: 0.17,
    seed: 12,
    blobs: [
      { x: 1.08, y: 0.13, rx: 0.3, ry: 0.46, angle: 0.15, heat: 1.0 },
      { x: -0.12, y: 0.42, rx: 0.16, ry: 0.4, angle: 0, heat: 0.4 },
      { x: 0.8, y: 1.05, rx: 0.5, ry: 0.12, angle: -0.1, heat: 0.35 },
    ],
  },
  month: {
    ramp: HEAT,
    warp: 0.1,
    seed: 17,
    blobs: [
      { x: 0.1, y: 0.02, rx: 0.6, ry: 0.14, angle: 0.15, heat: 0.55 },
      { x: 1.05, y: 0.5, rx: 0.16, ry: 0.4, angle: 0, heat: 0.45 },
    ],
  },
  streak: {
    ramp: TIDE,
    warp: 0.05,
    seed: 23,
    blobs: [
      { x: 0.5, y: 0.42, rx: 0.4, ry: 0.4, angle: 0, heat: 1.0 },
    ],
  },
  topics: {
    ramp: DUSK,
    warp: 0.14,
    seed: 31,
    blobs: [
      { x: 0.95, y: 0.02, rx: 0.4, ry: 0.14, angle: 0.3, heat: 0.42 },
      { x: 0.02, y: 1.02, rx: 0.5, ry: 0.2, angle: 0.2, heat: 0.4 },
    ],
  },
  persona: {
    ramp: TIDE,
    warp: 0.15,
    seed: 41,
    blobs: [
      { x: 0.5, y: 0.2, rx: 0.5, ry: 0.36, angle: 0.2, heat: 0.8 },
      { x: 1.02, y: 0.9, rx: 0.3, ry: 0.2, angle: 0.4, heat: 0.4 },
    ],
  },
  summary: {
    ramp: DUSK,
    warp: 0.18,
    seed: 29,
    blobs: [
      { x: 0.15, y: 0.08, rx: 0.5, ry: 0.24, angle: 0.4, heat: 0.95 },
      { x: 0.95, y: 0.2, rx: 0.26, ry: 0.34, angle: 0.2, heat: 0.75 },
    ],
  },
}

const auraBlobs: Blob[] = [
  { x: 0.02, y: 0.05, rx: 0.26, ry: 0.2, angle: 0.7, heat: 0.75 },
  { x: 0.98, y: 0.25, rx: 0.16, ry: 0.3, angle: 0.3, heat: 0.8 },
  { x: 0.25, y: 1.02, rx: 0.4, ry: 0.1, angle: -0.1, heat: 0.45 },
]

const stages: Record<string, { ramp: string[]; seed: number }> = {
  heat: {
    ramp: [
      INK,
      "#3d1019",
      "#a82a24",
      "#ff6a35",
    ],
    seed: 2,
  },
  tide: {
    ramp: [
      INK,
      "#141f45",
      "#2747c4",
      "#35a9e8",
    ],
    seed: 6,
  },
  dusk: {
    ramp: [
      INK,
      "#2c1748",
      "#6a3fd6",
      "#e868b4",
    ],
    seed: 9,
  },
  acid: {
    ramp: [
      INK,
      "#1b2d12",
      "#4c7f18",
      "#a9cc35",
    ],
    seed: 13,
  },
}

const preview: Scene = {
  ramp: HEAT,
  warp: 0.12,
  seed: 43,
  blobs: [
    { x: 1.0, y: 0.12, rx: 0.3, ry: 0.34, angle: 0.5, heat: 0.8 },
    { x: 0.72, y: 1.12, rx: 0.4, ry: 0.13, angle: -0.1, heat: 0.45 },
  ],
}

await Promise.all([
  (await render(preview, 1200, 630, 20)).jpeg({ quality: 82 }).toFile("assets/bg/preview.jpg"),
  ...Object.entries(stages).map(async ([name, { ramp, seed }]) =>
    (await render({ ramp, seed, warp: 0.14, blobs: auraBlobs }, 1280, 800, 14))
      .webp({ quality: 70 })
      .toFile(`public/stage/${name}.webp`)
  ),
  ...Object.entries(cards).map(async ([name, scene]) =>
    (await render(scene, 1080, 1920, 26)).jpeg({ quality: 82 }).toFile(`assets/bg/${name}.jpg`)
  ),
  (
    await render(
      {
        ramp: [
          INK,
          "#2c1030",
          "#7a1c42",
          "#c9392f",
          "#ff7a3d",
        ],
        warp: 0.12,
        seed: 2,
        blobs: auraBlobs,
      },
      1600,
      1000,
      16
    )
  )
    .webp({ quality: 70 })
    .toFile("public/aura-dark.webp"),
  (
    await render(
      {
        ramp: [
          "#f7f2ee",
          "#ffd9c2",
          "#ff9f7a",
          "#ffb1cf",
          "#cfd6ff",
          "#e9fff6",
        ],
        warp: 0.12,
        seed: 2,
        blobs: auraBlobs,
      },
      1600,
      1000,
      12
    )
  )
    .webp({ quality: 70 })
    .toFile("public/aura-light.webp"),
  (
    await render(
      {
        ramp: [
          "#ff5a3c",
          "#ff8a3d",
          "#ffd36b",
          "#ff8fc0",
          "#a884ff",
          "#ff5a3c",
        ],
        warp: 0.22,
        seed: 5,
        blobs: [
          { x: 0.15, y: 0.4, rx: 0.3, ry: 0.4, angle: 0.5, heat: 0.9 },
          { x: 0.75, y: 0.5, rx: 0.3, ry: 0.35, angle: -0.4, heat: 1 },
        ],
      },
      800,
      400,
      0
    )
  )
    .webp({ quality: 80 })
    .toFile("public/heat.webp"),
])
