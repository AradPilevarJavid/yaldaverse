# Architecture

Yaldaverse is a static-first npm workspace monorepo with an optional realtime server.

```mermaid
flowchart TD
    V[Visitor] --> W[apps/web · React + Vite + React Router]
    W --> G[packages/game-engine · pure rules]
    W --> C[packages/content · Zod-validated fixtures]
    W --> I[packages/i18n · fa/en dictionaries]
    W --> S[packages/shared · types, protocol, research]
    W --> L[Local storage · sessionStorage + localStorage]
    W --> SW[Service worker + manifest]
    W -. optional WebSocket .-> R[apps/server · Socket.IO]
    R --> G
    R --> C
    R --> S
    R --> M[In-memory room store]
```

## Packages

| Path | Responsibility | Notes |
| --- | --- | --- |
| `apps/web` | UI, routing, local persistence, PWA, share-card rendering | Static build to `apps/web/dist` |
| `apps/server` | Optional authoritative multiplayer server | In-memory rooms, Socket.IO, health endpoint |
| `packages/game-engine` | Deterministic game rules and validators | No I/O, no clocks; time is injected |
| `packages/content` | Content collections and Zod schemas | All fixtures are parsed at import time |
| `packages/i18n` | Persian and English dictionaries | Key parity and non-empty tests |
| `packages/shared` | Shared types, protocol contracts, research module | Research collection is disabled |

## Web application

- **Routing:** React Router with lazy-loaded pages except the home page (`apps/web/src/App.tsx`).
- **Locale:** `LocaleProvider` sets `lang` and `dir` on `<html>` and stores the selection in `localStorage`. Switching language never resets game state because state lives outside the dictionary.
- **Persistence:** `useActivityState` wraps versioned envelopes (`v`, `activity`, `contentVersion`, `savedAt`, `state`). Restored state is fully validated by engine validators; invalid data is removed safely. Storage failures (private mode, disabled storage) fall back to in-memory play.
- **PWA:** `public/manifest.webmanifest`, `public/sw.js`, icons. The service worker precaches the shell and every chunk listed in the Vite build manifest (`dist/manifest.json`). Navigations are network-first; hashed assets are cache-first. Old `yaldaverse-*` caches are deleted on activate.
- **Share cards:** `apps/web/src/lib/shareCard.ts` renders a canvas at 1080×1350 or 1080×1080, waits for local fonts, uses no external images, and revokes object URLs after download.
- **Errors:** a top-level error boundary shows a localized recovery card. Feature errors (challenge links, clipboard, canvas) show inline messages.

## State boundaries

1. **Content** — immutable, validated fixtures.
2. **Game engine** — pure state transitions, seeded randomness, explicit validation.
3. **Presentation** — React components read state and call engine functions.
4. **Persistence** — envelope read/write with validation.
5. **Networking** — optional Socket.IO client and authoritative server.

## Server authority

The multiplayer server never trusts client-supplied scores, identities, or host status. Public room state (`PublicRoomState`) is sanitized and separate from internal state (`InternalRoom`). Unrevealed answer keys are not sent to clients.

## Deliberate non-goals for v0.1.0

- No database, accounts, or mandatory AI API.
- No full-text chat or moderation-dependent content.
- No multi-instance room synchronization.
