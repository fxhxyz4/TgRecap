<div align="center">
<h1>TgRecap</h1>
  
[![CI](https://github.com/fxhxyz4/TgRecap/actions/workflows/ci.yml/badge.svg)](https://github.com/fxhxyz4/TgRecap/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-22-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/next.js-16-000000?logo=nextdotjs&logoColor=white)
![Docker](https://img.shields.io/badge/docker-compose-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/github/license/fxhxyz4/TgRecap)
</div>

_Year in review for public Telegram channels. Enter a `@username` and get a set of story cards: views, favourite reactions, the most popular post, the longest streak, what the channel was about, and what kind of admin runs it, from Flooder to Gigachad._

<div align="center">
  <a href="https://tgrecap.lol"><img src="./assets/img/web_btn.png" width="160" alt="Website"></a>&nbsp;<a href="https://t.me/tgrecap"><img src="./assets/img/tg_btn.png" width="160" alt="Telegram"></a>
</div>

#

No Telegram login for visitors, no subscriptions, no ads, no tracking.

![Recap cards](assets/cards.webp)

## Screenshots

The channel in the screenshots is made up.

| Home, dark | Home, light |
| --- | --- |
| ![Home page, dark theme](assets/home.webp) | ![Home page, light theme](assets/home-light.webp) |

![Story with recap cards](assets/story.webp)

## How it works

Post texts are not stored: the database keeps only totals, IDs of the top posts and previews of up to 200 characters. If the AI step fails, the recap is still built, just without the AI.

| Part | Stack |
| --- | --- |
| `apps/web` | Next.js, Tailwind CSS, motion, satori + resvg for the cards |
| `apps/worker` | teleproto (Telegram), DeepSeek through the `openai` client, sharp |
| `packages/shared` | zod schemas, metrics, database client |
| `prisma` | SQLite schema |

## Setup

You need:

- a Telegram `api_id` and `api_hash` from [my.telegram.org](https://my.telegram.org), preferably for a separate account
- a [DeepSeek](https://platform.deepseek.com) API key (optional: without it there are no AI cards)

```sh
git clone https://github.com/fxhxyz4/TgRecap.git && cd TgRecap
cp .env.example .env
```

Put `TG_API_ID`, `TG_API_HASH` and `DEEPSEEK_API_KEY` into `.env`, then choose one of the two ways to run.

### Docker

```sh
docker compose build
docker compose run --rm worker pnpm tg:login   # prints TG_STRING_SESSION, put it into .env
docker compose up -d
```

Open http://localhost:3100. If the port is taken: `WEB_PORT=8080 docker compose up -d`.

The database and images are kept in `./data`. The port is open only on the local machine.

### On a server

On a server, point the domain at the server, open ports 80 and 443, clone the repository into `~/tgrecap` and fill in `.env`, including `SITE_DOMAIN`.

```sh
bash deploy/setup.sh   # Docker, swap, daily database backup; then log in again
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Caddy gets the HTTPS certificate by itself. With another reverse proxy, make it append the client address to `X-Forwarded-For`: the rate limits rely on it.

### Without Docker

Node.js 22+ and pnpm 10.

```sh
pnpm i
pnpm tg:login   # prints TG_STRING_SESSION, put it into .env
pnpm db:push
pnpm dev
```

## Commands

| What | Command |
| --- | --- |
| Web and worker in development mode | `pnpm dev` |
| Collect a channel in the terminal, print JSON | `pnpm recap:cli <username> [year]` |
| Delete a channel's recaps | `pnpm recap:delete <username>` |
| Delete and forbid collecting again | `pnpm recap:delete <username> --block` |
| List forbidden channels, or allow one again | `pnpm recap:unblock [username]` |
| Type check | `pnpm typecheck` |
| Tests | `pnpm test` |
| Format the code | `pnpm format` |
| Production build | `pnpm build` |

In Docker, put `docker compose exec worker` in front of the `recap:*` commands.

## Settings

| Variable | Default | Meaning |
| --- | --- | --- |
| `DEEPSEEK_MODEL` | `deepseek-flash` | model for the AI part |
| `MEDIA_LIMIT_MB` | `2048` | size limit of the image folder; the least recently viewed go first |
| `RECAP_TTL_HOURS` | `24` | how long a recap stays fresh before it can be collected again |
| `RECAP_LIMIT_PER_HOUR` | `5` | new recaps per hour from one IP address |
| `RECAP_TZ` | `Europe/Kyiv` | time zone for months, weekdays and hours |
| `SITE_URL` | `http://localhost:3100` | public address, used in link previews and the sitemap |
| `SITE_DOMAIN` | empty | domain for the server setup |
| `SITE_ALIASES` | `www.` + domain | other addresses that redirect to it |
| `SITE_GITHUB_URL`, `SITE_CHANNEL_URL` | empty | links in the header and footer |

The full list is in [.env.example](.env.example).

## Limits

- Public channels only, with at least 10 posts in the year.
- The AI sees text, not pictures, and it can be wrong.

## License

[MIT](LICENSE.md). Fonts [Unbounded](apps/web/assets/fonts/OFL-unbounded.txt), [Onest](apps/web/assets/fonts/OFL-onest.txt) and symbols from [Noto](apps/web/assets/fonts/OFL-noto.txt) are under the SIL Open Font License 1.1. Emoji graphics are from [Twemoji](https://github.com/jdecked/twemoji), CC BY 4.0.

This project is not affiliated with Telegram.
