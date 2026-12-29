import { existsSync } from "node:fs"
import { createInterface } from "node:readline/promises"
import { TelegramClient } from "teleproto"
import { StringSession } from "teleproto/sessions"

if (existsSync(".env")) process.loadEnvFile(".env")
const apiId = Number(process.env.TG_API_ID)
const apiHash = process.env.TG_API_HASH

if (!apiId || !apiHash) {
  console.error("Заполни TG_API_ID и TG_API_HASH в .env (https://my.telegram.org)")
  process.exit(1)
}

const rl = createInterface({ input: process.stdin, output: process.stdout })

const session = new StringSession("")
const client = new TelegramClient(session, apiId, apiHash, { connectionRetries: 3 })

await client.start({
  phoneNumber: () => rl.question("Телефон служебного аккаунта: "),
  phoneCode: () => rl.question("Код из Telegram: "),
  password: () => rl.question("Пароль 2FA: "),
  onError: err => console.error(err.message),
})

console.log("\nВставь в .env:\n")
console.log(`TG_STRING_SESSION=${session.save()}`)

rl.close()
await client.destroy()

process.exit(0)
