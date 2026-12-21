# Contributing

Thank you for helping Yaldaverse. Please keep changes small, focused, and tested.

## Setup

```bash
npm ci
npm run dev
```

Node.js 22 or newer is required.

## Before opening a pull request

Run the quality gate:

```bash
npm run check       # lint, typecheck, content validation, unit tests, build
npm run test:e2e    # Playwright; set PLAYWRIGHT_CHANNEL=msedge if browsers are unavailable
```

Add tests for new rules, validators, content, or UI flows. Do not disable or weaken tests to make a build pass.

## Conventions

- Keep game rules in `packages/game-engine` pure and deterministic. Inject clocks and seeds.
- Validate data at trust boundaries (content schemas, session envelopes, Socket.IO payloads).
- Add UI text to both `packages/i18n/src/fa.ts` and `packages/i18n/src/en.ts`; key parity is tested.
- Use CSS logical properties so RTL and LTR share styles.
- Do not commit `.env` files, secrets, or personal data.
- Preserve existing unrelated changes.

## Content and poetry

Follow [docs/content-contribution.md](docs/content-contribution.md). Do not invent provenance, reviews, or sources. Keep draft placeholders until a real review or real model record exists.

## Architecture changes

Shared package contracts (`packages/shared`, `packages/content` schemas) affect several workspaces. Describe contract changes clearly in the pull request and update docs.

## Licensing

The repository includes a custom MIT + No Claude License in `LICENSE` and declares `LicenseRef-MITNC-1.0` in package metadata. It is not the standard MIT license. Do not modify its terms or the declared identifier without the maintainer's decision; content and third-party assets may have separate terms.
