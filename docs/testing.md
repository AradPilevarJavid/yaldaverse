# Testing

## Test layers

| Layer | Command | Location |
| --- | --- | --- |
| Engine, content, i18n, research unit tests | `npm test` | `packages/**/*.test.ts` |
| Server integration tests (real local Socket.IO server) | `npm run test:integration` | `apps/server/src/server.test.ts` |
| Coverage | `npm run test:coverage` | `coverage/` |
| End-to-end (Playwright) | `npm run test:e2e` | `tests/e2e/` |
| Content validation | `npm run validate:content` | `scripts/validate-content.ts` |

## End-to-end configuration

`playwright.config.ts` starts two web servers:

1. `vite preview` serving the production build at `http://localhost:4173` (run `npm run build` first; `npm run test:e2e` does this for you).
2. The Socket.IO server at `http://127.0.0.1:8787` with `ALLOWED_ORIGINS` for the preview origin.

Projects:

- `chromium-desktop` — desktop Chrome profile, all specs except mobile.
- `chromium-mobile` — Pixel 7 emulation, runs `tests/e2e/mobile.spec.ts`.

By default Playwright uses its bundled Chromium. If the browser download is unavailable, set `PLAYWRIGHT_CHANNEL=msedge` (or `chrome`) to use an installed Chromium-based browser. This repository's latest local run used `PLAYWRIGHT_CHANNEL=msedge`.

In CI, `npx playwright install --with-deps chromium` installs standard Chromium.

## End-to-end scenarios covered

`tests/e2e/core.spec.ts`

- Homepage in Persian with RTL layout and all activity links
- Language switch to English and persistence after reload
- All navigation routes render without the error boundary
- Corrupted session/local storage recovers without crashing
- Keyboard-only skip link navigation
- Reduced-motion mode
- Offline reload and offline activity navigation after service worker caching

`tests/e2e/party.spec.ts`

- Two teams finish three rounds with valid final standings
- Refresh resumes an in-progress party game
- A timed turn expires using Playwright's installed clock
- Six teams and start-team rotation

`tests/e2e/poetry.spec.ts`

- Five rounds complete; sources are hidden until reveal; final score and recap
- Challenge link copies, opens for a friend with the same round count, and starts a new session
- Invalid and oversized challenge links recover

`tests/e2e/persona-fal.spec.ts`

- Persona quiz completes and shows result traits and disclaimer
- Persona progress survives refresh and answers can be revised
- Same answers give the same persona after a restart
- Fal returns a complete ghazal with attribution, migrates legacy readings, keeps the result and cycle history after refresh, exhausts and restarts the cycle, and draws offline
- Portrait (1080×1350) and square (1080×1080) share-card downloads have exact PNG dimensions

`tests/e2e/online.spec.ts`

- Two independent browser contexts create/join one room, finish a five-round game, check standings, and rematch
- Page content does not include unrevealed answer keys
- A disconnected player resumes after refresh
- A blocked multiplayer server shows an error and local party play still works

`tests/e2e/mobile.spec.ts`

- Mobile menu opens, navigates, and sets `aria-expanded`
- No horizontal overflow on home and inner routes at the Pixel 7 viewport

## Last recorded results

| Check | Result |
| --- | --- |
| `npm run lint` | pass |
| `npm run typecheck` | pass |
| `npm run validate:content` | pass |
| `npm test` | 109 tests in 8 files pass |
| `npm run test:coverage` | 93.4% statements, 82.98% branches overall |
| `npm run build` | pass; main JS chunk 119.2 KB gzipped, CSS 5.7 KB gzipped |
| `npm run test:e2e` | 24 tests pass (desktop + mobile emulation) via Microsoft Edge channel |

## Coverage details

| Area | Statements | Branches |
| --- | --- | --- |
| game-engine | 94.65% | 84.53% |
| content schemas | 89.76% | 88.63% |
| shared (protocol + research) | 100% | 90.9% |
| i18n | 98.18% | 100% |
| server | 87.2% | 77.32% |

The server branch coverage is below the 80% target. Untested branches are mostly timer callbacks and transfer paths. `apps/server/src/index.ts` (process entry) is covered only at 0% because it starts a server process; it is included in the report.

## Not verified here

- Firefox and WebKit
- Real physical phones (only browser emulation was used)
- Automated accessibility scan (axe-core) and Lighthouse scores
- Multi-instance server behavior
