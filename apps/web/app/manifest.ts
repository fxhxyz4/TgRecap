import type { MetadataRoute } from "next"

import { COLORS, PATHS, SITE } from "@/config/site"

const manifest = (): MetadataRoute.Manifest => {
  return {
    id: "/",
    name: SITE.title,
    short_name: SITE.name,
    description: SITE.tagline,
    lang: SITE.lang,
    start_url: PATHS.home,
    display: "standalone",
    background_color: COLORS.ink,
    theme_color: COLORS.ink,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}

export default manifest
