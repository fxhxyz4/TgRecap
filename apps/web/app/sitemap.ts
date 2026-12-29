import { db } from "@recap/shared/db"
import type { MetadataRoute } from "next"

import { PATHS } from "@/config/site"
import { site } from "@/lib/site-env"

export const dynamic = "force-dynamic"

const LIMIT = 49_998

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  const recaps = await db.recap.findMany({
    select: { username: true, year: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: LIMIT,
  })

  return [
    { url: new URL(PATHS.home, site.SITE_URL).href },
    { url: new URL(PATHS.channels, site.SITE_URL).href },
    ...recaps.map(({ username, year, createdAt }) => ({
      url: new URL(PATHS.recap(username, year), site.SITE_URL).href,
      lastModified: createdAt,
    })),
  ]
}

export default sitemap
