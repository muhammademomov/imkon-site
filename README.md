# FourEM

Сайт студии FourEM: сайты, Telegram-боты, автоматизация, склад и учёт, приложения.

Один файл `public/index.html`, без сборки. Языки: таджикский, русский, английский.

## Как поменять

- Telegram-ник: константа `TELEGRAM` в начале скрипта в `public/index.html`.
- Тексты: объект `I18N` (ключи `ru`, `tj`, `en`).

## Публикация

Cloudflare Workers собирает сайт из ветки `main` автоматически: каждый пуш публикуется сам.
Настройки в `wrangler.jsonc`, публикуется только папка `public/`.

## Заявки в Telegram

Форма на сайте отправляет заявку на `/api/lead`, а воркер (`src/worker.js`) пересылает её ботом в Telegram.
Если бот не настроен или Telegram не ответил, форма копирует текст и открывает чат по нику `TELEGRAM`.

Секреты задаются в Cloudflare: Workers & Pages → `imkon-site` → Settings → Variables and Secrets (тип Secret):

- `BOT_TOKEN` — токен бота от @BotFather;
- `CHAT_ID` — кому присылать заявки (несколько через запятую). Узнать свой: написать боту `/start`
  и открыть `https://api.telegram.org/bot<токен>/getUpdates`, там `message.chat.id`.

Токен в репозиторий не кладём.
