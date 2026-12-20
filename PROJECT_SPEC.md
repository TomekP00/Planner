# Daily. product specification

The first stable release is Daily. 1.0.0. All four screens share the version 1
database. New installations start empty.

## Product context

Daily. is a noncommercial daily planner and habit tracker for one person.

The primary target device is an iPhone 16 Pro, but the application should also work in desktop browsers.

### Core requirements

- Mobile-first Progressive Web App.
- Fully functional offline after initial installation.
- Local-first architecture.
- All personal data stored locally using IndexedDB.
- No backend.
- No authentication.
- No external API.
- No cloud synchronization.
- No push notifications.
- No paid services.
- Polish user interface.
- English source code, identifiers, comments, and technical documentation.
- Simple, maintainable architecture without unnecessary enterprise abstractions.

## Main screens

1. Today — Dzisiaj
2. Calendar — Kalendarz
3. Statistics — Statystyki
4. Settings — Ustawienia

There is no separate habits screen.

The bottom tabs and horizontal swipes follow this order without wrapping.
Swipes leave screen edges, zoom, vertical scrolling, dialogs, drag handles,
active sorting and interactive charts and maps to their existing controls.
Only page content slides between routes. Reduced motion skips transitions.

## Today screen

- Current date.
- Interactive current-week date selector.
- Daily task completion progress bar.
- Pending daily activities.
- Optional weekly goals.
- Negative habit abstinence counters.
- Completed tasks section below the other activities.
- Universal add activity button.
- Bottom navigation.

Users can reorder activities using drag and drop. The custom order must persist between sessions.

## Activity types

### Daily activity

An activity scheduled every day.

Examples include reading, studying and drinking water.

The user marks it as completed using a checkbox.

### Scheduled activity

An activity scheduled on selected weekdays.

For example, study English on Monday, Wednesday and Friday.

Only scheduled days affect its streak.

### Weekly goal

An activity with a configurable number of required completions per week.

For example, go to the gym four times a week.

Display the current weekly progress, such as 2/4.

Weekly goals are optional on any individual day and do not negatively affect daily task completion progress.

Allow a maximum of one completion per activity per calendar day in the initial version.

### Abstinence habit

An activity representing something the user wants to avoid.

For example, avoid sweets.

Display the number of days since the start of abstinence or the most recent relapse.

Allow the user to register a relapse after confirmation.

Preserve historical records.

## Activity properties

- Required name.
- Optional description.
- Optional category.
- Optional priority.
- Activity type.
- Configurable schedule where applicable.
- Optional streak tracking for positive activities.
- Persistent display order.
- Creation date.
- Archived status.

Do not require the user to select a specific due date when creating an activity.

## Completion behavior

- Completed daily activities move into the completed section.
- Unchecking a completed activity reverses its completion.
- Missed activities remain incomplete in historical records.
- Missed scheduled activities interrupt enabled streaks.
- Do not automatically carry incomplete activities into the next day.
- Editing recurring activities must preserve historical completion records.
- Support editing or deleting an individual occurrence where applicable.
- Prefer archiving activities when their historical records should be preserved.

## Streak rules

- For a daily activity, count consecutive completed calendar days.
- For a scheduled activity, count consecutive completed scheduled occurrences.
- For a weekly goal, count consecutive weeks in which the weekly target was achieved.
- For an abstinence habit, count elapsed calendar days since the start or most recent relapse.
- Measure streaks in whole calendar days or weeks.
- Streaks must be calculated from historical records rather than stored as incrementing counters.
- Recalculate streaks when completion history changes.
- An unfinished current day must not prematurely interrupt an existing streak.
- Weeks start on Monday.
- Calendar boundaries use local dates.
- Handle daylight saving time correctly.

## Calendar

The Polish **Kalendarz** screen opens on today in month view. It covers
activity history and planned dates. Create activities on Today or in Settings. Sort them on Today.

### Navigation and day indicators

- **Dzisiaj** opens Today with the current local date, including after
  viewing a previous day in the planner.
- Weeks run Monday through Sunday. Months contain four to six full weeks
  with selectable adjacent dates. Moving a month keeps the day number when
  possible and clamps to the last valid day otherwise. Moving a week keeps
  the weekday. Switching views preserves the selected local date.
- A solid primary fill marks the selected date and a separate dot marks
  today. Keyboard navigation includes arrows, Home, End, Page Up and Page Down.
- Mandatory progress uses the same scheduling and completion rules as Today.
  Green with a check means complete, light green with two strokes means
  50-99%, and amber with one stroke means 1-49%. A red cross marks zero
  completions only on a finished day that required tasks. Empty days, future
  days and today before the first completion are neutral. Accessible labels
  include full dates and counts.
- The summary distinguishes earlier dates, today and planned dates. Future
  days show plan counts and no completion percentage. Empty groups stay hidden.

### History and corrections

- Task lists use the schedule active on the selected date and the current
  saved name, subject to date-specific overrides. Archived tasks are visible
  on former active dates. Skips appear separately with a restore action.
- Weekly goals cover any active part of the selected week. The seven-day
  strip displays individual dates and permits corrections on active dates
  through today. A finished week shows the final result against its historical
  target. An open week reports progress through today. A future week shows
  the upcoming target. Surplus completions remain visible.
- Abstinence counters use events through the selected date. Reset and undo
  each require confirmation and affect only that date. Future dates have no
  projected streak. Positive streaks remain derived from history on Today.
- A live range read loads the definitions and schedule versions once per
  query, plus indexed occurrences and events for the displayed weeks.
  For each earlier abstinence run it seeks the last valid reset before the
  range. Selecting another date in the same range reuses those records.
  Edits use existing repositories and trigger reactive refreshes without
  resetting the selection. No calendar cache, generated occurrences or
  schema migration are required.

## Statistics

The Polish **Statystyki** screen reads local activity history. Its default
period is the current month. Each period uses inclusive local dates and ends
no later than today.

### Periods and completion

- Weeks run Monday through Sunday. Months and years use calendar boundaries.
  All time begins on the earliest activity start date. Changing period type
  returns to its current interval. Arrows move by whole periods. **Dzisiaj**
  returns to the current interval. Live data updates preserve the selection.
- Use the schedule in effect on each active date from the inclusive start
  date. The start defaults to the local creation day. Skips, archive gaps and
  future dates contribute nothing. A one-day override creates an occurrence.
  A saved completion hidden by a skip remains available when the skip is undone.
- Divide the total completed mandatory occurrences by the eligible total and
  round once to a whole percent. A day with one completion out of one and a day
  with one out of three give two out of four, or 50%. The same weighting applies
  to every chart interval. Weekly goals and abstinence never enter these totals.
- Unfinished tasks for today count in the denominator and are pending. Only
  earlier unfinished occurrences count as missed. An empty denominator has no
  rate. A past period with misses and no completions has a valid 0% result.
- Task rows use the saved display order and current names. Only tasks with
  eligible occurrences appear. Details include up to seven recent occurrences
  in that period. Archived activities retain their history.

### Trends and activity map

- The Recharts bars show days for a week, Monday-based weeks clipped to the
  selected month, or months for a year. All time uses months for up to 24
  calendar months and years after that. The scale is 0–100%. Empty intervals
  have no bar. A baseline mark indicates zero progress. The selected interval
  shows the underlying counts and rate. A pending-only period has no chart.
- The independent heatmap covers 20 or 52 Monday-first weeks including the
  current week. Each square represents the mandatory completion rate for one
  date. Empty dates and today before the first completion are neutral. Future
  cells are unavailable. A dash marks 0% on a completed day with tasks.
  Green intensity increases at 1%, 50%, 75% and full completion.
- Selecting a date shows its local date, completed and eligible counts and
  rate when available. The link opens Calendar on that date via
  `/calendar?date=YYYY-MM-DD`. Invalid date strings fall back to today.

### Goals and records

- Assign the entire weekly result to the period containing its Monday, even
  when Sunday falls in another month or year. Use the target effective on
  Monday. Count distinct active completion dates including extras. The
  separate current-week progress can be visible even when its Monday falls
  in the preceding month. All time includes an earned partial first week.
- Fully inactive weeks are excluded. An unmet partial first week or unmet
  ongoing week is unevaluated. Achieved weeks count immediately. Other
  completed, eligible weeks count as successes or misses. Each evaluated
  goal-week contributes once to the summary. No evaluations means no rate.
- Enabled positive streaks and abstinence records are lifetime measures as of
  today. The summary record compares only consistently daily schedules.
  Histories that include selected weekdays use completed occurrences.
  Goals use weeks. Abstinence uses elapsed active calendar days. Archived
  activities show their records without an active streak.
- For abstinence, count registered resets within the selected period. Start,
  latest valid reset and streaks refer to the full history. Missing usage
  never implies a relapse.

### Data flow

A Dexie live query reads the ordered definitions, versions, exceptions and
events in one read-only transaction. The streak engine and statistics share
eligible occurrences and weekly outcomes. React memoizes the daily summaries,
activity histories and records across period changes. The chart and map use
the same summaries. No derived counters, analytics stores or migrations are
needed.

## Settings

The Polish **Ustawienia** page has five permanent sections and optional installation guidance.

- **Wygląd** switches between light (default) and dark. Apply the saved
  theme before mounting React. Only `daily.theme` stores this preference.
  A blocked write leaves the selected appearance active for the session
  and displays a warning.
- **Zarządzanie** displays live counts. **Moje aktywności** groups by
  effective schedule and reuses the planner editor. **Archiwum** allows
  restoration or explicit permanent deletion. **Kategorie** supports names,
  colors, icons, ordering and removing a category after confirmation.
  Activity counts include archived items. Removing a category detaches its
  activities in the same transaction and keeps all history.
- **Dane i kopie zapasowe** provides file export, replacement import,
  storage information and a reminder that backups contain private history.
- **Informacje** displays the version from package metadata and explains
  that the app keeps activity history on the device.
- **Strefa niebezpieczna** separates full reset from ordinary actions.

## Local data and history

Dexie opens `DailyDB` version 1 on the first query. Each row has a UUID key
generated by `crypto.randomUUID()`. Creation and update timestamps use epoch
milliseconds. Calendar fields use validated local `YYYY-MM-DD` strings.
ISO weekdays run from Monday (1) through Sunday (7). Calendar arithmetic uses
local dates and calendar-day differences across clock changes.

| Store                  | Contents and additional indexes                                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activities`           | Name, original type and schedule, optional description, category, priority, icon and positive streak preference, start date, timestamps and archive periods. Indexed by sort order, category ID and archive date. |
| `categories`           | Name, optional icon and color, indexed by sort order. Removing a category detaches its activities.                                                                                                                |
| `completions`          | Positive events with creation timestamps. Unique by activity and date, also indexed separately by each.                                                                                                           |
| `relapses`             | Abstinence events with the same uniqueness and indexes as completions.                                                                                                                                            |
| `scheduleVersions`     | Schedule changes indexed by activity and unique by activity and effective date.                                                                                                                                   |
| `occurrenceExceptions` | Skips and overrides, unique by activity and date, also indexed separately by each.                                                                                                                                |
| `settings`             | Reserved for future preferences such as completed-section visibility. Theme stays in localStorage.                                                                                                                |

### Effective dates and corrections

- The inclusive start date defaults to the local creation day. The last applicable
  version takes precedence over the original schedule. Daily and selected-weekday
  schedules can switch on a specified date from today onward. Weekly targets
  range from 1 to 7 and change on Mondays, normally the next Monday. A future
  start uses its first applicable week at the earliest.
- A skip removes one mandatory occurrence from progress and streak expectations.
  An override includes that date, even on an otherwise unscheduled weekday,
  and can replace its name or description. Clearing the exception reveals the
  underlying schedule. Recurrences and misses have no generated database rows.
- Record events only on eligible dates through today. A correction can add or
  remove a historical event. Repeated adds return the existing event. Each
  toggle flips the stored state in one transaction. Skips and schedule edits
  preserve existing records.
- Daily progress uses eligible mandatory tasks and rounds the percentage to a
  whole number. An empty day has zero counts and 0%. Weekly totals count distinct
  dates, including completions above target. A partial first week can earn credit.
  An unfinished current week preserves the previous streak until the week ends.
- Positive streaks require opt-in. Calculate current and longest runs from records
  through the reference date. Abstinence starts at zero, resets to zero on a
  relapse, and includes the ongoing period when finding the longest run.
- Archiving takes effect on the first inactive date. Restoring resumes on the
  restoration date and keeps the intervening inactive interval. Inactive days
  create no missed tasks, fully inactive weeks are ignored, and time archived
  adds no abstinence days. History remains available. Only explicit permanent
  deletion removes the activity and all its dependent rows in one transaction.

## Data safety

- Persistent data must survive normal application updates.
- Use versioned Dexie database schemas.
- Never delete or recreate the database as part of a normal update.
- Use explicit migrations when schema changes are necessary.
- The archive keeps events, schedule changes and exceptions. Restoration
  closes the inactive interval at the local restoration date. No missed
  days accrue during the pause. A same-day restoration creates no gap.
  Permanent deletion requires a separate named confirmation and removes
  exactly the selected activity, its embedded archive periods and its
  dependent events, versions and exceptions in a single transaction.
  A concurrent restoration invalidates a pending archive deletion.

### JSON backup format

A backup is one UTF-8 JSON object. The first file format is version 1.
The file format and Dexie schema have independent version checks.

| Field                   | Value                                                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `format`                | `daily-backup`                                                                                                             |
| `formatVersion`         | Integer 1                                                                                                                  |
| `appVersion`            | Application version from `package.json`                                                                                    |
| `databaseSchemaVersion` | Integer 1                                                                                                                  |
| `exportedAt`            | UTC ISO timestamp with milliseconds                                                                                        |
| `data`                  | Arrays named `activities`, `categories`, `completions`, `relapses`, `scheduleVersions`, `occurrenceExceptions`, `settings` |
| `preferences.theme`     | `light` or `dark`                                                                                                          |

Each array contains the stored records described above. All seven arrays
are required, including empty ones. Preserve UUIDs, epoch timestamps,
local dates, sort positions, metadata, scheduled changes and references.
Archive history stays in the activity's `archivePeriods` and `archivedOn`.
Omit absent optional fields. Exclude calculated results, temporary UI state,
caches, unrelated browser storage and the device's last-export indicator.

### Export and import

- Read all stores in one consistent read transaction. Prepare an unencrypted
  JSON file named `daily-backup-YYYY-MM-DD-HHmmss.json` in local time.
  A separate user tap starts a download or, where supported, a file share.
  Release the temporary download URL after a short delay. Store the initiation
  time under `daily.lastExport` on this device only. Preparation and cancelled
  shares do not count. The browser cannot verify final file storage.
- Check the 20 MiB import limit before reading the file. Decode strict UTF-8,
  parse JSON and check the complete structure, known fields, identifiers,
  metadata, required arrays, field types, local dates and timestamps.
  Reject unknown formats, versions, stores and fields. No legacy conversions
  or merge mode exist. Check unique IDs per store, ordering, compound keys,
  category and activity references, event kinds, schedule families, weekdays,
  weekly targets and Monday boundaries. Check chronological, non-overlapping
  archive intervals. Positive activities can enter the archive between
  creation and their planned start. Retain events hidden by a later skip, a changed schedule
  or archiving on the event date. A later correction can reveal those events.
- Show a preview with creation time, app version, counts and theme. Nothing
  changes on cancellation. Offer an export of the existing data. Replacement
  of nonempty data requires explicit acknowledgment of the backup choice.
  Validate a private copy again before opening the write transaction.
- Clear and bulk-add all rows in a single all-store read-write transaction.
  Insert up to 500 records per batch. For larger transfers, show progress
  as rows are processed and report success only after the commit.
  Check for unexpected existing data again inside that transaction. Any write
  failure aborts all clears and inserts. Apply the theme only after commit.
  A failed localStorage write is reported separately. It cannot roll back
  IndexedDB. Dexie refreshes the affected live queries.
- Repository writes use shared Web Locks when available. Replacement and
  reset require an exclusive lock and reject competing operations. A local
  guard prevents overlapping replacements. IndexedDB serializes overlapping
  transactions across tabs even without Web Locks. BroadcastChannel, when
  available, clears obsolete selections and drafts in other tabs after commit.

### Storage and reset

- **Pamięć lokalna** displays counts, the last local export and approximate
  storage for the whole origin when available. Inspect persistence status
  without requesting it. Only a user action calls `navigator.storage.persist()`.
  Report unavailable, denied, granted and failed requests. Persistence can
  reduce eviction risk. Browser or device settings, storage management and
  app removal can still remove local data. Devices do not synchronize.
- Reset offers export first, requires the exact phrase **USUŃ** and a
  second confirmation. Clear the seven stores in one transaction. Clear only
  the local export indicator after commit. Keep the theme, unrelated browser
  storage, cached app assets and service worker. An aborted reset keeps all
  existing records.

## Progressive Web App

### Identity and installation

- Use the dedicated HTTPS origin root for the Vite base, worker, manifest
  identity, scope and start URL. Keep the identity stable across releases.
  Daily. uses `pl-PL`, standalone display, portrait preference and the light
  background and theme color `#F7F8F3`. Landscape remains usable.
- Generate the local 192 and 512 px standard and padded maskable PNGs,
  opaque square 180 px Apple touch icon and 16 and 32 px favicons from
  `public/icon.svg`. The OS applies the final mask.
- Apply `daily.theme` before first paint when available. Expose compatible
  Apple title, standalone and default status bar metadata and update the
  theme color when changing appearance. Browser and system chrome can differ.
- In Settings, show the Polish Safari sharing steps on iPhone and iPad.
  Elsewhere offer a native install button only after a supported browser
  supplies an install event. Consume it once on user action. Hide installation
  guidance in standalone display mode or when Apple reports standalone mode.

### Assets and updates

- Production builds use vite-plugin-pwa with Workbox GenerateSW and prompt
  registration. Development has no worker. Precache local scripts, styles,
  icons, manifest and HTML, including the split Calendar, Statistics,
  Settings and Recharts chunks. Match SPA navigations to the four routes,
  including query strings. Use no runtime data cache, sync queue or polling.
- Offline readiness in Settings requires service worker control after a
  successful installation. A local planner can still be used while caching.
  Missing assets give recovery guidance. Connectivity never gates editing.
- Keep the serving worker active during an update. Check for changes on
  registration and return to the foreground. Offer **Aktualizuj teraz** or
  **Później** when the new worker is waiting. Defer the notice for this tab
  session, retaining manual activation in Settings. A newer installation
  can show the notice again. The browser may activate a waiting worker
  normally after all clients close.
- Protect modal drafts, confirmations, file transfers, drags and open
  database transactions. Where supported, Web Locks also coordinate open
  dialogs and repository writes across tabs. Block conflicting attempts
  and allow a retry. Only the requesting tab reloads, once, after it has
  the new controller and the work has finished. Other tabs keep their
  state until their users choose to reload. Activation failures retain
  a retry action.
- Workbox replaces obsolete entries in its own precache on activation.
  The package version identifies the app, the generated worker changes
  with build content, the backup format versions the file and Dexie versions
  the stored records. These are independent. Changing cached assets never
  deletes or migrates IndexedDB or clears localStorage. Keep `DailyDB`
  and version 1. Future schema changes need explicit preserving migrations.
  Dexie closes an old connection on version change. A blocked upgrade asks
  users to close other windows and preserves the data.

### Mobile lifecycle and storage

- Use a zoomable viewport with safe areas, a dynamic viewport height with
  a fallback, scrollable content, accessible bottom navigation and a separate
  space for the add action. Sheets respond to visual viewport changes at
  normal zoom. Text inputs use at least 16 CSS pixels. Primary controls
  target 44 CSS pixels. Drag directly or hold the grip, and scroll elsewhere.
- Derive the local date on mount, foreground visibility, focus and page show.
  A single foreground midnight timer supplements those events. Refresh
  the effective day and week, schedule, progress and streaks from local
  records. Preserve open forms and explicit calendar selections. After a
  time zone change, keep stored local date keys intact. Hide events later
  than the current local day until that day arrives. Block archive changes
  that would overlap a later event or a previous inactive interval. Background
  execution is never required.
- Local records belong to the origin and browser storage context. Safari,
  a Home Screen app, another profile or another device may use separate
  storage. Eviction or removal can destroy history. Keep manual backups
  and verify transfers. See the [iPhone acceptance checklist](README.md#iphone-acceptance-checklist).

### Static release

- Build the repository root with npm and the Node version from `.node-version`.
  Publish only `dist/` on a dedicated HTTPS origin. The [release guide](README.md#release-and-cloudflare-pages)
  covers GitHub verification and Cloudflare Pages.
- Rewrite only the three secondary routes to the root shell. Missing resources
  return 404. Restrict immutable caching to hashed assets. Revalidate HTML,
  the service worker, startup script and manifest. Allow only local scripts
  and connections. Keep uploaded history and recovery files off the host.
- A release must pass the automated checks with isolated data. Installation,
  native sharing, the software keyboard and standalone behavior also need
  acceptance checks on a physical iPhone.

## Design direction

Soft Minimal, inspired by modern native iOS applications.

### Initial light theme

```text
Background:       #F7F8F3
Surface:          #FFFFFF
Accent surface:   #E1ECD8
Primary:          #52764B
Primary text:     #26392C
```

### Design characteristics

- Clean and minimal.
- White and soft green color scheme.
- Generous whitespace.
- Rounded cards.
- Subtle shadows.
- Clear typography.
- Native system font stack.
- Subtle animations.
- Bottom navigation.
- Bottom sheets for forms.
- Accessible contrast.
- Touch targets of at least 44 CSS pixels where practical.
- Support iOS safe-area insets.
- Responsive desktop layout.
- Avoid excessive decoration and unnecessary gradients.

The initial dark theme uses deep green surfaces with lighter sage accents.
Both palettes use semantic tokens in `src/styles/themes/`. The light theme
uses a darker muted text color for contrast. The shell respects reduced motion,
system font settings and safe areas.

### Planner interaction

- Today shows the current Monday-Sunday week. Selection defaults to today.
  The selected date controls occurrences, completion toggles and progress.
  A local-midnight timer and focus, visibility and page-show events refresh
  the date, including across week boundaries.
- An empty plan invites the user to create an activity. A day with no
  mandatory tasks displays a neutral message. Weekly goals and abstinence
  habits have independent progress. Past abstinence counters use events
  through the selected date. Future previews cap streaks at today.
- New positive activities start on the actual local day, regardless of the
  selected date. A new abstinence habit can start today or in the past.
  The editor fixes the activity type and original start date. Category
  creation is available inside the activity form. Drafts survive moving
  between steps and failed writes.
- Editing reads the recurring activity, including any queued target for next
  Monday. Metadata and changed schedules save in one transaction. Selected
  weekdays change from today and weekly targets change next Monday. Metadata
  edits alone create no schedule version.
- Skips have an inline restore action. The contextual menu on the relapse
  date can undo that event. Recording a relapse or archiving requires
  confirmation. Archiving takes effect today and keeps earlier records.
- Drag handles support mouse, touch and keyboard ordering within each section.
  A successful drop assigns only that section's existing sort positions in
  one transaction. Hidden items retain their positions. Checking and
  unchecking tasks never writes the order.
- Dexie live queries provide persisted state. React holds transient selection,
  drafts, dialogs and pending actions. Production code creates no example
  activities or categories.

## Architecture

- Use strict TypeScript, React, React Router and Vite with npm.
- Group screens by feature. Keep domain logic independent of React components.
- Use Dexie and dexie-react-hooks with IndexedDB as the persistent source of truth.
  Use React state for transient UI and drafts. Avoid mirroring database records in stores.
- Use date-fns for date handling, Lucide React for icons, Motion for animation,
  dnd-kit for touch-friendly reordering and Recharts for charts.
- Use SCSS and SCSS Modules with shared tokens. Build lightweight components
  in-house. Avoid Tailwind CSS, Bootstrap, Material UI and other component frameworks.
- Use vite-plugin-pwa for installation and offline support.
- Use ESLint, Prettier, Vitest, React Testing Library and Playwright for development and verification.
