# Repository Guidelines

## Project Structure & Module Organization

Yaldaverse is a Persian-first web app for Shab-e Yalda, organized as an npm workspaces monorepo.

- `apps/web/` contains the React/Vite frontend, with pages, components, hooks, styles, and public PWA assets.
- `apps/server/` contains the optional authoritative Socket.IO multiplayer server.
- `packages/game-engine/` contains deterministic game rules. `packages/content/` holds Zod schemas and content fixtures.
- `packages/i18n/` contains Persian and English dictionaries. `packages/shared/` defines shared types and protocol contracts.
- `tests/e2e/` contains browser tests. Unit and integration tests live alongside source files. See `docs/` for architecture and contribution details.

## Build, Test, and Development Commands

After each task, test the project. if the tests pass make commits.
Use Node.js 22 or newer. Run commands from the repository root.

- `npm ci` installs locked dependencies.
- `npm run dev` starts the frontend on port 5173; `npm run dev:all` also starts multiplayer on port 8787.
- `npm run build` creates the production bundle in `apps/web/dist/`.
- `npm run preview` serves the production build locally.
- `npm run check` runs lint, type checking, content validation, tests, and build.

## Coding Style & Naming Conventions

Use strict TypeScript, ES modules, two-space indentation, double quotes, and existing ESLint conventions. Use PascalCase for React components and types, camelCase for functions and variables, and `use` prefixes for hooks. Use type-only imports where applicable. Keep engine logic pure and inject seeds and clocks. Validate external inputs. Add UI strings to both locale dictionaries and use CSS logical properties for RTL/LTR support.

## Testing Guidelines

Use Vitest for `*.test.ts` files and Playwright for `tests/e2e/*.spec.ts`. Run `npm test`, `npm run test:integration`, `npm run test:coverage`, and `npm run test:e2e` as appropriate. Add tests for new rules, validators, content, and UI flows. Coverage uses V8 with no configured numerical threshold. Preserve existing coverage and test assertions.

## Commit & Pull Request Guidelines

Prefer focused, descriptive commits using recent conventions (`feat: ...`, `fix: ...`). Before opening a PR, run `npm run check` and `npm run test:e2e`. Describe changes and tests, link relevant issues, include screenshots for visual changes, and document shared contract changes.

## Privacy & Content

Preserve account-free offline play and private Fal intentions. Keep secrets and personal data out of Git. Follow `docs/content-contribution.md` and retain honest draft provenance until verified.
