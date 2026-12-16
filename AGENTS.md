# Daily. development guidelines

- Read `PROJECT_SPEC.md` before implementing features.
- Keep the implementation simple and maintainable.
- Follow the existing feature-based structure.
- Use strict TypeScript.
- Avoid explicit `any` unless technically justified.
- Prefer functional React components and hooks.
- Keep business logic outside presentation components.
- Use IndexedDB for persistent application data. Keep Dexie writes in `src/database/repositories/`, add explicit schema versions for migrations and preserve event history.
- Keep scheduling and streak functions pure. Pass local calendar dates explicitly and use `src/utils/localDate.ts` for calendar arithmetic.
- Use isolated browser profiles and `DailyTestDB` for tests. Use fake-indexeddb only in tests. Never seed or reset a personal database during verification.
- Use SCSS Modules for component-specific styles.
- Use shared design tokens instead of hardcoded repeated values.
- Keep `DailyDB`, the application version, database schema, backup format and service worker revisions independent. Never clear personal data to recover from an error or update.
- Validate a backup before writing. Keep replacement atomic across every store and test rollback. Protect open drafts and pending writes before applying updates.
- Never introduce a backend, authentication, or external services without explicit approval.
- Never silently change established product requirements.
- Avoid unnecessary dependencies and premature abstractions.
- Test important business logic.
- Use the Node version in `.node-version` and npm with the tracked lockfile. Run lint, type checking, tests and a production build after significant changes.
- Run production Playwright checks for changes to workflows, layouts, persistence or offline behavior. Keep the route list, Workbox navigation allowlist and Pages rewrites consistent.
- Update relevant documentation when requirements or architecture change.
- Do not implement unrelated features.
- Keep secrets, personal backups, build output and emulator files out of Git. Do not commit, tag, push or deploy automatically.

Use Polish for the user interface and English for identifiers, comments and documentation.
See [README.md](README.md) for the directory layout, verification commands and release instructions.
