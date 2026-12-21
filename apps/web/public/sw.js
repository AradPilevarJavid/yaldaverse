const CACHE_VERSION = "yaldaverse-v3";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const SCOPE_URL = new URL(self.registration.scope);
const SCOPE_PATH = SCOPE_URL.pathname;
const APP_SHELL_URLS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon.svg",
  "icon-maskable.svg",
  "robots.txt",
  "sitemap.xml",
];
const APP_SHELL_PATHS = new Set(
  APP_SHELL_URLS.map((path) => new URL(path, SCOPE_URL).pathname),
);
const MANIFEST_URL = new URL("manifest.json", SCOPE_URL);

function scopedUrl(path) {
  return new URL(path, SCOPE_URL).href;
}

async function buildAssetUrls() {
  const response = await fetch(MANIFEST_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to load Vite asset manifest: ${response.status}`);
  }

  const manifest = await response.json();
  const files = new Set();
  for (const entry of Object.values(manifest)) {
    if (entry.file) files.add(scopedUrl(entry.file));
    for (const asset of [...(entry.css || []), ...(entry.assets || [])]) {
      files.add(scopedUrl(asset));
    }
  }
  return [...files];
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await shell.addAll(APP_SHELL_URLS.map(scopedUrl));
      const assets = await caches.open(ASSET_CACHE);
      await assets.addAll(await buildAssetUrls());
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("yaldaverse-") && !key.startsWith(`${CACHE_VERSION}-`))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE_URL.origin || !url.pathname.startsWith(SCOPE_PATH)) return;

  const workerUrl = scopedUrl("sw.js");
  const multiplayerPath = scopedUrl("socket.io").replace(SCOPE_URL.origin, "");
  if (url.href === workerUrl || url.pathname.startsWith(multiplayerPath)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const shell = await caches.open(SHELL_CACHE);
            await shell.put(scopedUrl("index.html"), response.clone());
          }
          return response;
        })
        .catch(async () => {
          const shell = await caches.open(SHELL_CACHE);
          return (await shell.match(scopedUrl("index.html"))) ?? Response.error();
        }),
    );
    return;
  }

  if (url.pathname.startsWith(scopedUrl("assets/").replace(SCOPE_URL.origin, ""))) {
    event.respondWith(
      (async () => {
        const assets = await caches.open(ASSET_CACHE);
        const cached = await assets.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) await assets.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }

  if (APP_SHELL_PATHS.has(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const shell = await caches.open(SHELL_CACHE);
            await shell.put(request, response.clone());
          }
          return response;
        })
        .catch(async () => {
          const shell = await caches.open(SHELL_CACHE);
          return (await shell.match(request)) ?? Response.error();
        }),
    );
  }
});
