# Yaldaverse · یلداورس

> One night. Endless memories.
> A Persian-first digital gathering for Shab-e Yalda.

Yaldaverse brings the atmosphere of a Yalda gathering to the web: short party games, Persian poetry, a playful personality quiz, Fal-e Hafez, and shareable result cards. It works without an account, without an AI service, and offline after the first visit. An optional multiplayer server adds live rooms.

- **Maintainer:** [Arad Pilevar Javid](https://github.com/AradPilevarJavid)
- **Repository:** <https://github.com/AradPilevarJavid/yaldaverse>
- **License:** [MIT + No Claude License (`MITNC-1.0`)](LICENSE), a custom license with scope and exclusions described in the license file.

## Status

Version `0.1.0`. The features listed below are implemented and tested.

- Content is marked version `1.0.0-draft`. It passes schema validation but still needs human review before it can be treated as final. See [docs/content-review.md](docs/content-review.md).
- The public site is deployed at <https://aradpilevarjavid.github.io/yaldaverse/>.
- The optional research feature is disabled by default and shows synthetic preview data only.

## Demo:

<img src="assets/screenShot.png" alt="Login screen">


## Features

| Activity | Route | Persian | English |
| --- | --- | --- | --- |
| Shared-device Party Room | `/party` | Riddles, trivia, Hafez or AI, Guess the Word, Charades, Emoji Riddles | ✓ |
| Hafez or AI? (standalone) | `/poetry` | 5 or 10 rounds, reveal with explanation and source, friend challenges | ✓ |
| Your Yalda Persona | `/persona` | 8 questions, 6 personas, deterministic result, share and challenge | ✓ |
| Fal-e Hafez | `/fal` | Virtual book, 495 complete Ganjoor ghazals, bilingual draft reflections and persistent draw history | ✓ |
| Online room (optional) | `/online` | Room codes, invite links, host authority, reconnects, rematch; hidden until a server URL is configured | ✓ |
| Yalda culture | `/culture` | Culture page with attribution notes | ✓ |
| About, privacy, research preview | `/about`, `/privacy`, `/research` | Credits, data practices, synthetic research dashboard | ✓ |

Other built-in behavior:

- Persian is the default language with full RTL layout. English switches live without losing game progress.
- Party Room: 2–6 teams, 3/5/10 rounds, optional 30/60 second turn timers, category selection including mixed mode, team rotation, ties, and safe device handover.
- PWA: manifest, icons, installable app, service worker with versioned caches, offline reload and offline standalone play.
- Share cards: portrait 1080×1350 and square 1080×1080 PNG export, preview, download, native share, copy link, and optional team-name anonymization.
- Accessibility: skip link, semantic HTML, visible focus, keyboard navigation, live regions, reduced-motion support, and text labels alongside color.

## Quick start

Requirements: Node.js 22 or newer and npm.

```bash
git clone https://github.com/AradPilevarJavid/yaldaverse.git
cd yaldaverse
npm ci
npm run dev            # web app at http://localhost:5173
npm run dev:server     # optional multiplayer server at http://localhost:8787
npm run dev:all        # both together
```

No environment variables are required for the static app. For production-style configuration, copy `.env.example` and adjust values.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server for the web app |
| `npm run dev:server` | Start the optional Socket.IO server with auto-reload |
| `npm run dev:all` | Start web and server together |
| `npm run lint` | ESLint over the repository |
| `npm run typecheck` | TypeScript check for every workspace |
| `npm run validate:content` | Validate all content collections and size targets |
| `npm test` | Unit and server integration tests (Vitest) |
| `npm run test:coverage` | Tests with V8 coverage |
| `npm run test:integration` | Real Socket.IO server integration tests |
| `npm run test:e2e` | Build the web app, then run Playwright tests |
| `npm run build` | Production build of the static web app |
| `npm run preview` | Serve the production build locally |
| `npm run check` | Lint, typecheck, content validation, unit tests, and build |

For end-to-end tests without a Playwright browser download, set `PLAYWRIGHT_CHANNEL=msedge` or `chrome`.

## Architecture

```mermaid
flowchart LR
    V[Visitor] --> W[apps/web · React + Vite]
    W --> E[packages/game-engine]
    W --> C[packages/content]
    W --> I[packages/i18n]
    W --> S[packages/shared]
    W -. optional .-> R[apps/server · Socket.IO]
    R --> E
    R --> C
    R --> S
```

- `packages/game-engine` — pure, deterministic game rules, seeded randomness, validators, persona scoring, Fal selection, challenge links. No I/O.
- `packages/content` — Zod-validated fixtures for every collection.
- `packages/i18n` — `fa` and `en` dictionaries with a key-parity test.
- `packages/shared` — shared types, protocol contracts, and the isolated research module.
- `apps/web` — React UI, local persistence, PWA, share-card renderer.
- `apps/server` — optional authoritative multiplayer server with in-memory rooms.

More detail: [docs/architecture.md](docs/architecture.md), [docs/game-engine.md](docs/game-engine.md), [docs/multiplayer-protocol.md](docs/multiplayer-protocol.md).

## Game rules (summary)

- **Scoring:** a correct answer is worth 10 points. Wrong, skipped, or expired turns score 0. Ties stay ties.
- **Party turns:** teams answer one at a time on one device. The correct answer is never shown until every team has answered. A repeated or out-of-turn answer is rejected by the engine.
- **Timers:** optional and based on explicit deadlines (`turnDeadline`). The engine accepts the current time as an argument, so tests are deterministic. A late answer is recorded as expired with zero points.
- **Hafez or AI:** each round shows two Persian excerpts. Answer positions use independent random coin flips (with all-same sessions rerolled), so there is no fixed number of authentic poems in each position. Provenance is revealed only after answering. Offline clients contain answer data; the standalone game is not cheat-proof.
- **Persona:** each answer adds integer weights to personas. The persona with the most points wins; ties go to the persona listed first in the quiz definition. All six personas are reachable (tested).
- **Fal-e Hafez:** draws from all 495 Ganjoor ghazals without replacement until the collection is exhausted. Bilingual AI-authored thematic reflections are marked unreviewed. See [Fal dataset and provenance](docs/fal-hafez.md).

## Testing

- `npm test` runs the unit and server integration tests, including tests against a real local Socket.IO server.
- `npm run test:coverage` runs the same suite with V8 coverage.
- `npm run test:e2e` builds the root-path app and runs Playwright tests on desktop Chromium and mobile emulation.
- The GitHub Pages deployment workflow separately tests the production build under `/yaldaverse/`, including routing, assets, offline behavior, and mobile layout.
- CI currently targets Chromium. Firefox, WebKit, physical-device testing, Lighthouse, and axe-core are not part of the configured checks.

Details and scenarios: [docs/testing.md](docs/testing.md).

## Deployment

### Static-first (recommended)

```bash
VITE_BASE_PATH=/yaldaverse/ \
VITE_PUBLIC_APP_URL=https://aradpilevarjavid.github.io/yaldaverse \
npm run build
# upload apps/web/dist to GitHub Pages
```

- The GitHub Pages workflow builds `apps/web/dist` under `/yaldaverse/`, runs production-path regression tests, then deploys the verified artifact from `master`.
- Subdirectory builds use hash routes (for example `/#/party`) so direct links and refreshes do not need host rewrites. Root builds retain BrowserRouter for Vercel and local compatibility.
- `VITE_PUBLIC_APP_URL` supplies absolute challenge/share links and canonical/social metadata. `VITE_SERVER_URL` is empty for the static production release, so online-room entry points are hidden and direct visits explain that online play is not configured.
- The service worker registers and caches only within the configured base path. GitHub Pages does not support custom response headers or SPA rewrites; the app does not claim otherwise.
- `vercel.json` and `apps/web/public/_redirects` remain available for other deployment targets.

### Multiplayer-enabled

Deploy `apps/server` separately (Node 22). `Dockerfile.server` is included.

```bash
PORT=8787 \
ALLOWED_ORIGINS=https://your-web-origin.example \
ROUND_TIME_MS=45000 \
node node_modules/tsx/dist/cli.mjs apps/server/src/index.ts
```

Set `VITE_SERVER_URL=https://your-server.example` when building the web app. The server exposes `GET /health`. Rooms are in memory only; horizontal scaling needs shared state or room routing. Full guide: [docs/deployment.md](docs/deployment.md).

## Content contribution

All content lives in `packages/content/src/fixtures/` and is validated by Zod schemas. Contributors must record provenance for poetry and keep draft placeholders honest until review is complete. Read [docs/content-contribution.md](docs/content-contribution.md) and [docs/content-review.md](docs/content-review.md).

## Privacy

- Game state is saved in `sessionStorage`; the Fal result, draw history, and language preference are saved in `localStorage`.
- No accounts, analytics, or advertising trackers exist.
- Multiplayer data lives in server memory and expires after two idle hours.
- Fal intentions are never typed or sent.
- Research collection is disabled. The `/research` page shows explicitly labelled synthetic data.
- The Privacy page in the app explains what is stored and has a button to clear local data.

## Known limitations

- Poetry and generated excerpts are drafts with placeholder provenance (`draft-llm-2026-12`, `draft-v1`). Do not present them as verified or reviewed.
- The content collection has not been reviewed by a human specialist.
- Offline play cannot hide answers from a determined user.
- The multiplayer server holds rooms in memory and cannot scale horizontally as-is.

## Licensing

The repository is licensed under the custom [MIT + No Claude License (`MITNC-1.0`)](LICENSE), declared as `LicenseRef-MITNC-1.0` in package metadata. It is not the standard MIT license; read the actual terms. Third-party terms still apply:

- **Ganjoor Hafez dataset** is distributed separately under CC BY-NC-SA 4.0. See [dataset attribution and license](docs/fal-hafez.md).
- **Vazirmatn font** (`@fontsource/vazirmatn`) is bundled locally under the SIL Open Font License 1.1.
- **Hafez poems** are public-domain historical works, but some recorded source editions still need verification before their attributions can be considered final.
- **Generated excerpts** and **original copy** need maintainer review before redistribution claims.
- **Share-card / home illustrations** are original SVG code in this repository; the social preview image was generated for this project.

See [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), and [docs/](docs/).

---

**Built for Yalda. Designed to last beyond one night.**

یلداتون مبارک 🍉

