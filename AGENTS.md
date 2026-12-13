# CryptoFeeCalc Frontend (Nuxt 3)

## Обзор
- Nuxt 3 (Vue 3, SSR), TypeScript.
- Интерфейс калькулятора комиссий TRON.

## Ключевые файлы
- `pages/index.vue` — форма, запрос к API, вывод результата.
- `components/FeedbackForm.vue` — форма обратной связи (Turnstile, `POST /api/feedback`).
- `types/api.ts` — общие типы API (синхронизируются из backend).
- `types/turnstile.d.ts` — типы браузерного API Turnstile.
- `nuxt.config.ts` — конфигурация Nuxt, runtime config.
- `scripts/generate-robots.js` — генерация robots.txt.
- `public/` — статические ассеты.

## Переменные окружения
- `NUXT_PUBLIC_API_BASE` — base URL API.
- `NUXT_PUBLIC_TURNSTILE_SITE_KEY` — site key Turnstile для формы отзывов (без него форма скрыта).

## Скрипты
- `npm run dev` — локальная разработка.
- `npm run build` — production build.
- `npm run start` — preview.
- `npm run type-check` — проверка типов.

## Важно
- `types/api.ts` обновляется из репозитория API при коммитах в `cryptofeecalc-api`.
