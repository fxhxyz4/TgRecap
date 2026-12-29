import { env } from "@recap/shared/env"
import { Logger, TelegramClient } from "teleproto"
import { LogLevel } from "teleproto/extensions/Logger"
import { StringSession } from "teleproto/sessions"

import { RecapError } from "../errors"
import { log } from "../log"

let connecting: Promise<TelegramClient> | null = null

const connect = async (): Promise<TelegramClient> => {
  const apiId = Number(env.TG_API_ID)
  if (!apiId || !env.TG_API_HASH || !env.TG_STRING_SESSION) {
    log.error("Заполни TG_API_ID и TG_API_HASH в .env и получи TG_STRING_SESSION: pnpm tg:login")
    throw new RecapError("notConfigured")
  }

  const logger = new Logger(LogLevel.WARN)
  logger.handler = ({ level, message }) =>
    log[level === LogLevel.ERROR ? "error" : "warn"]({ from: "teleproto" }, message)

  const client = new TelegramClient(new StringSession(env.TG_STRING_SESSION), apiId, env.TG_API_HASH, {
    baseLogger: logger,
    floodSleepThreshold: 0,
    catchUp: false,
  })

  try {
    await client.connect()

    if (!(await client.isUserAuthorized())) {
      log.error("TG_STRING_SESSION недействительна, получи новую: pnpm tg:login")
      throw new RecapError("notConfigured")
    }

    return client
  } catch (err) {
    await client.destroy().catch(() => {})
    throw err
  }
}

export const getClient = (): Promise<TelegramClient> => {
  connecting ??= connect().catch((err: unknown) => {
    connecting = null
    throw err
  })

  return connecting
}

export const resetClient = (): void => {
  const stale = connecting
  connecting = null
  stale?.then(client => client.destroy()).catch(() => {})
}

export const closeClient = async (): Promise<void> => {
  const client = await connecting?.catch(() => null)
  connecting = null
  await client?.destroy()
}
