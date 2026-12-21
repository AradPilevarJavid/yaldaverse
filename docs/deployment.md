# Deployment

Two deployment modes are supported. They can be deployed together or separately. No public deployment was performed from this repository; these are tested build artifacts and instructions.

## Mode A — Static-first release

Build:

```bash
npm ci
VITE_PUBLIC_APP_URL=https://your-domain.example npm run build
# output: apps/web/dist
```

The build output contains:

- `index.html`, hashed JS/CSS in `assets/`
- `manifest.webmanifest`, `icon.svg`, `icon-maskable.svg`
- `sw.js` (service worker)
- `manifest.json` (Vite asset manifest used by the service worker for offline precaching)
- `og-image.jpg`, `robots.txt`, `sitemap.xml`, `_redirects`

### Deep links and SPA rewrites

The app uses React Router `BrowserRouter`. Hosts must rewrite unknown paths to `/index.html`.

- **Vercel:** `vercel.json` at the repository root sets rewrites, build output, and cache headers. Import the repository and deploy; no other settings are required.
- **Netlify / Cloudflare Pages:** set build command `npm run build` and publish directory `apps/web/dist`. `apps/web/public/_redirects` provides `/* /index.html 200`.
- **Other static hosts:** configure the same catch-all rewrite to `/index.html`. Do not rewrite `/assets/*`, `/sw.js`, `/manifest.webmanifest`, or `/manifest.json`.

### Offline behavior

After the first load, the service worker precaches the app shell and every chunk listed in `manifest.json`. It uses network-first for navigations, so a new deployment becomes visible on the next navigation without being trapped on an old bundle. Old `yaldaverse-*` caches are removed on activate. Online multiplayer traffic is never cached.

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_PUBLIC_APP_URL` | build time (web) | Public URL used in share links, challenge links, and cards |
| `VITE_SERVER_URL` | build time (web) | Full URL of the multiplayer server; empty disables online rooms on non-local hosts |

No secrets belong in `VITE_*` variables; they are embedded in the public bundle.

## Mode B — Multiplayer server

`apps/server` is a Node.js + TypeScript Socket.IO server. It is optional: the static app works when it is absent, and `/online` shows a localized error.

### Local

```bash
npm run dev:server   # http://localhost:8787, health at /health
```

### Production

```bash
npm ci
PORT=8787 \
ALLOWED_ORIGINS=https://your-web-origin.example \
ROUND_TIME_MS=45000 \
node node_modules/tsx/dist/cli.mjs apps/server/src/index.ts
```

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `8787` | HTTP and WebSocket port |
| `ALLOWED_ORIGINS` | local dev origins | Comma-separated browser origins allowed by CORS |
| `ROUND_TIME_MS` | `45000` | Per-round deadline in milliseconds |

- Health endpoint: `GET /health` returns JSON with service status, protocol version, and room count.
- Graceful shutdown: `SIGINT` and `SIGTERM` stop timers, clear the store, and close Socket.IO.
- Transport: terminate TLS at a reverse proxy or hosting platform; clients connect with WebSocket and polling fallback. Configure proxy timeouts for WebSocket upgrades.
- Set `VITE_SERVER_URL` to the public server URL (HTTPS) when building the web app, and rebuild.

### Container

`Dockerfile.server` builds a Node 22 image that runs the server with `tsx`:

```bash
docker build -f Dockerfile.server -t yaldaverse-server .
docker run --rm -p 8787:8787 \
  -e ALLOWED_ORIGINS=https://your-web-origin.example \
  yaldaverse-server
```

### Scaling limits

Rooms live in memory. Restarting the server clears rooms. Running multiple instances requires shared room state (for example a Redis adapter plus authoritative store) or deterministic room routing; neither is implemented.

## Release checks

Use [docs/release-checklist.md](release-checklist.md) before tagging a release.
