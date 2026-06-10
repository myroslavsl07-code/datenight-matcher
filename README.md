# DateNight Show Matcher 🎬

CLI-приложение, которое подбирает сериал для совместного просмотра на свидании по Instagram-профилю. Использует Anthropic Claude (3.5 Sonnet) и MCP-сервер для проверки доступности на стриминговых платформах.

## Архитектура

```
Orchestrator
   ├─ instaReader      → читает mock-профиль Instagram
   ├─ profiler         → Claude: текст профиля → психографический JSON
   ├─ showMatcher      → Claude: psycho + каталог → топ-3 сериала
   └─ streamingChecker → MCP stdio-клиент → check_streaming → фильтрация
                        (до 2 итераций переподбора через showMatcher)
   ↓
Presenter (Claude) → красивый текстовый вывод для консоли
```

Все межагентные данные передаются как JSON. Финальный пресентер форматирует ответ с эмодзи и аргументацией.

## Требования

- Node.js 18+
- npm
- Ключ Anthropic API в `.env` (поле `ANTHROPIC_API_KEY`)

## Установка и запуск

```bash
npm install
npm start -- /get-show @username
```

Пример:

```bash
npm start -- /get-show @art_girl
```

## Доступные mock-профили

- `@art_girl` — художница, slow-living, эстетика
- `@tech_babe` — software engineer, AI, sci-fi
- `@fitness_queen` — фитнес-тренер, wellness, йога
- `@travel_vibes` — путешественница, авантюризм

Если ник не найден — будет выбран случайный из этих четырёх.

## Структура проекта

```
datenight-matcher/
├── src/
│   ├── index.ts                 # точка входа CLI
│   ├── orchestrator.ts          # последовательный pipeline + presenter
│   ├── agents/
│   │   ├── instaReader.ts       # mock-чтение профиля
│   │   ├── profiler.ts          # psychographic-анализ через Claude
│   │   ├── showMatcher.ts       # подбор топ-3 сериала
│   │   └── streamingChecker.ts  # MCP-клиент + reroll-логика
│   ├── mcp/
│   │   └── streamingServer.ts   # MCP stdio-сервер с tool check_streaming
│   ├── data/
│   │   ├── mockProfiles.ts      # 4 mock-профиля
│   │   └── catalog.json         # 20 сериалов с метаданными
│   └── utils/
│       └── json.ts              # безопасный JSON-парсер (strip markdown)
├── .env                         # ANTHROPIC_API_KEY
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Скрипты npm

- `npm start -- /get-show @username` — запуск через tsx
- `npm run build` — компиляция TypeScript в `dist/`

## Примечание

- **Instagram-чтение полностью mock-овое** — реальный Instagram API не используется. Профили захардкожены в `src/data/mockProfiles.ts`.
- **Проверка стримингов работает только для Netflix и HBO** — это упрощённый каталог из 20 сериалов в `src/data/catalog.json`. Остальные платформы не учитываются.
- Часть сериалов в каталоге специально не доступна ни на одной платформе — чтобы протестировать reroll-логику в `streamingChecker`.
