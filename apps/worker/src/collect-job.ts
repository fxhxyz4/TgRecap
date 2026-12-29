import { env } from "@recap/shared/env"

import { collectChannel } from "./telegram/collect"
import type { Channel, OnProgress } from "./telegram/collect"
import type { Telegram } from "./telegram/session"

export const collect = (
  telegram: Telegram,
  signal: AbortSignal,
  username: string,
  year: number,
  onProgress: OnProgress
): Promise<Channel> => {
  return collectChannel({ invoke: telegram.invoke, username, year, timeZone: env.RECAP_TZ, signal, onProgress })
}
