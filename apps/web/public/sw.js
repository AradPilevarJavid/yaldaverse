/*
 * Yaldaverse service worker.
 * - Navigations use network-first so new deployments are picked up quickly.
 * - Hashed build assets use cache-first because their names change on each build.
 * - On install it precaches the shell and every chunk listed in the Vite manifest.
 * - Old caches are removed on activate.
 */
const CACHE_VERSION = "yaldaverse-v2";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const SHELL_URLS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon.svg",
  "/icon-maskable.svg",
  "/robots.txt",
  "/sitemap.xml",
];
const MANIFEST_URL = "/manifest.json";

async function buildAssetUrls() {
  try {
    const response = await fetch(MANIFEST_URL, { cache: "no-store" });
    if (!response.ok) return [];
    const manifest = await response.json();
    const files = new Set();
    const visit = (key) => {
      const entry = manifest[key];
      if (!entry) return;
      if (entry.file) files.add(`/${entry.file}`);
      for (const css of entry.css || []) files.add(`/${css}`);
      for (const imported of entry.imports || []) visit(imported);
    };
    for (const key of Object.keys(manifest)) visit(key);
    return [...files];
  } catch {
    // Without a manifest the app still works online; the shell is cached below.
    return [];
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await Promise.all(
        SHELL_URLS.map((url) => shell.add(url).catch(() => undefined)),
      );
      const assets = await caches.open(ASSET_CACHE);
      const urls = await buildAssetUrls();
      await Promise.all(urls.map((url) => assets.add(url).catch(() => undefined)));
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
            .filter((key) => key.startsWith("yaldaverse-") && !key.startsWith(CACHE_VERSION))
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
  if (url.origin !== self.location.origin) return;
  // Never cache online multiplayer traffic or the worker itself.
  if (url.pathname.startsWith("/socket.io") || url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches
              .open(SHELL_CACHE)
              .then((cache) => cache.put("/index.html", copy))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(() =>
          caches
            .match("/index.html")
            .then((cached) => cached ?? caches.match("/"))
            .then((cached) => cached ?? Response.error()),
        ),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSET_CACHE);
        const cached = await cache.match(url.pathname);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(url.pathname, response.clone()).catch(() => undefined);
          }
          return response;
        } catch {
          const shell = await caches.open(SHELL_CACHE);
          const fallback = await shell.match(url.pathname);
          if (fallback) return fallback;
          return Response.error();
        }
      })(),
    );
    return;
  }

  // Other same-origin static files: network-first with cache fallback.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches
            .open(SHELL_CACHE)
            .then((cache) => cache.put(request, copy))
            .catch(() => undefined);
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached ?? Response.error())),
  );
});
