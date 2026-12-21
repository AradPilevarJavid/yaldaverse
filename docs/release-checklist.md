# Release checklist

Use before tagging `v0.1.0` or any public launch.

## Verified in this repository

- [x] Every navigation link points to a working page or activity.
- [x] Persian default with RTL; English switch works mid-game and persists.
- [x] Shared-device Party Room: 2–6 teams, 3/5/10 rounds, mixed mode, timers, rotation, ties, final standings.
- [x] Additional modes: Guess the Word, Charades, Emoji Riddles.
- [x] Hafez or AI: 5 and 10 rounds, reveal explanation and attribution, final recap, friend challenge links.
- [x] Persona quiz: 8 questions, 6 personas, reachability proof, refresh persistence, share and challenge.
- [x] Fal-e Hafez: intention step, virtual book, animated open with reduced-motion support, attributed poem, interpretation, persistence, no immediate repeat.
- [x] Share cards: portrait and square PNG downloads with verified dimensions.
- [x] Online multiplayer: two browser contexts finish a game; reconnect and server-unavailable fallback tested.
- [x] PWA: manifest, icons, service worker, offline reload and offline standalone activity.
- [x] Content validation and size targets pass.
- [x] Unit, integration, coverage, lint, typecheck, and build pass.
- [x] Playwright desktop and mobile-emulated suites pass.
- [x] Error boundary, corrupt-session recovery, invalid challenge handling, clipboard fallback.
- [x] Privacy page matches actual storage behavior and can clear local data.
- [x] Research preview disabled and labelled synthetic.

## Outstanding before public launch (external / maintainer decisions)

- [ ] Human content review of all collections and sign-off in `docs/content-review.md`.
- [ ] Verified poetry edition references and reuse terms; real provenance for generated excerpts if they replace drafts.
- [ ] Review the custom `MITNC-1.0` license and all third-party/content terms before public release.
- [ ] Configure GitHub Pages to use GitHub Actions, merge to `master`, and verify the resulting deployment at the production URL.
- [ ] Deploy multiplayer server with production `ALLOWED_ORIGINS` and HTTPS; set `VITE_SERVER_URL` and rebuild to enable online rooms.
- [ ] Set `VITE_PUBLIC_APP_URL` to the production URL and verify share/challenge links and cards.
- [ ] Test on at least one real phone (iOS Safari and Android Chrome).
- [ ] Run Firefox and WebKit Playwright projects.
- [ ] Run axe-core accessibility scan and Lighthouse on a documented mobile configuration; record scores.
- [ ] Review dependency audit and plan upgrades for react-router-dom, zod, and build/test tooling.
- [ ] Record a short demo and write release notes.
- [ ] Do not enable research collection until consent, retention, and deletion procedures are approved.

Workflow configuration and a successful local Pages build do not mean the live site has been deployed or verified.
