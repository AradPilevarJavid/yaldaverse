import { createServer, type Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import {
  MAX_MESSAGE_BYTES,
  PROTOCOL_VERSION,
  RATE_LIMIT_MAX_ACTIONS,
  RATE_LIMIT_WINDOW_MS,
  type Ack,
  type ApiErrorCode,
  type ClientToServerEvents,
  type ErrorEvent,
  type ServerToClientEvents,
} from "@yaldaverse/shared";
import { RoomStore, publicRoomState, type RoomStoreOptions, type StoreEvent } from "./roomStore";

export type RealtimeServerOptions = RoomStoreOptions & {
  allowedOrigins?: string[];
  cleanupIntervalMs?: number;
};

export type RealtimeServer = {
  httpServer: HttpServer;
  io: Server<ClientToServerEvents, ServerToClientEvents>;
  store: RoomStore;
  listen: (port?: number, host?: string) => Promise<number>;
  close: () => Promise<void>;
};

type SocketData = {
  roomCode: string | null;
  playerId: string | null;
  actionTimes: number[];
};

type AnySocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:4173",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:4173",
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createRealtimeServer(options: RealtimeServerOptions = {}): RealtimeServer {
  const store = new RoomStore(options);
  const allowedOrigins =
    options.allowedOrigins && options.allowedOrigins.length > 0
      ? options.allowedOrigins
      : DEFAULT_ORIGINS;
  const allowAll = allowedOrigins.includes("*");

  const httpServer = createServer((req, res) => {
    if (req.method === "GET" && (req.url === "/health" || req.url === "/")) {
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          status: "ok",
          service: "yaldaverse-realtime",
          protocolVersion: PROTOCOL_VERSION,
          rooms: store.size,
        }),
      );
      return;
    }
    res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(
    httpServer,
    {
      cors: {
        origin: allowAll ? true : allowedOrigins,
        methods: ["GET", "POST"],
      },
      maxHttpBufferSize: MAX_MESSAGE_BYTES,
      pingInterval: 20_000,
      pingTimeout: 15_000,
      serveClient: false,
    },
  );

  const channel = (code: string) => `room:${code}`;

  function emitError(socket: AnySocket, code: ApiErrorCode, message: string): void {
    const payload: ErrorEvent = { code, message };
    socket.emit("error", payload);
  }

  function reply<T>(ack: unknown, result: Ack<T>): void {
    if (typeof ack === "function") {
      (ack as (value: Ack<T>) => void)(result);
    }
  }

  function broadcast(events: StoreEvent[]): void {
    for (const event of events) {
      const target = io.to(channel(event.room.code));
      if (event.kind === "state") {
        target.emit("room:state", publicRoomState(event.room));
      } else if (event.kind === "prompt") {
        const state = publicRoomState(event.room);
        if (state.prompt) {
          target.emit("round:prompt", {
            ...state.prompt,
            roundIndex: state.roundIndex,
            totalRounds: state.totalRounds,
          });
        }
      } else if (event.kind === "reveal") {
        const state = publicRoomState(event.room);
        if (state.reveal) target.emit("round:reveal", state.reveal);
      } else if (event.kind === "finished") {
        const state = publicRoomState(event.room);
        if (state.standings) target.emit("game:finished", { standings: state.standings });
      }
    }
  }

  store.onEvents = broadcast;

  function rateLimited(socket: AnySocket): boolean {
    const now = Date.now();
    socket.data.actionTimes = socket.data.actionTimes.filter(
      (time) => now - time < RATE_LIMIT_WINDOW_MS,
    );
    if (socket.data.actionTimes.length >= RATE_LIMIT_MAX_ACTIONS) return true;
    socket.data.actionTimes.push(now);
    return false;
  }

  function bindPlayer(socket: AnySocket, roomCode: string, playerId: string): void {
    socket.data.roomCode = roomCode;
    socket.data.playerId = playerId;
    store.setSocketId(playerId, socket.id);
    void socket.join(channel(roomCode));
  }

  function requirePlayer(socket: AnySocket): { roomCode: string; playerId: string } | null {
    if (!socket.data.roomCode || !socket.data.playerId) return null;
    return { roomCode: socket.data.roomCode, playerId: socket.data.playerId };
  }

  function guarded<R>(
    socket: AnySocket,
    ack: unknown,
    handler: () => { ack: Ack<R>; events: StoreEvent[] } | null,
  ): void {
    if (rateLimited(socket)) {
      reply(ack, { ok: false, error: "RATE_LIMITED" });
      emitError(socket, "RATE_LIMITED", "Too many actions. Slow down.");
      return;
    }
    try {
      const result = handler();
      if (result === null) {
        reply(ack, { ok: false, error: "INVALID_PAYLOAD" });
        emitError(socket, "INVALID_PAYLOAD", "Malformed payload.");
        return;
      }
      reply(ack, result.ack);
      if (result.ack.ok) {
        if (result.events.length > 0) {
          // Ensure the acting socket is in its room channel before broadcasting.
          for (const event of result.events) {
            if (!socket.rooms.has(channel(event.room.code))) {
              void socket.join(channel(event.room.code));
            }
          }
        }
        broadcast(result.events);
      }
    } catch (error) {
      console.error("Realtime action failed", error);
      reply(ack, { ok: false, error: "INVALID_STATE" });
      emitError(socket, "INVALID_STATE", "The action could not be completed.");
    }
  }

  io.on("connection", (socket) => {
    socket.data = { roomCode: null, playerId: null, actionTimes: [] };

    socket.on("room:create", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const already = requirePlayer(socket);
        if (already) return { ack: { ok: false, error: "INVALID_STATE" }, events: [] };
        const result = store.createRoom(payload.nickname, socket.id);
        if (result.ack.ok) {
          bindPlayer(socket, result.ack.roomCode, result.ack.playerId);
          return result;
        }
        return { ack: result.ack, events: [] };
      });
    });

    socket.on("room:join", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const already = requirePlayer(socket);
        if (already) return { ack: { ok: false, error: "INVALID_STATE" }, events: [] };
        const result = store.join(payload.code, payload.nickname, socket.id);
        if (result.ack.ok) {
          bindPlayer(socket, String(payload.code).trim().toUpperCase(), result.ack.playerId);
          return result;
        }
        return { ack: result.ack, events: [] };
      });
    });

    socket.on("room:resume", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const result = store.resume(payload.code, payload.sessionToken, socket.id);
        if (result.ack.ok) {
          bindPlayer(socket, String(payload.code).trim().toUpperCase(), result.ack.playerId);
          return { ack: { ok: true as const, room: result.ack.room }, events: result.events };
        }
        return { ack: result.ack, events: [] };
      });
    });

    socket.on("room:ready", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const player = requirePlayer(socket);
        if (!player) return { ack: { ok: false, error: "UNAUTHORIZED" }, events: [] };
        return store.ready(player.playerId, payload.ready);
      });
    });

    socket.on("game:start", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const player = requirePlayer(socket);
        if (!player) return { ack: { ok: false, error: "UNAUTHORIZED" }, events: [] };
        return store.startGame(player.playerId);
      });
    });

    socket.on("round:answer", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const player = requirePlayer(socket);
        if (!player) return { ack: { ok: false, error: "UNAUTHORIZED" }, events: [] };
        return store.answer(player.playerId, payload.roundId, payload.optionId);
      });
    });

    socket.on("game:advance", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const player = requirePlayer(socket);
        if (!player) return { ack: { ok: false, error: "UNAUTHORIZED" }, events: [] };
        return store.advance(player.playerId);
      });
    });

    socket.on("game:rematch", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const player = requirePlayer(socket);
        if (!player) return { ack: { ok: false, error: "UNAUTHORIZED" }, events: [] };
        return store.rematch(player.playerId);
      });
    });

    socket.on("room:leave", (payload, ack) => {
      guarded(socket, ack, () => {
        if (!isPlainObject(payload)) return null;
        const player = requirePlayer(socket);
        if (!player) return { ack: { ok: false, error: "UNAUTHORIZED" }, events: [] };
        socket.data.roomCode = null;
        socket.data.playerId = null;
        const result = store.leave(player.playerId);
        void socket.leave(channel(player.roomCode));
        return result;
      });
    });

    socket.on("disconnect", () => {
      const player = socket.data;
      if (player.playerId) {
        const events = store.disconnect(player.playerId);
        broadcast(events);
      }
      socket.data.roomCode = null;
      socket.data.playerId = null;
    });
  });

  const cleanupIntervalMs = options.cleanupIntervalMs ?? 60_000;
  const cleanupTimer = setInterval(() => {
    const removed = store.cleanup();
    for (const code of removed) {
      io.in(channel(code)).disconnectSockets(true);
    }
  }, cleanupIntervalMs);
  if (typeof cleanupTimer.unref === "function") cleanupTimer.unref();

  const listen = (port = 0, host = "0.0.0.0"): Promise<number> =>
    new Promise((resolve, reject) => {
      httpServer.once("error", reject);
      httpServer.listen(port, host, () => {
        const address = httpServer.address();
        if (typeof address === "object" && address) resolve(address.port);
        else reject(new Error("Could not determine server port."));
      });
    });

  const close = async (): Promise<void> => {
    clearInterval(cleanupTimer);
    store.dispose();
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
  };

  return { httpServer, io, store, listen, close };
}
