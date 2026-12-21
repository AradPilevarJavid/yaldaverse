# Changelog

## [0.1.0] — 2026-12-21

Initial complete implementation of Yaldaverse. Content remains versioned `1.0.0-draft` pending human review.

### Added

- Persian-first, RTL-by-default web app with English switching that preserves game state.
- Shared-device Party Room: 2–6 teams, 3/5/10 rounds, category selection and mixed mode, optional 30/60 second turn timers with explicit deadlines, team rotation, ties, restart, and final standings.
- Party game modes: Persian Riddles (30), Yalda Trivia (40), Hafez or AI, Guess the Word (41), Yalda Charades (40), and Emoji Riddles (20).
- Standalone Hafez or AI: 5 or 10 rounds, seeded answer positions, reveal with explanation and attribution, final recap, and versioned friend challenge links.
- Your Yalda Persona: 8-question quiz, 6 personas, deterministic weighted scoring with documented tie-breaking, refresh persistence, answer editing, restart, challenge link, and result sharing.
- Fal-e Hafez: intention step, virtual book, animated opening with reduced-motion support, 15 attributed poems with reflective readings, refresh persistence, and no immediate repeat.
- Unified share-card engine: portrait 1080×1350 and square 1080×1080 PNG export, preview, download, native share fallback, copy link, and team-name anonymization.
- Optional online multiplayer server (`apps/server`): room create/join/resume by code or URL, readiness, host authority, deadlines, reconnect tokens, host transfer, rematch, room expiry, rate limits, and sanitized public state.
- PWA: manifest, SVG icons, versioned service worker that precaches Vite chunks, offline shell fallback, and cache cleanup.
- Content schemas and validation script with size targets and duplicate detection.
- Isolated, disabled-by-default research module with synthetic preview dashboard at `/research`.
- Culture, About & credits, Privacy, and Not Found pages.
- Unit, property-style, server integration, and Playwright end-to-end tests.
- CI workflow with change detection, static checks, coverage, build, and E2E with failure artifacts.
- Deployment files: `vercel.json`, Netlify/Cloudflare `_redirects`, `Dockerfile.server`, `.env.example`.
- Documentation set under `docs/`.

### Security

- Authoritative server state, cryptographic session tokens, payload validation, rate limits, bounded rooms, explicit CORS, and message-size limits.
- Removed unsafe nickname characters and validated all restored session state.

### Known limitations

- Content requires human review; draft AI provenance placeholders remain.
- No open-source license has been selected.
- Rooms are in memory; no horizontal scaling support.
- Dependency audit has 9 advisories, mostly in dev tooling; fixes need major upgrades.
