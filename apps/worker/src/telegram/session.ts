import { Api } from "teleproto"
import type { TelegramClient } from "teleproto"

import { RecapError } from "../errors"
import { getClient, resetClient } from "./client"
import type { Invoke } from "./collect"

export type Telegram = {
  invoke: Invoke
  avatar: (channel: Api.Channel) => Promise<Buffer | null>
  download: (media: Api.TypeMessageMedia, thumb?: Api.TypePhotoSize) => Promise<Buffer | null>
}

const toBuffer = (file: string | Buffer | undefined) => (Buffer.isBuffer(file) && file.length > 0 ? file : null)

export const telegramOf = (client: TelegramClient, signal: AbortSignal): Telegram => {
  return {
    invoke: request => client.invoke(request, undefined, { abortSignal: signal }),
    avatar: async channel => toBuffer(await client.downloadProfilePhoto(channel, { isBig: true, signal })),
    download: async (media, thumb) => toBuffer(await client.downloadMedia(media, { thumb, signal })),
  }
}

export const withTelegram = async <T>(
  timeoutMs: number,
  work: (telegram: Telegram, signal: AbortSignal) => Promise<T>
): Promise<T> => {
  const controller = new AbortController()

  const { signal } = controller
  const stopped = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true })
  })

  const timer = setTimeout(() => {
    controller.abort(new RecapError("timeout"))
    resetClient()
  }, timeoutMs)

  const run = async () => {
    const client = await getClient()
    signal.throwIfAborted()

    return work(telegramOf(client, signal), signal)
  }

  try {
    return await Promise.race([run(), stopped])
  } finally {
    clearTimeout(timer)
  }
}
