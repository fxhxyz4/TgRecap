import { localTimeIn, mergeAlbums } from "@recap/shared"
import { Api, errors } from "teleproto"
import type { RawPost, StepNotice } from "@recap/shared"

import { COLLECT } from "../config"
import { RecapError } from "../errors"
import { sleep, withFloodWait } from "./request"
import { toRawPost } from "./to-raw-post"

export type Channel = { entity: Api.Channel; title: string; subscribers: number | null; posts: RawPost[] }

export type OnProgress = (progress: number, step: StepNotice) => Promise<void>
export type Invoke = <R extends Api.AnyRequest>(request: R) => Promise<R["__response"]>

const DAY_S = 86_400

type Options = {
  invoke: Invoke
  username: string
  year: number
  timeZone: string
  signal: AbortSignal
  onProgress: OnProgress
  pauseMs?: number
}

export const resolveChannel = async (username: string, call: Invoke): Promise<Api.Channel> => {
  try {
    const { peer, chats } = await call(new Api.contacts.ResolveUsername({ username }))
    const chat = chats[0]

    if (!(peer instanceof Api.PeerChannel) || !(chat instanceof Api.Channel) || !chat.broadcast) {
      throw new RecapError("notAChannel", { username })
    }

    return chat
  } catch (err) {
    if (err instanceof errors.UsernameNotOccupiedError || err instanceof errors.UsernameInvalidError) {
      throw new RecapError("channelNotFound", { username })
    }

    throw err
  }
}

export const collectChannel = async (options: Options): Promise<Channel> => {
  const { invoke, username, year, timeZone, signal, onProgress, pauseMs = COLLECT.pauseMs } = options
  let progress = 0

  const report = (value: number, step: StepNotice) => {
    progress = value
    return onProgress(value, step)
  }

  const call: Invoke = request =>
    withFloodWait(
      () => invoke(request),
      signal,
      seconds => onProgress(progress, { code: "floodWait", params: { seconds } })
    )

  const collectYear = async (channel: Api.Channel): Promise<RawPost[]> => {
    const localTime = localTimeIn(timeZone)
    const yearStart = Date.UTC(year, 0, 1) / 1000 - DAY_S

    const yearEnd = Math.min(Date.UTC(year + 1, 0, 1) / 1000 + DAY_S, Math.ceil(Date.now() / 1000) + 1)

    const collected: RawPost[] = []
    let offsetId = 0

    for (;;) {
      await sleep(pauseMs, signal)

      const page = await call(
        new Api.messages.GetHistory({
          peer: channel,
          offsetId,
          offsetDate: offsetId === 0 ? yearEnd : 0,
          limit: COLLECT.pageSize,
        })
      )

      if (page instanceof Api.messages.MessagesNotModified) return collected

      let oldest = Infinity
      for (const message of page.messages) {
        if (message instanceof Api.MessageEmpty) continue

        oldest = Math.min(oldest, message.date)
        if (!(message instanceof Api.Message)) continue

        const post = toRawPost(message)
        if (localTime(post.date).year === year) collected.push(post)
      }

      const nextOffset = page.messages.at(-1)?.id
      if (nextOffset === undefined || nextOffset === offsetId || oldest < yearStart) return collected

      offsetId = nextOffset

      const done = Number.isFinite(oldest) ? (yearEnd - oldest) / (yearEnd - yearStart) : 0
      await report(5 + Math.round(Math.min(Math.max(done, 0), 1) * 80), {
        code: "collecting",
        params: { count: collected.length },
      })
    }
  }

  try {
    await report(2, { code: "findingChannel" })

    const channel = await resolveChannel(username, call)

    await sleep(pauseMs, signal)

    const { fullChat } = await call(new Api.channels.GetFullChannel({ channel }))
    const subscribers = fullChat instanceof Api.ChannelFull ? (fullChat.participantsCount ?? null) : null

    const messages = await collectYear(channel)
    const posts = mergeAlbums(messages)
    if (posts.length < COLLECT.minPosts) {
      throw new RecapError("tooFewPosts", { username, year: String(year), min: COLLECT.minPosts })
    }

    return { entity: channel, title: channel.title, subscribers, posts }
  } catch (err) {
    if (err instanceof errors.ChannelPrivateError) throw new RecapError("channelPrivate", { username })
    throw err
  }
}
