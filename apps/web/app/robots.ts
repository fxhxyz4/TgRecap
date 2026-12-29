import type { MetadataRoute } from "next"

import { site } from "@/lib/site-env"

export const dynamic = "force-dynamic"

const robots = (): MetadataRoute.Robots => {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: new URL("/sitemap.xml", site.SITE_URL).href,
  }
}

export default robots
