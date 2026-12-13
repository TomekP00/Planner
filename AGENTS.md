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
- Keep presentation fixtures separate from IndexedDB. Use fake-indexeddb only in tests.
- Use SCSS Modules for component-specific styles.
- Use shared design tokens instead of hardcoded repeated values.
- Preserve historical user data.
- Never introduce a backend, authentication, or external services without explicit approval.
- Never silently change established product requirements.
- Avoid unnecessary dependencies and premature abstractions.
- Test important business logic.
- Run lint, type checking, tests, and production build after significant changes.
- Update relevant documentation when requirements or architecture change.
- Do not implement unrelated features.
- Do not commit changes automatically.

Use Polish for the user interface and English for identifiers, comments and documentation.
See [README.md](README.md) for the phase scope, directory layout and verification commands.
