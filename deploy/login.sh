#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
umask 077
output="$(mktemp)"
trap 'rm -f "$output"' EXIT

docker compose run --rm --no-deps -T worker pnpm -s tg:login | tee "$output"
session="$(grep -oE '^TG_STRING_SESSION=.+' "$output" | tr -d '\r' || true)"
if [ -z "$session" ]; then
  echo "Вход не удался, запусти команду ещё раз."
  exit 1
fi

sed -i '/^TG_STRING_SESSION=/d' .env
echo "$session" >> .env
clear
echo "Вход выполнен, ключ сохранён. Запускаю сборщик."
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d worker web caddy
