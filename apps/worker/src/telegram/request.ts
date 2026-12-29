import { setTimeout as delay } from "node:timers/promises"
import { errors } from "teleproto"

import { JOB } from "../config"
import { RecapError } from "../errors"

export const sleep = async (ms: number, signal: AbortSignal): Promise<void> => {
  try {
    await delay(ms, undefined, { signal })
  } catch (err) {
    signal.throwIfAborted()
    throw err
  }
}

export const withFloodWait = async <T>(
  request: () => Promise<T>,
  signal: AbortSignal,
  onWait: (seconds: number) => Promise<void>
): Promise<T> => {
  for (;;) {
    signal.throwIfAborted()
    try {
      return await request()
    } catch (err) {
      if (!(err instanceof errors.FloodWaitError)) throw err

      if (err.seconds * 1000 >= JOB.timeoutMs) {
        throw new RecapError("telegramBusy", { minutes: Math.ceil(err.seconds / 60) })
      }

      await onWait(err.seconds)
      await sleep((err.seconds + 1) * 1000, signal)
    }
  }
}
