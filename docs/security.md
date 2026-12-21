# Security review

Review date: 2026-12-21. Scope: web app, game engine, content pipeline, optional multiplayer server.

## Checked

- **XSS / HTML injection:** React escapes all rendered text. The server strips `<` and `>` and control characters from nicknames and stores no markup. No `dangerouslySetInnerHTML` exists in the web app.
- **Client/server trust:** The server ignores client-supplied scores, player IDs, and host flags. Room membership and host checks are done from socket-bound player state. Public room state is built by a dedicated serializer and never includes unrevealed answer keys.
- **Tokens:** Session tokens use `crypto.randomBytes(24)`; player IDs use 8 random bytes. Tokens are sent only in create/join/resume acknowledgements and are stored in `sessionStorage`.
- **Challenge links:** Base64url payloads carry only version, activity, round count, and pair IDs. They are length-limited, pattern-validated, and reject unknown versions, activities, duplicate IDs, and malformed base64/UTF-8.
- **Persistence:** Stored JSON is validated by full-state validators. Invalid envelopes are deleted safely. No tokens or secrets are stored in share cards or public links.
- **Message size:** Socket.IO `maxHttpBufferSize` is 4096 bytes.
- **Rate limits and capacity:** 40 actions per 10 seconds per socket; max 8 players per room; max 200 active rooms; room idle expiry of 2 hours with periodic cleanup.
- **CORS:** Explicit `ALLOWED_ORIGINS`; `*` is only for local tests. Default origins are localhost development ports.
- **Prototype pollution:** Incoming payloads are checked as plain objects and only expected fields are read. Room and player maps use `Map`, not object dictionaries. No recursive merge of untrusted objects exists.
- **Path handling:** No user-supplied filesystem paths. Static hosting serves the build output only.
- **Secrets:** No secrets are required for the static app. Server configuration uses environment variables. `.env` files are ignored by git; `.env.example` has no real values. The built frontend bundle was checked for accidental secrets; it contains only public configuration.
- **Share-card safety:** Cards use canvas text only, no remote images, so exports are not tainted. Team names can be hidden before rendering. Fal intentions and room tokens never reach the card model.

## Dependency audit

`npm audit` reports 9 vulnerabilities (4 moderate, 2 high, 3 critical). No automatic breaking upgrades were applied.

| Package | Severity | Scope | Status |
| --- | --- | --- | --- |
| `react-router-dom` / `react-router` | high / moderate | production web dependency | Fix requires React Router 7 (breaking). Not upgraded in this task. The app uses static internal routes with no user-supplied redirect targets. |
| `zod` < 4.6.6 | high | production (content validation) | Fix requires Zod 4 (breaking API). Content is bundled static fixtures, not untrusted oversized input. Revisit before accepting untrusted content. |
| `vite`, `esbuild`, `vitest`, `vite-node`, `tinypool`, `@vitest/mocker`, `@vitest/coverage-v8`, `glob`, `minimatch`, `test-exclude` | critical / moderate | development and test tooling | Not shipped to users. Fix requires major upgrades (Vite 8, Vitest 5). Plan a dedicated upgrade task. |

Production-only audit (`npm audit --omit=dev`) reports 3 vulnerabilities (react-router-dom and zod).

## Manual follow-ups for the maintainer

- Upgrade tooling and runtime dependencies in a dedicated, tested change.
- Configure strict CORS for the production multiplayer origin.
- Serve the static site and server strictly over HTTPS.
- If research collection is ever enabled, complete the consent, retention, and deletion procedure in [research-methodology.md](research-methodology.md) first and add server-side rate limiting and storage controls.
