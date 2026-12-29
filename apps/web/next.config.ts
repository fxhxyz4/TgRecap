import { join } from "node:path"
import type { NextConfig } from "next"

const config: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  experimental: { agentUpgrade: false },
  images: { unoptimized: true },
  output: "standalone",
  outputFileTracingRoot: join(import.meta.dirname, "../.."),
  outputFileTracingIncludes: {
    "/**": [
      "./assets/**",
      "./node_modules/@twemoji/svg/*.svg",
      "../../pnpm-workspace.yaml",
    ],
  },
  transpilePackages: ["@recap/shared"],
  serverExternalPackages: [
    "@prisma/client",
    "@resvg/resvg-js",
    "sharp",
  ],
}

export default config
