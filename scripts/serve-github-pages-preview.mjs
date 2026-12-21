import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const distDirectory = resolve(fileURLToPath(new URL("../apps/web/dist", import.meta.url)));
const basePath = "/yaldaverse/";
const port = Number(process.env.PLAYWRIGHT_PREVIEW_PORT || 4174);
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const server = createServer((request, response) => {
  if (!request.url) {
    response.writeHead(400).end();
    return;
  }

  const url = new URL(request.url, "http://localhost");
  if (url.pathname.startsWith("/unrelated-project/")) {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end("<!doctype html><title>Unrelated project</title>");
    return;
  }
  if (url.pathname === basePath.slice(0, -1)) {
    response.writeHead(308, { location: basePath }).end();
    return;
  }
  if (!url.pathname.startsWith(basePath)) {
    response.writeHead(404).end();
    return;
  }

  let relativePath;
  try {
    relativePath = decodeURIComponent(url.pathname.slice(basePath.length));
  } catch {
    response.writeHead(400).end();
    return;
  }

  const filePath = resolve(distDirectory, relativePath || "index.html");
  if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${sep}`)) {
    response.writeHead(403).end();
    return;
  }

  const extension = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  response.setHeader("Content-Type", mimeTypes[extension] || "application/octet-stream");
  response.setHeader(
    "Cache-Control",
    relativePath === "sw.js" || relativePath === "index.html"
      ? "no-cache"
      : relativePath.startsWith("assets/")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=0, must-revalidate",
  );
  createReadStream(filePath)
    .on("error", (error) => {
      if (error.code === "ENOENT") {
        response.writeHead(404).end();
        return;
      }
      console.error("Pages preview failed to read a production asset", error);
      if (!response.headersSent) response.writeHead(500);
      response.end();
    })
    .pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`GitHub Pages production preview: http://127.0.0.1:${port}${basePath}`);
});
