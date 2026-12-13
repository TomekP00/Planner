# Daily.

Daily. is a personal, offline-first planner and habit tracker with a Polish
interface. The primary target is iPhone 16 Pro. The app also runs in desktop
browsers.

Phase 03 adds versioned IndexedDB storage, business logic and reactive queries.
The installed app retains the Phase 02 preview until the next integration phase. See [PROJECT_SPEC.md](PROJECT_SPEC.md) for product requirements and
[AGENTS.md](AGENTS.md) for development rules.

## Try the preview

- On **Dzisiaj**, select a weekday, check a task or undo a completion. The
  daily percentage uses only the five sample tasks. Weekly goals have separate
  progress. Resetting the sample abstinence counter requires confirmation.
- **Dodaj nową aktywność** opens a sheet with four activity types. Selecting
  one closes the sheet. Forms and drag-and-drop are deferred.
- **Kalendarz** and **Statystyki** show empty states. In **Ustawienia**, use
  **Tryb ciemny** to change the theme. Light is the default.
- All planner examples come from [fixtures.ts](src/features/planner/fixtures.ts).
  React holds the preview state until you leave Today, reload or start a new day.
  Only the theme is saved, under `daily.theme` in localStorage. The preview
  never opens or seeds `DailyDB`.

View the 402px WebKit screenshots in [light](docs/screenshots/today-light-402.png)
and [dark](docs/screenshots/today-dark-402.png) mode.

## Get started

Use Node.js 24 and npm 11. Run the following in the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The development server keeps the service
worker disabled so cached files do not interfere with development.

| URL           | Screen     |
| ------------- | ---------- |
| `/`           | Dzisiaj    |
| `/calendar`   | Kalendarz  |
| `/statistics` | Statystyki |
| `/settings`   | Ustawienia |

## Commands

| Command                | Purpose                                                               |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run dev`          | Start Vite with hot reload                                            |
| `npm run build`        | Type-check and create the production PWA in `dist/`                   |
| `npm run preview`      | Serve the existing production build locally                           |
| `npm run lint`         | Check code with ESLint and fail on warnings                           |
| `npm run format`       | Format source files and documentation with Prettier                   |
| `npm run format:check` | Check formatting without writing files                                |
| `npm run typecheck`    | Check the application, configuration and tests with strict TypeScript |
| `npm test`             | Run the domain, repository, hook and UI tests once                    |
| `npm run test:watch`   | Rerun unit tests on changes                                           |
| `npm run test:e2e`     | Build and test the production shell with Playwright                   |

Install the Playwright browsers once after setup and again when the Playwright
version changes.

```sh
npx playwright install --only-shell chromium webkit
npm run test:e2e
```

Playwright starts and closes a local Vite preview. The tests exercise direct
links, history, offline page loads, theme storage, fixture interactions, dialogs
and layout in Chromium and WebKit with the iPhone 16 Pro profile. The layout
checks use widths of 320, 375, 402, 430, 768 and 1440 CSS pixels. Emulation
does not cover installation on a physical iPhone.

## Check offline behavior

1. Run `npm run build`, then `npm run preview`.
2. Open the preview on localhost while online and wait for the service worker
   to activate.
3. Switch the browser network to offline. Open a different route and reload.
   The Polish heading, navigation and local assets should still appear.

For a real device, serve `dist/` over HTTPS at the origin root. Configure the
static host to fall back to `index.html` for application routes so direct links
work before the first service worker installation. On iPhone, open that URL in
Safari and use **Share → Add to Home Screen**. The generated manifest uses
placeholder PNG icons. No runtime network services are required.

## Code layout

- `src/main.tsx` mounts React and BrowserRouter. `src/app/router/routes.ts`
  supplies the routes and bottom navigation used by `src/App.tsx`.
- `src/features/` contains the planner, calendar, statistics and settings pages.
  The week selector uses local calendar dates and starts on Monday.
- `src/components/layout/` contains the shell, headers and navigation. The
  main area scrolls independently so actions and tabs stay reachable.
- `src/components/ui/` provides buttons, fields, cards, progress indicators,
  headings, badges, empty states and dialogs. Native modal dialogs handle
  focus and make background controls inert. Motion animates entry and exit.
- `src/styles/variables.scss` declares typography, spacing and layout tokens.
  The files in `src/styles/themes/` assign semantic colors and shadows. SCSS
  Modules consume these variables. `src/app/theme.ts` applies the stored
  preference before React mounts and updates the browser theme color.
- [db.ts](src/database/db.ts) declares the seven stores in `DailyDB` version 1.
  [Repositories](src/database/repositories/) own validation and transactions.
  Raw activity rows hold the original schedule. Use `getActivityHistory(id)`
  for a full history or `readDay(date)` for the effective day view.
- [Domain functions](src/domain/) resolve schedules, exceptions, progress and
  streaks using explicit [local dates](src/utils/localDate.ts). See the
  [history rules](PROJECT_SPEC.md#local-data-and-history) before making changes.
- [usePlanner.ts](src/hooks/usePlanner.ts) exports `useDayView`, `useActivities`,
  `useCategories` and `useActivityStreak`. The hooks subscribe to Dexie directly.
  Repository and hook tests run against isolated fake-indexeddb instances.
- `src/App.test.tsx` covers routing with Vitest, React Testing Library and
  happy-dom. `e2e/` contains the production browser checks.

## Dependencies

React, React Router, Lucide React, Sass, date-fns, Motion, Vite and
vite-plugin-pwa provide the current shell. Dexie and dexie-react-hooks provide
the planner data layer. Zustand, dnd-kit
(`@dnd-kit/react`) and Recharts are installed for later phases. Recharts uses
`react-is` at the matching React version.

TypeScript stays on 6.x to satisfy the installed typescript-eslint peer range.
The npm override for `workbox-build` selects a patched `glob` for service worker
generation. Revisit it when Workbox updates its dependency. Exact package
versions are recorded in [package-lock.json](package-lock.json).
