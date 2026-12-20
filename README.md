# Daily.

Daily. is a personal, offline-first planner and habit tracker with a Polish
interface. The primary target is iPhone 16 Pro. The app also runs in desktop
browsers.

Version 1.0.0 includes four planning screens, manual JSON backups and
controlled application updates. A fresh installation starts empty. Daily.
works offline after the service worker caches the app. See
[PROJECT_SPEC.md](PROJECT_SPEC.md) for product requirements and
[AGENTS.md](AGENTS.md) for development rules.

## Use the planner

- Tap the bottom tabs or swipe left or right to move one screen at a time
  between **Dzisiaj**, **Kalendarz**, **Statystyki** and **Ustawienia**.
  Start away from the screen edges, drag handles and charts.
- On **Dzisiaj**, choose **Dodaj nową aktywność**. Pick a daily task,
  selected weekdays, a weekly goal or an abstinence habit. Use **Kategoria**
  to select or create a category. Positive streaks are opt-in. Expand the
  optional fields to add a description, priority or icon.
- Choose a day in the current week to see its plan. Use **Dzisiaj** in the
  header to return. You can correct past dates. Future checkboxes and relapse
  actions stay disabled.
- Check mandatory tasks to move them to **Wykonane zadania**. Uncheck to
  restore them. A weekly goal's plus and check button toggles one completion
  for the selected date, even after reaching the target.
- Use the circular arrow on a postanowienie to record a relapse. Confirm the
  date, or cancel. To undo, select that day and use **Cofnij reset serii**
  in the activity's three-dot menu.
- The menu also offers editing, skipping a single task and archiving.
  **Przywróć** restores a skipped occurrence. Archive takes effect today and
  preserves history. Use **Ustawienia → Archiwum** to restore an activity.
- To reorder a section with at least two items, drag the dotted handle.
  Touch and mobile emulation support both direct dragging and pressing
  and holding first. Swipe outside the handle to scroll. On the keyboard, focus a handle,
  press Space, use the arrows and press Space again. Escape cancels.
- In **Ustawienia → Wygląd**, switch between **Jasny** (default) and **Ciemny**.
  The change applies immediately and survives reload when browser storage is available.

## Browse and correct activity history

- Open **Kalendarz** to see the current month. Switch to **Tydzień** for
  the selected week. The arrows move one period and **Dzisiaj** opens the Today
  planner on the current local date. Select an adjacent month's date to open that month.
- Keyboard users can move by day or week with the arrow keys, jump to Monday
  or Sunday with Home and End, and change periods with Page Up and Page Down.
- Each date shows progress for mandatory tasks. The symbol and background
  match the legend. A dot marks today and a solid fill marks the selection.
  Future dates show planned counts. The calendar has no add or drag controls.
- Correct a task with its checkbox. Use the calendar-minus button to skip
  one occurrence and **Przywróć** to restore it. The weekly goal strip toggles
  individual eligible dates without changing the selected day. Its counter
  covers the entire week through today, including any extra completions.
- A postanowienie shows its streak on the selected day. Confirm the circular
  arrow to record a missed reset or the undo arrow to remove that day's reset.
  Future dates show the habit name without projecting a streak.

View the 402px WebKit screenshots of the month in
[light](docs/screenshots/calendar-month-light-402.png) and
[dark](docs/screenshots/calendar-month-dark-402.png) mode, the week in
[light](docs/screenshots/calendar-week-light-402.png) and
[dark](docs/screenshots/calendar-week-dark-402.png) mode, and the
[selected day history](docs/screenshots/calendar-bottom-light-402.png).

Planner data belongs to this browser profile and origin. Clearing site data
can remove it. Devices do not synchronize. The browser stores the theme in
`daily.theme` and the local export time in `daily.lastExport`.

View the 402px WebKit screenshots of the [empty planner](docs/screenshots/today-empty-402.png),
[creation form](docs/screenshots/today-form-402.png) and populated planner in
[light](docs/screenshots/today-light-402.png) and [dark](docs/screenshots/today-dark-402.png)
mode. All screenshots use disposable browser contexts with isolated sample data.

## Review progress

- **Statystyki** opens on the current month through today. Select **Tydzień**,
  **Miesiąc**, **Rok** or **Wszystko**. Use the arrows to change periods and
  **Dzisiaj** to return. The percentage counts completed mandatory tasks out
  of all eligible occurrences. Today's open tasks are pending. Only past
  unfinished tasks are missed.
- Select a chart interval to read its dates, counts and percentage. The arrows
  below the bars also move between intervals. A blank interval has no tasks.
  A small baseline mark means zero completions.
- **Mapa aktywności** covers the most recent 20 or 52 weeks independently.
  Select a square or use the arrow keys to inspect a day. Choose **Otwórz
  w kalendarzu** to correct it. Tap a task in **Zadania** for its period
  breakdown and recent history.
- Weekly goal results belong to the period containing their Monday. Ongoing
  weeks count only once achieved. **Serie i rekordy** shows lifetime values.
  For **Postanowienia**, the reset count follows the period. Start dates,
  latest resets and records cover the full history.
- See the [calculation rules](PROJECT_SPEC.md#statistics) and 402px WebKit
  captures of the overview in [light](docs/screenshots/statistics-overview-light-402.png)
  and [dark](docs/screenshots/statistics-overview-dark-402.png) mode, the
  [activity map](docs/screenshots/statistics-heatmap-light-402.png),
  [task details](docs/screenshots/statistics-detail-dark-402.png),
  [weekly goals and records](docs/screenshots/statistics-records-dark-402.png)
  and [abstinence history](docs/screenshots/statistics-bottom-light-402.png).

## Manage activities and categories

In **Ustawienia**, open **Moje aktywności** to add, edit or archive an
activity. **Archiwum** restores an activity from today with its history intact.
The gap stays inactive. Permanent deletion requires confirmation and removes
that activity's entire history. Recovery requires a separate backup.

**Kategorie** supports creating, renaming, choosing a color and icon, and
reordering with arrows. Deleting a category keeps all associated activities,
schedules and history, including archived items.

## Back up or transfer your planner

1. Open **Ustawienia → Eksportuj dane**. Choose **Pobierz plik JSON** or,
   if available, **Udostępnij plik**. Use the browser or device's file-saving
   controls. On iOS, look for the option to save to Files in the share sheet.
2. Check that the file exists and keep a separate copy somewhere private.
   The JSON includes personal history and is unencrypted. **Ostatni eksport**
   records an initiated export on this device. It cannot confirm that a file
   was saved. Export regularly and before clearing browser data.
3. For a transfer, move the file to the other device yourself. Open Daily.
   there and select **Ustawienia → Importuj dane → Wybierz plik JSON**.
   Choose the file from an available file provider. The limit is 20 MiB.
4. Check the preview date, version, counts and theme. **Import replaces all
   current planner data.** There is no merge. Use **Eksportuj obecne dane**
   to protect the destination first. Verify the saved file and return with
   the back arrow. Acknowledge the choice if data already exists, then choose
   **Zastąp dane**. **Anuluj** leaves the database unchanged.
5. Keep Daily. open until it confirms the result. Large imports can take
   several minutes. The percentage shows how many rows the browser has
   processed. The replacement takes effect only when the transaction commits.

The [version 1 backup format](PROJECT_SPEC.md#json-backup-format) covers
all seven stores and the theme. A local timestamp appears in the filename
`daily-backup-YYYY-MM-DD-HHmmss.json`. Invalid or unsupported files fail
validation before replacement. A failed database write rolls back the full
transaction. The theme is applied separately afterward. If the browser blocks
its storage, Daily. warns that the restored theme lasts only for this session.

## Storage and reset

**Pamięć lokalna** shows record counts and, where supported, approximate
usage for the entire site, including caches. You can request persistent storage
from this view. The browser may deny it. Even persistent storage can be lost
when clearing browser or device data, removing the app or managing storage.
Use separate backups.

**Usuń wszystkie dane** offers an export, requires typing **USUŃ** and asks
for final confirmation. This clears planner records and the last-export date.
The theme, unrelated site data and offline app assets stay in place.

See the 402px WebKit captures of [Settings in light mode](docs/screenshots/settings-overview-light-402.png),
[dark mode](docs/screenshots/settings-overview-dark-402.png),
[activity management](docs/screenshots/settings-active-dark-402.png),
[category management](docs/screenshots/settings-category-light-402.png),
[the import preview](docs/screenshots/settings-preview-dark-402.png) and
[local storage](docs/screenshots/settings-storage-light-402.png).

## Get started

Use Node.js 24.24.0 and npm 11. Run the following in the repository root.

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
| `npm run icons`        | Regenerate local PNGs from the SVG using Playwright Chromium          |
| `npm run preview`      | Serve the existing production build locally                           |
| `npm run lint`         | Check code with ESLint and fail on warnings                           |
| `npm run format`       | Format source files and documentation with Prettier                   |
| `npm run format:check` | Check formatting without writing files                                |
| `npm run typecheck`    | Check the application, configuration and tests with strict TypeScript |
| `npm test`             | Run the domain, repository, hook and UI tests once                    |
| `npm run test:watch`   | Rerun unit tests on changes                                           |
| `npm run test:e2e`     | Build and test the production planner with Playwright                 |

Install the Playwright browsers once after setup and again when the Playwright
version changes.

```sh
npx playwright install --only-shell chromium webkit
npm run test:e2e
```

Playwright builds in `e2e` mode and starts and closes a local Vite preview.
Vitest and Playwright use `DailyTestDB`. Each browser test uses a fresh,
isolated context. Chromium and WebKit with
the iPhone 16 Pro profile cover navigation, offline use, date selection,
activity management, calendar corrections, statistics, heatmap navigation,
persistence, mouse and keyboard sorting, dialogs, Settings, file downloads,
replacement imports, reset and both themes. Both engines exercise simulated
swipes and measure sheet, route and completed-section animations at 402 × 874.
The native touch tests for direct drag, long press, scrolling and swiping
use Chromium's DevTools protocol and skip WebKit.
Layout checks use widths of 320, 375, 402, 430, 768 and
1440 CSS pixels. Emulation does not cover installation or the software
keyboard on a physical iPhone. Native iOS share sheets and file providers
require separate device testing.

## Install Daily. on iPhone

1. If your planner already contains data, [save a backup](#back-up-or-transfer-your-planner).
2. Open the dedicated HTTPS URL in Safari. Open the share menu, choose
   **Dodaj do ekranu początkowego** and confirm. If offered, leave opening
   as a web app enabled. [Apple's iPhone guide](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iph42ab2f3a7/ios)
   describes the Safari menu.
3. Launch **Daily.** from the Home Screen while online. Under **Ustawienia →
   Informacje**, wait for **Planer jest gotowy do pracy offline.** Check
   the records before switching offline. Import a verified file if needed.

Safari and a Home Screen app can have different storage contexts. A different
origin (including a changed host, protocol or port), device or profile can
also give you a separate database. Check the original context if the plan
looks empty. Installation and persistent storage do not guarantee retention.
Never clear site data to troubleshoot an update. Export regularly.

In Settings the iPhone guide disappears in standalone mode. Browsers that
provide a native install event can show **Zainstaluj Daily.**. The app
never interrupts startup with a mandatory installation prompt.

### Local production preview and offline checks

1. Run `npm run build`, then `npm run preview`. Open the printed localhost
   URL in a disposable browser profile. Development has no worker. Use
   separate ports for development and preview.
2. Check the manifest and worker in browser developer tools. Wait for the
   offline-ready text under **Ustawienia → Informacje**. An initial visit
   needs a successful download. The connection indicator alone proves nothing.
3. Switch the network offline and reload `/`, `/calendar`, `/statistics`
   and `/settings` directly. Create, edit and check a sample task. Check
   the chart, export JSON, reconnect and reload. The task should persist.
4. For repeatable tests of an upgrade, run
   `npm run test:e2e -- e2e/update.spec.ts`. It serves two different
   production builds at the same isolated origin, postpones the new worker,
   exercises draft and write protection, then activates it and checks the
   data online and offline. It uses `DailyTestDB`.

### Assets and updates

The [Vite configuration](vite.config.ts) generates a root-scoped manifest
with stable ID and start URL `/`, standalone display, portrait preference,
`pl-PL` and the light background `#F7F8F3`. Run `npm run icons` with
Playwright Chromium installed to regenerate [the icon](public/icon.svg)
as 192 and 512 px standard and padded maskable PNGs, a square opaque
180 px Apple icon, and 16 and 32 px favicons. The SVG doubles as a favicon.

Workbox precaches the HTML, manifest, local graphics, hashed scripts and
styles including the lazy routes and chart. Application navigation uses
the cached shell. Activity history stays in IndexedDB. No external
runtime cache, background synchronization or periodic polling is needed.

[Update handling](src/app/pwa.ts) uses the plugin's
[prompt strategy](https://vite-pwa-org.netlify.app/guide/prompt-for-update.html).
**Później** hides the notice in that tab session. To proceed later, use
**Aktualizuj teraz** in Settings. An update can also activate naturally
when all app windows close. Save drafts and finish file transfers first.
A busy database or open editor can delay activation. Finish the operation,
close any remaining dialogs in other tabs and retry. A successful explicit
update refreshes the requesting window once. Other windows can be refreshed
when ready. A failed activation leaves a retry action.

The package version appears in Settings and backups. Build content determines
the worker revision. Database version 1 and backup format 1 are independent.
Workbox removes obsolete assets from the existing precache during activation.
It never clears IndexedDB, localStorage or other applications' caches.
An older window closes its database connection on version change. If an
upgrade is blocked, close other Daily. windows. See the [preservation
rules](PROJECT_SPEC.md#assets-and-updates).

### iPhone acceptance checklist

Use an isolated test planner on a real iPhone 16 Pro when an HTTPS host
is available. The following checks are pending physical-device verification.

- [ ] Open the production HTTPS URL in Safari. Add Daily. to the Home
      Screen, inspect the green calendar icon and launch standalone.
      Verify the light and dark themes and hidden installation guide.
- [ ] Create and complete a daily task. Add a weekly goal, record a
      completion and check its count. Add an abstinence habit, register
      a reset and undo it. Close and reopen Daily. to check the records.
- [ ] Check the status area, Dynamic Island, Home indicator, navigation and
      add button in portrait and landscape. Scroll a long day.
- [ ] Swipe between all tabs, test both ends, scroll the activity map and
      try native edge navigation in Safari. From a past date in Calendar,
      use **Dzisiaj** and verify today's plan and the selected tab.
- [ ] Open and dismiss the add sheet repeatedly. Check the slide starts
      at the bottom, one backdrop stays through form steps and the page
      scroll position returns. Toggle completed tasks rapidly. Repeat with
      Reduce Motion enabled.
- [ ] Edit a task and category with the keyboard open. Reach all fields
      and Save. Dismiss the keyboard and check the sheet scroll position.
- [ ] Drag a dotted grip, scroll outside it, cancel a drag, and reopen to
      confirm ordering and checkbox state.
- [ ] Wait for offline readiness, close the app, enable airplane mode and
      launch from the Home Screen. Edit and complete a task, inspect
      Calendar and Statistics, reopen and check persistence.
- [ ] Export to Files, verify the file exists, then import it in an empty
      or disposable context. Review the counts and confirm history and theme.
- [ ] Reconnect and return from background after midnight or a new week.
      Check the date, weekly totals and streaks.
- [ ] With a second release on the same origin, postpone the update, save
      an open draft and accept the update. Verify one reload, retained data
      and another offline launch.

### Production size review

Today loads first. Calendar, Statistics, Settings and the completion chart
load on demand. The table sums the scripts, module preloads and stylesheets
referenced by production HTML, including the local startup script. Sizes
are decimal kB with each file compressed separately.

| Asset      | Before route splitting |  1.0.0 | Before gzip | 1.0.0 gzip |
| ---------- | ---------------------: | -----: | ----------: | ---------: |
| JavaScript |                 720.39 | 684.29 |      236.91 |     226.95 |
| CSS        |                  45.48 |  29.59 |        8.87 |       7.94 |

Workbox Window loads separately (5.65 kB, 2.20 kB gzip). The largest
chunk is the lazy completion chart (377.67 kB, 109.32 kB gzip).
Workbox precaches 36 files (1252.48 KiB). Browser tests compare the
actual cache with all application files, excluding the worker runtime,
hosting configuration and error page.

## Release and Cloudflare Pages

Daily. uses a static Vite build at the root of one stable HTTPS origin.
There are no runtime environment variables, API keys, server databases
or Pages Functions. The app code is publicly served even if the repository
is private. Keep personal files out of the repository and `public/`.

### Verify the release

Use the [Node.js LTS version](https://nodejs.org/en/blog/release/v24.24.0)
pinned in [.node-version](.node-version) with npm 11. From the repository
root, start with a clean checkout and run the following commands. Stop
any Vite server holding native dependencies open before reinstalling.

```sh
npm ci
npm run format:check
npm run typecheck
npm run lint
npm test
npm audit --omit=dev
npm audit
npm run build
npx playwright install --only-shell chromium webkit
npm run test:e2e
npm run preview
```

Open the printed local URL in a disposable profile for the
[offline checks](#local-production-preview-and-offline-checks).
Vite preview serves the production bundle. To also exercise Pages headers
and rewrites locally, stop preview and use the
[Pages emulator](https://developers.cloudflare.com/pages/functions/local-development/).

```sh
npx wrangler@4.173.1 pages dev dist --ip 127.0.0.1 --port 8793
```

The [GitHub Actions workflow](.github/workflows/verify.yml) runs a clean
install, types, lint, Vitest, build and both Playwright projects for pull
requests and pushes to `main`. It has read-only repository access. Use
the `verify` check as a required status check for merging into `main`
where repository settings permit it. The workflow has no deploy credentials.

### Publish the reviewed source

This checkout already has a GitHub `origin` and tracks `origin/main`.
Confirm the destination and visibility in GitHub before pushing. If a
separate private repository is needed, create an empty one yourself and
use `git remote set-url origin <private-repository-URL>` with its clone URL.
For a checkout with no remote, use `git remote add origin <private-repository-URL>`.
Use your Git credential manager and keep tokens out of URLs.

Run these commands manually in the reviewed checkout. Inspect untracked files
and the staged diff, including the lockfile, before committing. Exclude any
unrelated local work, private files and generated directories.

```sh
git status --short --branch
git remote
git switch -c release/1.0.0
git add .github/workflows/verify.yml .node-version .gitignore AGENTS.md README.md PROJECT_SPEC.md
git add package.json package-lock.json index.html vite.config.ts tsconfig.app.json eslint.config.js
git add src e2e public scripts docs/screenshots
git diff --cached --check
git diff --cached --stat
git diff --cached
git commit -m "Prepare Daily. 1.0.0"
git push -u origin release/1.0.0
```

Open a pull request into `main`, wait for the checks, review it and merge.
For a new empty remote, first publish the existing base with
`git push -u origin main` and set `main` as its default branch.
After the merge, use `git switch main` and `git pull --ff-only origin main`.
Connect Pages only once the intended production commit has passed verification.

### Connect Cloudflare Pages

1. Open Cloudflare **Workers & Pages**, create a **Pages** project and
   select [Git integration with GitHub](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/).
   Authorize access to only the intended repository. Select the repository.
2. Select `main` for production and leave the root directory blank for
   this single-project repository. Use React with Vite or the equivalent
   custom [build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/).
   Set the build command to `npm run build` and output directory to `dist`.
   Use npm with the tracked lockfile. Keep the base path at `/`.
3. Use the current [Pages build image](https://developers.cloudflare.com/pages/configuration/build-image/)
   with `.node-version`. Remove a conflicting `NODE_VERSION` override.
   No project environment variables are required. Leave optional analytics,
   HTML injection and custom cache rules disabled.
4. Save and deploy when ready. Confirm the build log shows Node 24.24.0,
   the expected Git commit and successful worker generation. Copy the
   production HTTPS URL from the dashboard. Use the same origin for later
   releases. Preview URLs have separate storage.

The [root 404 page](public/404.html) prevents the
[default SPA fallback](https://developers.cloudflare.com/pages/configuration/serving-pages/)
from returning the shell for missing scripts. The [rewrite rules](public/_redirects)
serve the shell only for the three secondary routes, with or without a
trailing slash. The root serves `index.html`. Keep the router, worker
allowlist and [Pages rewrites](https://developers.cloudflare.com/pages/configuration/redirects/)
aligned when changing routes.

[Pages headers](public/_headers) apply long-lived immutable caching only
to hashed files under `/assets/`. Pages revalidates the shell and
unversioned files. The worker and manifest explicitly request revalidation.
The [header rules](https://developers.cloudflare.com/pages/configuration/headers/)
also block framing, MIME sniffing and referrer disclosure. The content policy
restricts scripts, connections and workers to this origin. Inline styling
supports the startup theme, charts and motion. The initial script is local
and external to the HTML so scripts need no inline exception.

### Verify production and updates

- In a fresh profile verify a valid HTTPS certificate, the expected version
  under **Ustawienia** and a clean browser console. Before worker control,
  open and refresh `/`, `/calendar?date=2026-03-29`, `/statistics` and
  `/settings`. Check navigation, icons and both themes.
- Check HTTP responses against the exact production origin. In PowerShell
  replace the placeholder with the dashboard URL without its trailing slash.

  ```powershell
  $origin = '<production-HTTPS-origin>'
  foreach ($path in '/', '/calendar', '/statistics', '/settings', '/sw.js', '/manifest.webmanifest', '/assets/missing.js') {
    curl.exe -sSI "$origin$path"
  }
  ```

  Expect 200 for the routes, JavaScript for the worker, a JSON manifest,
  and 404 for the missing asset. Check `Cache-Control` and the security
  headers. Check one real hashed script for `immutable`.

- Check the manifest, scope `/`, active `/sw.js` controller and populated
  precache in developer tools. Follow the offline checks above and the
  [physical iPhone checklist](#iphone-acceptance-checklist) with test data.
- For each update, bump the package and lockfile version together with
  `npm version patch --no-git-tag-version` for a patch release. Use the same
  review gate. Pages can build on merge before a push workflow finishes.
  If required checks are unavailable, disable automatic production builds in
  [branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)
  and trigger deployment of the verified commit manually. Keep a test tab open
  during deployment, return to it, postpone the update, save a draft and
  accept the update. Check that the page reloads once, keeps history and
  theme, and opens offline again.

### Troubleshooting

- **An empty planner after installation** — check the host, browser profile
  and Safari versus Home Screen storage. Return to the original context and
  export a verified backup before replacing anything.
- **A database or update is blocked** — finish saves, close editors and
  other Daily. windows, and retry. If the device date is earlier than a
  saved event, check the time zone before archiving.
- **A screen fails to load or offline readiness is absent** — reconnect,
  verify HTTPS and asset responses, then reload. Check any custom caching
  rules or missing deployment files. Never clear site data to force an update.
- **A backup is rejected** — keep the original file, check the 20 MiB limit
  and use a supported, complete Daily. export. Verify the destination
  before confirming replacement. An operating system share or download
  prompt alone cannot confirm a saved file.

See the 402px WebKit captures of [installation guidance](docs/screenshots/pwa-install-light-402.png),
[the update prompt](docs/screenshots/pwa-update-dark-402.png) and
[simulated standalone presentation](docs/screenshots/pwa-standalone-dark-402.png).
These captures use test data and emulation.

## Code layout

- `src/main.tsx` initializes appearance and the [PWA lifecycle](src/app/pwa.ts)
  before mounting React and BrowserRouter. [Update safeguards](src/app/updateSafety.ts)
  coordinate open dialogs and transactions. The [update notice](src/components/layout/AppNotifications.tsx)
  stays in the scroll area above the page. `src/app/router/routes.ts`
  supplies the routes and bottom navigation used by `src/App.tsx`.
- `src/features/` contains the planner, calendar, statistics and settings pages.
  [TodayPage](src/features/planner/TodayPage.tsx) selects a local date and
  subscribes to its day view. The editor keeps drafts in React until save.
  Each sortable section sends only its visible IDs on a successful drop.
  [CalendarPage](src/features/calendar/CalendarPage.tsx) holds the view and date.
  [useCalendar](src/hooks/useCalendar.ts) subscribes to the visible weeks.
  [CalendarGrid](src/features/calendar/CalendarGrid.tsx) and
  [DateHistory](src/features/calendar/DateHistory.tsx) use that same result.
  [StatisticsPage](src/features/statistics/StatisticsPage.tsx) uses
  [useStatistics](src/hooks/useStatistics.ts) for one reactive read of history
  and [pure aggregations](src/domain/statistics/) for the selected period.
  The chart loads separately and is precached for offline use.
- `src/components/layout/` contains the shell, headers and navigation. The
  main area scrolls independently so actions and tabs stay reachable.
  [ScreenTransition](src/components/layout/ScreenTransition.tsx) keeps
  fixed controls outside page transforms. [useScreenSwipe](src/app/router/useScreenSwipe.ts)
  uses the same route order as the tabs.
- `src/components/ui/` provides buttons, fields, cards, progress indicators,
  headings, badges, empty states and dialogs. Native modal dialogs handle
  focus and make background controls inert. The outer dialog clips overflow
  so focus cannot scroll a translated sheet into view. Only its body scrolls.
  Keep Motion's AnimatePresence around the conditional sheet owner so
  dismissal finishes before releasing the dialog and update lock.
- `src/styles/variables.scss` declares typography, spacing and layout tokens.
  The files in `src/styles/themes/` assign semantic colors and shadows. SCSS
  Modules consume these variables. `src/app/theme.ts` applies the stored
  preference before React mounts and updates the browser theme color.
- [db.ts](src/database/db.ts) declares the seven stores in `DailyDB` version 1.
  [Repositories](src/database/repositories/) own validation and transactions.
  Raw activity rows hold the original schedule. Use `getActivityHistory(id)`
  for a full history or `readDay(date)` for the effective day view.
  [editor.ts](src/database/repositories/editor.ts) reads the effective plan
  and commits metadata and any schedule change together.
- [Backup format and validation](src/domain/backup/) define the wire format.
  [Data repository](src/database/repositories/data.ts) handles consistent
  snapshots, replacement and reset. [Transfers](src/app/transfers.ts)
  manages file handoff and external preferences. [Settings](src/features/settings/)
  uses these functions and the existing activity editor.
- [Domain functions](src/domain/) resolve schedules, exceptions, progress and
  streaks using explicit [local dates](src/utils/localDate.ts). See the
  [history rules](PROJECT_SPEC.md#local-data-and-history) before making changes.
- [usePlanner.ts](src/hooks/usePlanner.ts) exports `useDayView`,
  `useCategories` and `useActivityStreak`. The hooks subscribe to Dexie directly.
  Repository and hook tests run against isolated fake-indexeddb instances.
- `src/App.test.tsx` covers routing with Vitest, React Testing Library and
  happy-dom. `e2e/` contains the production browser checks.

## Dependencies

React, React Router, Lucide React, Sass, date-fns, Motion, Vite and
vite-plugin-pwa provide the current shell. Dexie and dexie-react-hooks provide
the planner data layer. dnd-kit handles sorting and drag accessibility.
React state holds temporary selections and drafts. Recharts renders
completion trends and uses `react-is` at the matching React version.

TypeScript stays on 6.x to satisfy the installed typescript-eslint peer range.
The npm override for `workbox-build` selects a patched `glob` for service worker
generation. Revisit it when Workbox updates its dependency. Exact package
versions are recorded in [package-lock.json](package-lock.json).
