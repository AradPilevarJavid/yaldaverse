# Yaldaverse Implementation Plan

Source of intent: `README.md` (v0.1.0 proposal). This plan turns the README roadmap into
ordered, dependency-aware work with acceptance criteria and risks.

## 1. Repository status

- Only `README.md` exists. There is no code, scaffold, package manager, CI, or license.
- There is no `AGENTS.md` and no existing conventions to preserve.
- Git has one commit (`8dbda68 Initial commit`) on `master`, clean working tree.
- Conclusion: the repository is empty, so **M0 (Foundation) must come first** and every other
  workstream depends on it. README section 8 requires this.

## 2. Recommended architecture (P0, static-first)

Per README section 5, ship a static web app with clear module boundaries. Do **not** add a
database, auth, or mandatory LLM calls for v0.1.

- **Monorepo** (npm workspaces): `apps/web`, `packages/game-engine`, `packages/content`,
  `packages/i18n`, `packages/shared`, `scripts/`, `tests/`, `docs/`, `.github/workflows/`.
- **Web**: React + TypeScript + Vite, React Router, CSS design tokens (Tailwind optional),
  local bundled fonts and artwork.
- **Game engine**: pure TypeScript, no I/O, seeded randomness, deterministic scoring.
- **Content**: versioned JSON/TS fixtures validated with Zod. Public prompts and answer keys
  stay in separate records.
- **i18n**: versioned `fa` / `en` dictionaries, Persian default, full RTL.
- **Optional P1** (`apps/server`): Node + WebSockets using the agreed protocol and shared
  contracts. It must not block P0.

## 3. Shared contracts to freeze before parallel work

Freeze these in `packages/shared` and `packages/content` at the end of M0 so all workstreams
can start in parallel:

- Types from README: `RoomPhase`, `GameKind` (`riddle | trivia | poetry`), `RoundPrompt`
  (no answer key), `RoundAnswer`, `GameState`, `PoetryPair`.
- Content schemas (Zod): pair fields, source references, reuse notes, `contentVersion`;
  riddle/trivia item schema with separate internal answer key; persona scoring table schema.
- Engine boundary: pure transition functions (`start`, `submitAnswer`, `reveal`, `advance`)
  taking a seed and explicit state, returning new state. No persistence, timers, or network.
- i18n key namespace and locale type (`fa | en`).
- Share-card props contract (activity, title, result, branding, URL) with no private fields.

## 4. Milestones, dependencies, and acceptance criteria

Order: **M0 → M1 ∥ M2 → M3 → M4**. P1 (M5, M6) starts only after M4 passes. M7 is P2.

### M0 — Foundation (P0) — first, unblocks everything
Build: workspace scaffold, package manager lockfile, Vite app, React Router routes (home,
game setup, round, reveal, scoreboard, poetry game, persona quiz, persona result, fal,
about/credits, privacy), RTL/LTR shell, design tokens, shared types and content schemas,
ESLint/typecheck/Vitest, GitHub Actions CI, deployable home page, `.env.example` only if
needed (static release should need none).

Depends on: nothing.
Acceptance: `npm ci`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`,
`npm run build` all pass locally and in CI; home page deploys and loads; fa default with RTL,
en switch keeps working on navigation; shared types and schemas are frozen and reviewed.
Risks: contract churn after parallel work starts. Mitigation: one integration owner approves
any change to `packages/shared` and `packages/content` schemas.

### M1 — Core games (P0)
Build: pure game engine (scoring, ties, one answer per round, legal/illegal transitions,
seeded random answer order), validated fixtures for Persian Riddles, Yalda Trivia, and
Hafez or AI; shared-device Party Room (host sets team names and round count, explicit team
turns, hidden answer until reveal, optional timers); standalone Hafez or AI (5 rounds,
both answer positions appear, reveal explanation + source, final score).
Depends on: M0 contracts.
Acceptance: unit tests cover scoring, ties, randomized option IDs, illegal transitions;
content validation tests cover unique IDs, valid keys, nonempty translations, recorded
provenance; two or more teams complete a 3-round shared-device session with an accurate
scoreboard; a 5-round Hafez or AI session completes from local data, both answer positions
appear, explanations and sources reveal correctly, score is accurate. Works with no API key.
Risks: unverified poetry rights or accidental AI copying. Mitigation: human content review
gate before fixtures are marked launch-ready; record edition, source, reuse terms, model ID,
date, and prompt version.

### M2 — Solo activities (P0) — runs in parallel with M1 after M0
Build: Persona quiz (6–10 questions, 6 personas, transparent deterministic weight table with
documented tie-break, every persona reachable, original illustrations, Persian result card);
Fal-e Hafez (virtual book interaction, no wish input, verified poem with preserved line
breaks, attribution/source, curated reflective reading, share card, no API key).
Depends on: M0 contracts, reviewed content fixtures.
Acceptance: persona result is stable and reproducible, never invalid, every persona reachable
(tested), works without backend, Persian card readable; Fal returns a verified poem,
preserves line breaks, shows attribution, works without API key.
Risks: persona ties or unreachable personas; cultural accuracy of interpretations. Mitigation:
reachability test over scoring table; human review of Fal readings and persona copy.

### M3 — Sharing (P0)
Build: one reusable share-card component (portrait 1080×1350) for all activities; local fonts
and artwork; waits for Persian fonts before export; download, copy-link, native share with
fallbacks; no private tokens, wishes, or research IDs on cards; navigation and polished
empty/error states.
Depends on: M1 and M2 result shapes.
Acceptance: card export shows correct joined Persian letters and RTL; all four activities
produce a card; copy-link and download work with fallbacks; end-to-end tests cover the four
activities, refresh behavior, language switching, and card export.
Risks: font loading race in export; RTL text shaping. Mitigation: explicit font-ready wait and
visual check of generated cards.

### M4 — Launch hardening (P0) — release gate
Build: automated tests (unit + Playwright smoke), mobile/desktop and RTL checks, keyboard and
focus, contrast, reduced motion, offline fixture loading, invalid input handling; content
rights review; credits, license, third-party notices, privacy notice; public deployment
verified including deep links; short demo and release notes.
Depends on: M1, M2, M3 complete.
Acceptance: README section 10 release checklist passes; production build and all checks pass;
deployed URL opens directly; share links and Persian cards work on a real phone; unfinished
optional features are hidden or labeled.
Risks: launch scope too wide. Mitigation: defer P1 features and document them; ship smaller
stable scope if time is short.

### M5 — Multiplayer (P1) — only after M4
Build: optional `apps/server` with versioned protocol from README (`room:create`, `room:join`,
`room:resume`, `game:start`, `round:answer`, `game:advance`; `room:state`, `round:prompt`,
`round:reveal`, `game:finished`, `error`); ephemeral in-memory rooms, short codes, host
authority, session-token reconnect, room expiry, payload validation, idempotent retries.
Depends on: frozen shared contracts and engine from M0/M1.
Acceptance: two separate browsers complete a room; invalid codes, non-host actions, duplicate
answers, disconnects, expired sessions, and concurrent answers are handled and tested.
Risks: scope creep and cost. Mitigation: keep server optional and separate; no P0 dependency.

### M6 — Evaluation (P1/P2) — only after M4
Build: explicit opt-in research mode with clear explanation, play-without-participating path,
validated submissions (round ID, order, answer, correctness, content version, optional
familiarity), rate limiting, no names or raw IPs, retention/deletion policy, aggregate
dashboard, documented methodology and limitations. Server-only AI credentials if any.
Depends on: M5 only if online scored mode is needed.
Acceptance: opt-in is separate from play; repeated submissions are filtered; data is
de-identified; methodology document states sample size, uncertainty, and limitations.
Risks: privacy harm or overstated claims. Mitigation: human review of policy; never describe
proposed research as completed.

### M7 — Expansion (P2)
Choose one future idea from README section 6 based on player feedback. No work before M4.

## 5. Parallel workstreams after M0

| Workstream | Owns | Depends on | Handoff |
| --- | --- | --- | --- |
| Foundation / integration | Root config, shared contracts, CI, routing | — | Frozen types and conventions |
| Frontend / visual design | App shell, navigation, responsive RTL/LTR | M0 | Reusable layouts and components |
| Party games | Engine + local party screens | M0 contracts | State-machine tests, working flow |
| Poetry | Corpus, pair pipeline, Hafez or AI, Fal | M0 schemas, human review | Validated data with provenance |
| Persona / sharing | Quiz scoring, archetypes, card renderer | M0 contracts, engine boundary | Scoring tests, tested export |
| Remote backend (P1) | Room server, sessions, protocol | M4 passed | Integration tests, deploy config |
| QA / release | Cross-browser, a11y, privacy, docs, deploy | M1–M3 | Release checklist, launch status |

Run workstreams on small independent branches or worktrees. One integration owner controls
shared packages, lockfile, env vars, and merges. Each handoff states what changed, affected
files, tests run, contract changes, and blockers. Flag ambiguous cultural or licensing points
for human review; do not invent answers.

## 6. Key risks and open decisions

1. **Licensing**: code license chosen by maintainer; poetry corpus, translations, generated
   content, fonts, and illustrations need separate provenance and reuse review.
2. **Content authenticity**: every Hafez excerpt needs a verified reusable edition; every AI
   excerpt needs recorded model, date, prompt version, and human review for copying.
3. **Client-side answer visibility**: offline play exposes answer provenance; do not claim it
   is secure; server-backed modes must hide it until submission.
4. **Contract drift** during parallel work: freeze schemas in M0 and route changes through
   the integration owner.
5. **Scope pressure**: P1 must not block launch; defer and document if time is short.

## 7. Progress status (M0–M8 complete in v0.1.0)

- **M0 — Foundation:** done. Workspace, shared types, schemas, i18n, routed shell, tokens, fonts, PWA assets.
- **M1 — Core games:** done with draft content. Pure engine, validators, session envelopes, timers,
  party state machine, poetry sessions, seeded option order.
- **M2 — Additional modes and party expansion:** done. 2–6 teams, 3/5/10 rounds, categories, timers,
  rotation, Guess the Word, Charades, Emoji Riddles.
- **M3 — Persona and Fal:** done. 8 questions, 6 personas, reachability proof, Fal flow with 15 poems.
- **M4 — Hafez or AI improvements:** done. 5/10 rounds, balanced positions, recap, friend challenge links.
- **M5 — Share cards and visual polish:** done. Portrait/square PNG, preview, download, share fallback,
  anonymization, responsive CSS with logical properties.
- **M6 — Content expansion:** done to size targets (30/40/20/41/40/20/15/8 questions/6 personas). Draft
  provenance retained; human review still required.
- **M7 — Offline, accessibility, robustness:** done for verified items. PWA/service worker, error boundary,
  corrupt session recovery, reduced motion, keyboard access. Automated axe and Lighthouse were not run.
- **M8 — Static quality gates:** pass. `lint`, `typecheck`, `validate:content`, `test` (109),
  `test:coverage`, 24 Playwright E2E tests, `build`.
- **M9 — Multiplayer:** done. `apps/server`, typed protocol, integration tests, two-browser E2E,
  reconnect, host transfer, expiry, rate limits.
- **M10 — Research foundation:** done as disabled-by-default module and synthetic dashboard.
- **M11 — Docs, deployment artifacts, security review:** done. No public deployment was performed.
- **M12–M13 — Regression run, diff review, commit:** done in the implementation commit.

### Remaining before public launch

See `docs/release-checklist.md`: human content review, verified poetry editions/provenance,
maintainer license choice, real deployment and physical-device tests, Lighthouse/axe run,
and dependency upgrade planning.
