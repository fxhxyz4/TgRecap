import { existsSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { z } from "zod"

const findRoot = (): string => {
  let dir = process.cwd()
  while (!existsSync(join(dir, "pnpm-workspace.yaml"))) {
    const parent = dirname(dir)
    if (parent === dir) throw new Error("Не найден корень проекта (pnpm-workspace.yaml)")
    dir = parent
  }
  return dir
}

const root = findRoot()
const envFile = join(root, ".env")
if (existsSync(envFile)) process.loadEnvFile(envFile)

const isTimeZone = (timeZone: string): boolean => {
  try {
    return Boolean(new Intl.DateTimeFormat("en", { timeZone }))
  } catch {
    return false
  }
}

const parsed = z
  .object({
    DATABASE_URL: z.string().startsWith("file:"),
    TG_API_ID: z.string().default(""),
    TG_API_HASH: z.string().default(""),
    TG_STRING_SESSION: z.string().default(""),
    DEEPSEEK_API_KEY: z.string().trim().default(""),
    DEEPSEEK_BASE_URL: z.url().default("https://api.deepseek.com"),
    DEEPSEEK_MODEL: z.string().min(1).default("deepseek-flash"),
    RECAP_LIMIT_PER_HOUR: z.coerce.number().int().positive().default(5),
    MEDIA_DIR: z.string().min(1).default("./data/media"),
    MEDIA_LIMIT_MB: z.coerce.number().positive().default(2048),
    RECAP_TTL_HOURS: z.coerce.number().positive().default(24),
    RECAP_TZ: z.string().default("Europe/Kyiv").refine(isTimeZone, "неизвестный часовой пояс"),
  })
  .parse(process.env)

export const env = {
  ...parsed,
  DATABASE_URL: `file:${resolve(root, "prisma", parsed.DATABASE_URL.slice("file:".length))}`,
  MEDIA_DIR: resolve(root, parsed.MEDIA_DIR),
}
