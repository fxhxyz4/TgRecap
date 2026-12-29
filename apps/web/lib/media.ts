import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { env } from "@recap/shared/env"

export const readMedia = (path: string): Promise<Buffer | null> => readFile(join(env.MEDIA_DIR, path)).catch(() => null)
