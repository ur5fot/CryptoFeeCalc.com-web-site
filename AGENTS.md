# CryptoFeeCalc Frontend (Nuxt 3)

## Обзор
- Nuxt 3 (Vue 3, SSR), TypeScript.
- Интерфейс калькулятора комиссий TRON.

## Ключевые файлы
- `components/FeeCalculatorPage.vue` — страница калькулятора: форма, запрос к API, вывод результата, мета-теги. Принимает заголовок, текст, актив по умолчанию и FAQ; текст гайда идёт в слот.
- `pages/*.vue` — главная и поисковые страницы (`/usdt-trc20-fee`, `/tron-energy-calculator`, `/tron-multisig-fee`, `/why-usdt-fee-doubles`), каждая на `FeeCalculatorPage`.
- `utils/pages.ts` — список страниц для блока ссылок «More about TRON fees». Новую страницу добавлять сюда и в `public/sitemap.xml`.
- `components/FeedbackForm.vue` — форма обратной связи (Turnstile, `POST /api/feedback`).
- `components/McpConnect.vue` — блок на главной: как подключить MCP-сервер к ИИ-агенту. Адрес, команда и ссылки установки лежат в `utils/mcp.ts`.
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
