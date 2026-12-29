import "@recap/shared/env"

import { z } from "zod"

const link = z
  .union([z.literal(""), z.url({ protocol: /^https?$/, error: "нужна полная ссылка, https://..." })])
  .default("")

export const site = z
  .object({
    SITE_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:3100"),
    SITE_GITHUB_URL: link,
    SITE_CHANNEL_URL: link,
  })
  .parse(process.env)

export type SiteLinks = { github: string; channel: string }

export const siteLinks: SiteLinks = { github: site.SITE_GITHUB_URL, channel: site.SITE_CHANNEL_URL }
