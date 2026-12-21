import { createRealtimeServer } from "./server";

const port = Number.parseInt(process.env.PORT ?? "8787", 10);
const originsEnv = process.env.ALLOWED_ORIGINS;
const allowedOrigins = originsEnv
  ? originsEnv.split(",").map((item) => item.trim()).filter(Boolean)
  : undefined;
const roundTimeMs = process.env.ROUND_TIME_MS
  ? Number.parseInt(process.env.ROUND_TIME_MS, 10)
  : undefined;

const server = createRealtimeServer({
  ...(allowedOrigins ? { allowedOrigins } : {}),
  ...(roundTimeMs && Number.isFinite(roundTimeMs) ? { roundTimeMs } : {}),
});

server
  .listen(Number.isFinite(port) ? port : 8787)
  .then((actualPort) => {
    console.log(`Yaldaverse realtime server listening on port ${actualPort}`);
  })
  .catch((error) => {
    console.error("Failed to start realtime server", error);
    process.exit(1);
  });

const shutdown = () => {
  server
    .close()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
