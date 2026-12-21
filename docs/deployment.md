# Deployment

The repository supports a static GitHub Pages site and an optional multiplayer server deployed separately. The Pages workflow and local production-path tests are configuration; they do not prove that the private repository has Pages enabled or that a live deployment has succeeded.

## GitHub Pages

The production URL is `https://aradpilevarjavid.github.io/yaldaverse/`. The project site is hosted below `/yaldaverse/`, so the workflow sets:

| Variable | Production value | Purpose |
| --- | --- | --- |
| `VITE_BASE_PATH` | `/yaldaverse/` | Vite asset base, router selection, and service-worker scope |
| `VITE_PUBLIC_APP_URL` | `https://aradpilevarjavid.github.io/yaldaverse` | Absolute share/challenge links, canonical metadata, and social preview images |
| `VITE_SERVER_URL` | empty | Disables online rooms in the static release |

These are public build-time values. Never put credentials or private tokens in a `VITE_*` variable.

### Routing and URLs

Root builds use `BrowserRouter` for local development and hosts with SPA rewrites. A non-root Vite base uses `HashRouter`, producing URLs such as `https://aradpilevarjavid.github.io/yaldaverse/#/party`. Route state and its query parameters remain after the hash, so poetry/persona challenges and room invitations can be opened or refreshed without GitHub Pages rewrites. The app builds activity links through a shared URL helper rather than embedding the repository path throughout the source.

Vite's `%BASE_URL%` is used for the HTML entry point and static icons. Fonts, CSS, JS chunks, and lazy-loaded activity chunks are emitted relative to the configured build base.

### PWA and offline behavior

The manifest uses directory-relative `start_url`, `scope`, and icon URLs. The service worker registers at `${BASE_URL}sw.js` with `${BASE_URL}` scope, discovers the Vite build manifest, and precaches generated JS/CSS/assets (including lazy chunks) under that scope. Navigation requests use network-first with the scoped app shell as the offline fallback; assets use cache-first. Versioned Yaldaverse caches are invalidated during activation. Requests outside the registration scope, other origins, the worker itself, and multiplayer socket traffic are not cached.

GitHub Pages does not offer configurable SPA rewrites or custom response headers. This deployment uses hash routing and does not claim that Vercel-style security/cache headers are applied by Pages. Local Vercel and Netlify/Cloudflare configuration remains in `vercel.json` and `apps/web/public/_redirects`.

### CI and deployment

- `.github/workflows/verify.yml` is the shared locked-install, lint, typecheck, content-validation, unit/integration/coverage, build, and Playwright workflow.
- `.github/workflows/ci.yml` runs verification on production-relevant changes. It classifies application, content, test, dependency, deployment, documentation, and agent-configuration changes. Initial pushes and manual runs check everything; a failed change comparison fails safely into full verification. Documentation-only and agent-configuration-only changes receive a successful lightweight required-check job without the browser/build suite.
- `.github/workflows/deploy.yml` runs only for `master` pushes that are not documentation/agent-only, or through `workflow_dispatch`. It verifies the commit, builds with the production base and public URL, runs the `/yaldaverse/` production regression suite, uploads `apps/web/dist`, and deploys that artifact. Failed verification or Pages regression tests prevent deployment. Concurrency serializes production releases so a queued older run cannot overwrite a later successful release.
- Configure **Settings → Pages → Build and deployment → GitHub Actions** and ensure Pages is available for the repository owner's plan. Protect `master` with the `Required verification` status check.
- Manual release: open **Actions → Deploy GitHub Pages → Run workflow**, select `master`, and run it. A dispatch from any other ref verifies but does not deploy.

### Local production-path verification

From the repository root with Node.js 22+ and dependencies installed:

```bash
VITE_BASE_PATH=/yaldaverse/ \
VITE_PUBLIC_APP_URL=https://aradpilevarjavid.github.io/yaldaverse \
VITE_SERVER_URL= \
npm run build
npx playwright install chromium
PLAYWRIGHT_GITHUB_PAGES=true PLAYWRIGHT_PREVIEW_PORT=4174 \
npx playwright test tests/e2e/github-pages.spec.ts
```

The Pages-specific Playwright checks use the production Vite preview under `/yaldaverse/`, not the development server. `npm run test:e2e` continues to build/test the root-path setup and starts with a local multiplayer URL for its multiplayer scenarios.

### Recovery and rollback

For a failed workflow, inspect the failing verification/Pages test step and download the `verification-failure-reports` or `github-pages-failure-reports` artifact. Fix the cause and merge a new commit to `master`; do not bypass the verification job. If Pages configuration or permissions are the cause, correct repository Pages settings or Actions permissions before rerunning from `master`.

Rollback by reverting the release commit on `master` and allowing the normal verification/deployment workflow to publish the resulting verified artifact. Do not force-push or deploy an unverified artifact. Keep the workflow run URL and Pages deployment URL as evidence of the release.

## Optional multiplayer server

GitHub Pages cannot host the Node.js + Socket.IO server. The game implementation remains in `apps/server`; the static production build hides online-room entry points and displays localized feedback when a visitor opens `/#/online` without a configured server. Local shared-device games remain available.

### Local

```bash
npm run dev:server   # http://localhost:8787, health at /health
```

### Production

Deploy `apps/server` on a Node.js host with HTTPS/WSS and restrict the allowed origin to the exact public web origin:

```bash
npm ci
PORT=8787 \
ALLOWED_ORIGINS=https://aradpilevarjavid.github.io \
ROUND_TIME_MS=45000 \
node node_modules/tsx/dist/cli.mjs apps/server/src/index.ts
```

Set `VITE_SERVER_URL=https://your-server.example` at web build time and rebuild/deploy to enable online rooms. Configure reverse-proxy WebSocket upgrades and health checks; do not use `*` for production origins. The server exposes `GET /health`. Rooms live in memory, so a restart clears them and horizontal scaling needs shared state or room routing.

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `8787` | HTTP and WebSocket port |
| `ALLOWED_ORIGINS` | local development origins | Comma-separated browser origins allowed by CORS |
| `ROUND_TIME_MS` | `45000` | Per-round deadline in milliseconds |

### Container

```bash
docker build -f Dockerfile.server -t yaldaverse-server .
docker run --rm -p 8787:8787 \
  -e ALLOWED_ORIGINS=https://aradpilevarjavid.github.io \
  yaldaverse-server
```

## Other static hosting

For Vercel, keep the root base path and use `vercel.json` for its SPA rewrite and cache headers. For Netlify or Cloudflare Pages, set build command `npm run build` and publish directory `apps/web/dist`; `apps/web/public/_redirects` supplies the SPA fallback. Configure `VITE_PUBLIC_APP_URL` for absolute production sharing and metadata. No public deployment has been claimed until the actual host is inspected.

Use [the release checklist](release-checklist.md) before a public launch.
