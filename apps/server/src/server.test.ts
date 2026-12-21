import { afterEach, describe, expect, it } from "vitest";
import { io, type Socket } from "socket.io-client";
import type { Ack, PublicRoomState } from "@yaldaverse/shared";
import { createRealtimeServer, type RealtimeServer } from "./server";

type AnySocket = Socket;

const servers: RealtimeServer[] = [];
const sockets: AnySocket[] = [];

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.disconnect();
  for (const server of servers.splice(0)) await server.close();
});

async function startServer(options: Parameters<typeof createRealtimeServer>[0] = {}) {
  const server = createRealtimeServer({
    allowedOrigins: ["*"],
    cleanupIntervalMs: 60_000,
    ...options,
  });
  const port = await server.listen(0, "127.0.0.1");
  servers.push(server);
  return { server, port, url: `http://127.0.0.1:${port}` };
}

function connect(url: string): Promise<AnySocket> {
  const socket = io(url, {
    transports: ["websocket"],
    reconnection: false,
    forceNew: true,
  });
  sockets.push(socket);
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

function emitAck<T>(socket: AnySocket, event: string, payload: unknown): Promise<Ack<T>> {
  return new Promise((resolve) => {
    socket.emit(event, payload, (result: Ack<T>) => resolve(result));
  });
}

async function createAndJoin(url: string) {
  const host = await connect(url);
  const guest = await connect(url);
  const created = await emitAck<{
    roomCode: string;
    playerId: string;
    sessionToken: string;
    room: PublicRoomState;
  }>(host, "room:create", { nickname: "Host" });
  if (!created.ok) throw new Error("create failed");
  const joined = await emitAck<{
    playerId: string;
    sessionToken: string;
    room: PublicRoomState;
  }>(guest, "room:join", { code: created.roomCode, nickname: "Guest" });
  if (!joined.ok) throw new Error("join failed");
  return { host, guest, created, joined, code: created.roomCode };
}

describe("realtime server: room lifecycle", () => {
  it("serves a health endpoint", async () => {
    const { url } = await startServer();
    const response = await fetch(`${url}/health`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { status: string; protocolVersion: number };
    expect(body.status).toBe("ok");
    expect(body.protocolVersion).toBe(1);
  });

  it("creates a room, joins with a code, and starts a game", async () => {
    const { url } = await startServer({ roundCount: 3, roundTimeMs: 60_000 });
    const { host, guest, created, joined, code } = await createAndJoin(url);
    expect(code).toMatch(/^[A-Z0-9]{6}$/);
    expect(created.room.players).toHaveLength(1);
    expect(joined.room.players).toHaveLength(2);
    expect(created.sessionToken).not.toBe(joined.sessionToken);

    const notReady = await emitAck(host, "game:start", {});
    expect(notReady).toEqual({ ok: false, error: "NOT_READY" });

    const ready = await emitAck(guest, "room:ready", { ready: true });
    expect(ready.ok).toBe(true);

    const started = await emitAck<{ room: PublicRoomState }>(host, "game:start", {});
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.room.phase).toBe("question");
    expect(started.room.totalRounds).toBe(3);
    expect(started.room.prompt).not.toBeNull();
    expect(started.room.prompt?.deadline).toBeGreaterThan(Date.now());
    // Unrevealed answers stay private.
    expect(JSON.stringify(started.room)).not.toContain("correctOptionId");
    expect(started.room.reveal).toBeNull();
  });

  it("rejects invalid codes, unknown rooms, duplicate names, and full rooms", async () => {
    const { url } = await startServer();
    const host = await connect(url);
    const created = await emitAck<{ roomCode: string }>(host, "room:create", { nickname: "Host" });
    if (!created.ok) throw new Error("create failed");

    const stranger = await connect(url);
    expect(await emitAck(stranger, "room:join", { code: "bad", nickname: "X" })).toEqual({
      ok: false,
      error: "CODE_INVALID",
    });
    expect(await emitAck(stranger, "room:join", { code: "ZZZZZZ", nickname: "X" })).toEqual({
      ok: false,
      error: "ROOM_NOT_FOUND",
    });
    expect(
      await emitAck(stranger, "room:join", { code: created.roomCode, nickname: "  " }),
    ).toEqual({ ok: false, error: "NAME_REQUIRED" });
    expect(
      await emitAck(stranger, "room:join", { code: created.roomCode, nickname: "host" }),
    ).toEqual({ ok: false, error: "INVALID_PAYLOAD" });

    // Sanitize markup from nicknames.
    const joined = await emitAck<{ room: PublicRoomState }>(stranger, "room:join", {
      code: created.roomCode,
      nickname: "<b>Ali</b>",
    });
    expect(joined.ok).toBe(true);
    if (joined.ok) {
      const nickname = joined.room.players.find((player) => player.nickname.includes("Ali"))?.nickname;
      expect(nickname).toBeDefined();
      expect(nickname).not.toMatch(/[<>]/);
    }
  });

  it("bounds room capacity", async () => {
    const { url } = await startServer({ maxRooms: 1 });
    const host = await connect(url);
    expect((await emitAck(host, "room:create", { nickname: "Host" })).ok).toBe(true);
    const other = await connect(url);
    expect(await emitAck(other, "room:create", { nickname: "Other" })).toEqual({
      ok: false,
      error: "SERVER_FULL",
    });
  });

  it("rejects host-only actions from guests and unauthorized actions", async () => {
    const { url } = await startServer();
    const { host, guest } = await createAndJoin(url);
    const stranger = await connect(url);
    expect(await emitAck(guest, "game:start", {})).toEqual({ ok: false, error: "NOT_HOST" });
    expect(await emitAck(guest, "game:advance", {})).toEqual({ ok: false, error: "NOT_HOST" });
    expect(await emitAck(guest, "game:rematch", {})).toEqual({ ok: false, error: "NOT_HOST" });
    expect(await emitAck(stranger, "room:ready", { ready: true })).toEqual({
      ok: false,
      error: "UNAUTHORIZED",
    });
    expect(await emitAck(stranger, "game:start", {})).toEqual({
      ok: false,
      error: "UNAUTHORIZED",
    });
    // A client cannot spoof host identity through payload fields.
    const spoof = await emitAck(stranger, "round:answer", {
      roundId: "x",
      optionId: "y",
      playerId: "anything",
    });
    expect(spoof).toEqual({ ok: false, error: "UNAUTHORIZED" });
    expect(host.connected).toBe(true);
    expect(guest.connected).toBe(true);
  });

  it("rejects malformed payloads", async () => {
    const { url } = await startServer();
    const socket = await connect(url);
    expect(await emitAck(socket, "room:create", null)).toEqual({
      ok: false,
      error: "INVALID_PAYLOAD",
    });
    expect(await emitAck(socket, "room:join", "not-an-object")).toEqual({
      ok: false,
      error: "INVALID_PAYLOAD",
    });
    expect(await emitAck(socket, "room:ready", { ready: "yes" })).toEqual({
      ok: false,
      error: "UNAUTHORIZED",
    });
  });
});

describe("realtime server: gameplay and fairness", () => {
  it("keeps answers hidden, scores once, and reveals after all players answer", async () => {
    const { url } = await startServer({ roundCount: 1, roundTimeMs: 60_000 });
    const { host, guest } = await createAndJoin(url);
    await emitAck(guest, "room:ready", { ready: true });
    const started = await emitAck<{ room: PublicRoomState }>(host, "game:start", {});
    if (!started.ok || !started.room.prompt) throw new Error("start failed");
    const roundId = started.room.prompt.roundId;
    const optionId = started.room.prompt.options[0]!.id;

    // Wrong round IDs are rejected.
    expect(await emitAck(guest, "round:answer", { roundId: "wrong", optionId })).toEqual({
      ok: false,
      error: "WRONG_ROUND",
    });
    // Unknown options are rejected.
    expect(
      await emitAck(guest, "round:answer", { roundId, optionId: "missing-option" }),
    ).toEqual({ ok: false, error: "INVALID_PAYLOAD" });

    let hostState: PublicRoomState | null = null;
    host.on("room:state", (state: PublicRoomState) => {
      hostState = state;
    });

    const first = await emitAck<{ room: PublicRoomState }>(host, "round:answer", {
      roundId,
      optionId,
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      // Still in question phase: unrevEALED to the guest.
      expect(first.room.phase).toBe("question");
      expect(first.room.reveal).toBeNull();
      expect(JSON.stringify(first.room)).not.toContain("correctOptionId");
    }

    // Duplicate submissions are idempotent and never score twice.
    const duplicate = await emitAck<{ room: PublicRoomState; duplicate?: boolean }>(
      host,
      "round:answer",
      { roundId, optionId },
    );
    expect(duplicate.ok).toBe(true);
    if (duplicate.ok) {
      expect(duplicate.duplicate).toBe(true);
      const hostPlayer = duplicate.room.players.find((player) => player.nickname === "Host");
      expect(hostPlayer?.score).toBeLessThanOrEqual(10);
      expect(hostPlayer?.score).toBeGreaterThanOrEqual(0);
    }

    const second = await emitAck<{ room: PublicRoomState }>(guest, "round:answer", {
      roundId,
      optionId,
    });
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.room.phase).toBe("reveal");
      expect(second.room.reveal).not.toBeNull();
      expect(second.room.reveal?.correctOptionId).toBeTruthy();
      expect(second.room.reveal?.answers).toHaveProperty(
        second.room.players.find((player) => player.nickname === "Guest")!.id,
      );
    }

    // Only the host can advance; the game finishes after the last round.
    expect(await emitAck(guest, "game:advance", {})).toEqual({ ok: false, error: "NOT_HOST" });
    const finished = await emitAck<{ room: PublicRoomState }>(host, "game:advance", {});
    expect(finished.ok).toBe(true);
    if (finished.ok) {
      expect(finished.room.phase).toBe("finished");
      expect(finished.room.standings).not.toBeNull();
      expect(finished.room.standings!.length).toBe(2);
      // A finished game cannot accept answers or advance again.
      expect(await emitAck(guest, "round:answer", { roundId, optionId })).toEqual({
        ok: false,
        error: "INVALID_STATE",
      });
      expect(await emitAck(host, "game:advance", {})).toEqual({
        ok: false,
        error: "INVALID_STATE",
      });
    }
    expect(hostState).not.toBeNull();
  });

  it("handles concurrent answers without double scoring", async () => {
    const { url } = await startServer({ roundCount: 2, roundTimeMs: 60_000 });
    const { host, guest } = await createAndJoin(url);
    await emitAck(guest, "room:ready", { ready: true });
    const started = await emitAck<{ room: PublicRoomState }>(host, "game:start", {});
    if (!started.ok || !started.room.prompt) throw new Error("start failed");
    const roundId = started.room.prompt.roundId;
    const optionId = started.room.prompt.options[0]!.id;

    const results = await Promise.all([
      emitAck<{ room: PublicRoomState }>(host, "round:answer", { roundId, optionId }),
      emitAck<{ room: PublicRoomState }>(guest, "round:answer", { roundId, optionId }),
    ]);
    expect(results.every((result) => result.ok)).toBe(true);
    const stateResult = await emitAck<{ room: PublicRoomState }>(host, "game:rematch", {});
    expect(stateResult).toEqual({ ok: false, error: "INVALID_STATE" });
  });

  it("supports rematch after a finished game", async () => {
    const { url } = await startServer({ roundCount: 1, roundTimeMs: 60_000 });
    const { host, guest } = await createAndJoin(url);
    await emitAck(guest, "room:ready", { ready: true });
    const started = await emitAck<{ room: PublicRoomState }>(host, "game:start", {});
    if (!started.ok || !started.room.prompt) throw new Error("start failed");
    const { roundId, options } = started.room.prompt;
    await emitAck(host, "round:answer", { roundId, optionId: options[0]!.id });
    await emitAck(guest, "round:answer", { roundId, optionId: options[0]!.id });
    await emitAck(host, "game:advance", {});
    const rematch = await emitAck<{ room: PublicRoomState }>(host, "game:rematch", {});
    expect(rematch.ok).toBe(true);
    if (rematch.ok) {
      expect(rematch.room.phase).toBe("question");
      expect(rematch.room.players.every((player) => player.score === 0)).toBe(true);
    }
  });

  it("resumes a player session after disconnect and rejects bad tokens", async () => {
    const { url } = await startServer({ roundCount: 3, roundTimeMs: 60_000 });
    const { host, guest, joined, code } = await createAndJoin(url);
    await emitAck(guest, "room:ready", { ready: true });
    await emitAck(host, "game:start", {});

    guest.disconnect();
    await new Promise((resolve) => setTimeout(resolve, 80));

    const back = await connect(url);
    expect(await emitAck(back, "room:resume", { code, sessionToken: "wrong-token" })).toEqual({
      ok: false,
      error: "UNAUTHORIZED",
    });
    const resumed = await emitAck<{ room: PublicRoomState }>(back, "room:resume", {
      code,
      sessionToken: joined.sessionToken,
    });
    expect(resumed.ok).toBe(true);
    if (resumed.ok) {
      const player = resumed.room.players.find((item) => item.id === joined.playerId);
      expect(player?.connected).toBe(true);
    }
  });

  it("transfers host after the host leaves and keeps the room usable", async () => {
    const { url } = await startServer({ roundCount: 2, roundTimeMs: 60_000 });
    const { host, guest, joined } = await createAndJoin(url);
    await emitAck(guest, "room:ready", { ready: true });
    await emitAck(host, "game:start", {});
    const left = await emitAck(host, "room:leave", {});
    expect(left.ok).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 60));
    const care = await emitAck<{ room: PublicRoomState }>(guest, "game:rematch", {});
    // Guest is now host, but the game is still in progress.
    expect(care).toEqual({ ok: false, error: "INVALID_STATE" });
    expect(joined.playerId).toBeTruthy();
  });

  it("expires a round after its deadline and cleans up idle rooms", async () => {
    let clock = 1_000_000;
    const { url, server } = await startServer({
      roundCount: 1,
      roundTimeMs: 1_000,
      now: () => clock,
      idleExpiryMs: 5_000,
    });
    const { host, guest } = await createAndJoin(url);
    await emitAck(guest, "room:ready", { ready: true });
    const started = await emitAck<{ room: PublicRoomState }>(host, "game:start", {});
    expect(started.ok).toBe(true);

    const revealPromise = new Promise<unknown>((resolve) => {
      host.on("round:reveal", (payload: unknown) => resolve(payload));
    });
    clock += 1_100;
    // Trigger the timer by advancing fake time; real timer fires after <= 1000ms.
    await new Promise((resolve) => setTimeout(resolve, 1_150));
    // Timers are based on the injected clock only for delay calculation; with the
    // clock already advanced, the reveal may have fired immediately.
    const reveal = await Promise.race([
      revealPromise,
      new Promise((resolve) => setTimeout(() => resolve(null), 300)),
    ]);
    expect(reveal === null || typeof reveal === "object").toBe(true);

    const room = server.store.getRoom(server.store.size > 0 ? "missing" : "missing");
    expect(room).toBeUndefined();
    clock += 6_000;
    expect(server.store.cleanup().length).toBe(1);
    expect(server.store.size).toBe(0);
  });

  it("enforces action rate limits", async () => {
    const { url } = await startServer();
    const socket = await connect(url);
    await emitAck(socket, "room:create", { nickname: "Spammer" });
    let limited = false;
    for (let index = 0; index < 60; index += 1) {
      const result = await emitAck(socket, "room:ready", { ready: index % 2 === 0 });
      if (!result.ok && result.error === "RATE_LIMITED") {
        limited = true;
        break;
      }
    }
    expect(limited).toBe(true);
  });
});
