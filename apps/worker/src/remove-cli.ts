import { createInterface } from "node:readline/promises"
import { parseArgs } from "node:util"
import { usernameSchema } from "@recap/shared"
import { db } from "@recap/shared/db"

import { findChannel, removeChannel } from "./remove"

const USAGE = `Использование:
  pnpm recap:delete <username>           удалить рекапы канала
  pnpm recap:delete <username> --block   удалить и запретить собирать снова
  pnpm recap:unblock <username>          снять запрет
  pnpm recap:unblock                     показать запрещённые каналы
Флаг --yes пропускает вопрос.`

const confirm = async (question: string): Promise<boolean> => {
  if (!process.stdin.isTTY) {
    console.error("Нет терминала для подтверждения. Добавь --yes, если уверен.")
    return false
  }

  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  const answer = await terminal.question(`${question} [y/N] `).finally(() => terminal.close())

  return /^(y|yes|д|да|т|так)$/i.test(answer.trim())
}

const remove = async (username: string, block: boolean, yes: boolean): Promise<void> => {
  const { recaps, running, blocked } = await findChannel(username)
  if (running) throw new Error(`@${username} прямо сейчас собирается. Подожди, пока сбор закончится, и повтори.`)

  if (recaps.length === 0 && (!block || blocked)) {
    console.log(`Рекапов @${username} нет${blocked ? ", собирать его уже запрещено" : ""}.`)
    return
  }

  for (const { year, title, images } of recaps) console.log(`${year}: ${title}, картинок: ${images}`)
  if (recaps.length === 0) console.log(`Рекапов @${username} нет, будет только запрет.`)

  if (!yes && !(await confirm(block ? `Удалить и запретить собирать @${username}?` : `Удалить @${username}?`))) {
    console.log("Ничего не изменено.")
    return
  }

  await removeChannel(username, recaps, block)
  console.log(`Готово: удалено рекапов ${recaps.length}${block ? ", сбор запрещён" : ""}.`)
}

const unblock = async (username: string | undefined): Promise<void> => {
  if (username) {
    const { count } = await db.block.deleteMany({ where: { username } })
    console.log(count > 0 ? `@${username} снова можно собирать.` : `@${username} не был запрещён.`)

    return
  }

  const blocks = await db.block.findMany({ orderBy: { createdAt: "asc" } })
  console.log(blocks.length > 0 ? blocks.map(block => `@${block.username}`).join("\n") : "Запрещённых каналов нет.")
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { block: { type: "boolean" }, yes: { type: "boolean" } },
  })

  const [
    command,
    name,
    ...rest
  ] = positionals

  const username = name === undefined ? undefined : usernameSchema.safeParse(name).data
  if (rest.length > 0 || (name !== undefined && !username)) throw new Error(USAGE)

  if (command === "unblock") await unblock(username)
  else if (command === "delete" && username) await remove(username, values.block ?? false, values.yes ?? false)
  else throw new Error(USAGE)
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await db.$disconnect()
}
