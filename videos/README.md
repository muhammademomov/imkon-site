# Ролики FourEM

Шесть вертикальных роликов (1080×1920, 15 секунд) по направлениям студии. Сделаны на Remotion.

| Ролик | О чём |
|---|---|
| `Sites` | Сайты и интернет-магазины |
| `Bots` | Telegram-боты |
| `CRM` | CRM и автоматизация заявок |
| `Warehouse` | Склад и учёт |
| `Cargo` | Карго и логистика |
| `Apps` | Приложения и отчёты |

## Как поменять

- Тексты (заставка, заголовок, выгоды, призыв): `src/Root.tsx`.
- Интерфейс на экране телефона: `src/screens.tsx`.
- Общий шаблон, цвета, кнопка с ботом: `src/kit.tsx`.
- Шрифты Geologica и Onest лежат в `public/fonts`, интернет для рендера не нужен.

## Запуск

```bash
npm install
npx remotion studio                      # предпросмотр
npx remotion render src/index.ts CRM out/FourEM-CRM.mp4
```

В `remotion.config.ts` указан Chromium облачной среды. На своём компьютере удалите строку `setBrowserExecutable`.
