import { randomBytes, randomInt } from "node:crypto";
import { emojiRiddles, poetryPairs, riddles, trivia } from "@yaldaverse/content";
import { buildPartyRounds, roundKindLabel, type EngineRound } from "@yaldaverse/game-engine";
import {
  DEFAULT_ROUND_TIME_MS,
  HOST_RECONNECT_WINDOW_MS,
  MAX_ACTIVE_ROOMS,
  MAX_NICKNAME_LENGTH,
  MAX_PLAYERS_PER_ROOM,
  MIN_PLAYERS_TO_START,
  PROTOCOL_VERSION,
  ROOM_CODE_LENGTH,
  ROOM_IDLE_EXPIRY_MS,
  type Ack,
  type ApiErrorCode,
  type PublicPlayer,
  type PublicPrompt,
  type PublicReveal,
  type PublicRoomState,
  type PublicStanding,
  type RoomPhase,
} from "@yaldaverse/shared";

const DEFAULT_ROUND_COUNT = 5;
const SCORE_PER_CORRECT = 10;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

type InternalPlayer = {
  id: string;
  sessionToken: string;
  nickname: string;
  ready: boolean;
  connected: boolean;
  score: number;
  socketId: string | null;
  joinedOrder: number;
};

type AnswerRecord = { optionId: string; correct: boolean; points: number };

export type InternalRoom = {
  code: string;
  revision: number;
  phase: RoomPhase;
  hostPlayerId: string;
  players: Map<string, InternalPlayer>;
  rounds: EngineRound[];
  roundIndex: number;
  answers: Map<string, AnswerRecord>;
  deadline: number | null;
  createdAt: number;
  lastActivity: number;
  nextJoinOrder: number;
  hostTransferTimer: ReturnType<typeof setTimeout> | null;
  deadlineTimer: ReturnType<typeof setTimeout> | null;
};

export type StoreEvent =
  | { kind: "state"; room: InternalRoom }
  | { kind: "prompt"; room: InternalRoom }
  | { kind: "reveal"; room: InternalRoom }
  | { kind: "finished"; room: InternalRoom };

export type StoreResult<T> = { ack: Ack<T>; events: StoreEvent[] };

const fail = <T>(error: ApiErrorCode): StoreResult<T> => ({ ack: { ok: false, error }, events: [] });

export type RoomStoreOptions = {
  now?: () => number;
  roundTimeMs?: number;
  idleExpiryMs?: number;
  hostReconnectWindowMs?: number;
  maxRooms?: number;
  roundCount?: number;
};

function sanitizeNickname(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  // Remove control characters and collapse whitespace; never store markup.
  let stripped = "";
  for (const char of raw) {
    const code = char.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f || char === "<" || char === ">") continue;
    stripped += char;
  }
  const cleaned = stripped.replace(/\s+/g, " ").trim();
  if (cleaned.length === 0 || cleaned.length > MAX_NICKNAME_LENGTH) return null;
  return cleaned;
}

function publicPrompt(round: EngineRound, deadline: number | null): PublicPrompt {
  return {
    roundId: round.id,
    kind: round.kind,
    prompt: round.prompt,
    options: round.options.map((option) => ({ id: option.id, text: option.text })),
    ...(round.emoji ? { emoji: round.emoji } : {}),
    deadline,
  };
}

export function computeStandings(
  players: { id: string; nickname: string; score: number }[],
): PublicStanding[] {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return sorted.map((player) => ({
    playerId: player.id,
    nickname: player.nickname,
    score: player.score,
    rank: sorted.filter((other) => other.score > player.score).length + 1,
  }));
}

export function publicRoomState(room: InternalRoom): PublicRoomState {
  const players: PublicPlayer[] = [...room.players.values()]
    .sort((a, b) => a.joinedOrder - b.joinedOrder)
    .map((player) => ({
      id: player.id,
      nickname: player.nickname,
      ready: player.ready,
      connected: player.connected,
      score: player.score,
      isHost: player.id === room.hostPlayerId,
    }));
  const round = room.rounds[room.roundIndex];
  const host = room.players.get(room.hostPlayerId);
  let prompt: PublicPrompt | null = null;
  if (room.phase === "question" && round) {
    prompt = publicPrompt(round, room.deadline);
  }
  let reveal: PublicReveal | null = null;
  if (room.phase === "reveal" && round) {
    const answers: PublicReveal["answers"] = {};
    for (const player of room.players.values()) {
      const answer = room.answers.get(player.id);
      answers[player.id] = {
        optionId: answer?.optionId ?? null,
        correct: answer?.correct ?? false,
        points: answer?.points ?? 0,
      };
    }
    reveal = {
      roundId: round.id,
      roundIndex: room.roundIndex,
      correctOptionId: round.correctOptionId ?? "",
      ...(round.explanation ? { explanation: round.explanation } : {}),
      ...(round.attribution ? { attribution: round.attribution } : {}),
      options: round.options.map((option) => ({ id: option.id, text: option.text })),
      answers,
    };
  }
  let standings: PublicStanding[] | null = null;
  if (room.phase === "finished") {
    standings = computeStandings(
      [...room.players.values()].map((player) => ({
        id: player.id,
        nickname: player.nickname,
        score: player.score,
      })),
    );
  }
  return {
    protocolVersion: PROTOCOL_VERSION,
    code: room.code,
    phase: room.phase,
    revision: room.revision,
    roundIndex: room.roundIndex,
    totalRounds: room.rounds.length,
    hostPlayerId: room.hostPlayerId,
    players,
    prompt,
    reveal,
    standings,
    hostConnected: host?.connected ?? false,
  };
}

export class RoomStore {
  private rooms = new Map<string, InternalRoom>();
  private readonly now: () => number;
  private readonly roundTimeMs: number;
  private readonly idleExpiryMs: number;
  private readonly hostReconnectWindowMs: number;
  private readonly maxRooms: number;
  private readonly roundCount: number;

  constructor(options: RoomStoreOptions = {}) {
    this.now = options.now ?? (() => Date.now());
    this.roundTimeMs = options.roundTimeMs ?? DEFAULT_ROUND_TIME_MS;
    this.idleExpiryMs = options.idleExpiryMs ?? ROOM_IDLE_EXPIRY_MS;
    this.hostReconnectWindowMs = options.hostReconnectWindowMs ?? HOST_RECONNECT_WINDOW_MS;
    this.maxRooms = options.maxRooms ?? MAX_ACTIVE_ROOMS;
    this.roundCount = options.roundCount ?? DEFAULT_ROUND_COUNT;
  }

  get size(): number {
    return this.rooms.size;
  }

  getRoom(code: string): InternalRoom | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      let code = "";
      for (let index = 0; index < ROOM_CODE_LENGTH; index += 1) {
        code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error("Could not generate a unique room code.");
  }

  private newPlayer(nickname: string, ready: boolean, joinOrder: number): InternalPlayer {
    return {
      id: `p_${randomBytes(8).toString("hex")}`,
      sessionToken: randomBytes(24).toString("hex"),
      nickname,
      ready,
      connected: true,
      score: 0,
      socketId: null,
      joinedOrder: joinOrder,
    };
  }

  private touch(room: InternalRoom): void {
    room.lastActivity = this.now();
    room.revision += 1;
  }

  private clearTimers(room: InternalRoom): void {
    if (room.deadlineTimer) {
      clearTimeout(room.deadlineTimer);
      room.deadlineTimer = null;
    }
    if (room.hostTransferTimer) {
      clearTimeout(room.hostTransferTimer);
      room.hostTransferTimer = null;
    }
  }

  private deleteRoom(room: InternalRoom): void {
    this.clearTimers(room);
    this.rooms.delete(room.code);
  }

  createRoom(rawNickname: unknown, socketId: string | null = null): StoreResult<{ roomCode: string; playerId: string; sessionToken: string; room: PublicRoomState }> {
    const nickname = sanitizeNickname(rawNickname);
    if (!nickname) return fail("NAME_REQUIRED");
    if (this.rooms.size >= this.maxRooms) return fail("SERVER_FULL");
    const now = this.now();
    const code = this.generateCode();
    const host = this.newPlayer(nickname, true, 0);
    host.socketId = socketId;
    const room: InternalRoom = {
      code,
      revision: 1,
      phase: "lobby",
      hostPlayerId: host.id,
      players: new Map([[host.id, host]]),
      rounds: [],
      roundIndex: 0,
      answers: new Map(),
      deadline: null,
      createdAt: now,
      lastActivity: now,
      nextJoinOrder: 1,
      hostTransferTimer: null,
      deadlineTimer: null,
    };
    this.rooms.set(code, room);
    return {
      ack: {
        ok: true,
        roomCode: code,
        playerId: host.id,
        sessionToken: host.sessionToken,
        room: publicRoomState(room),
      },
      events: [{ kind: "state", room }],
    };
  }

  join(
    rawCode: unknown,
    rawNickname: unknown,
    socketId: string | null = null,
  ): StoreResult<{ playerId: string; sessionToken: string; room: PublicRoomState }> {
    if (typeof rawCode !== "string") return fail("INVALID_PAYLOAD");
    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return fail("CODE_INVALID");
    const room = this.rooms.get(code);
    if (!room) return fail("ROOM_NOT_FOUND");
    const nickname = sanitizeNickname(rawNickname);
    if (!nickname) return fail("NAME_REQUIRED");
    if (room.phase !== "lobby") return fail("INVALID_STATE");
    if (room.players.size >= MAX_PLAYERS_PER_ROOM) return fail("ROOM_FULL");
    const lowered = nickname.toLocaleLowerCase();
    if ([...room.players.values()].some((player) => player.nickname.toLocaleLowerCase() === lowered)) {
      return fail("INVALID_PAYLOAD");
    }
    const player = this.newPlayer(nickname, false, room.nextJoinOrder);
    room.nextJoinOrder += 1;
    player.socketId = socketId;
    room.players.set(player.id, player);
    this.touch(room);
    return {
      ack: {
        ok: true,
        playerId: player.id,
        sessionToken: player.sessionToken,
        room: publicRoomState(room),
      },
      events: [{ kind: "state", room }],
    };
  }

  resume(
    rawCode: unknown,
    rawToken: unknown,
    socketId: string | null = null,
  ): StoreResult<{ room: PublicRoomState; playerId: string }> {
    if (typeof rawCode !== "string" || typeof rawToken !== "string") return fail("INVALID_PAYLOAD");
    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return fail("CODE_INVALID");
    const room = this.rooms.get(code);
    if (!room) return fail("ROOM_NOT_FOUND");
    const player = [...room.players.values()].find((item) => item.sessionToken === rawToken);
    if (!player) return fail("UNAUTHORIZED");
    player.connected = true;
    player.socketId = socketId;
    if (player.id === room.hostPlayerId && room.hostTransferTimer) {
      clearTimeout(room.hostTransferTimer);
      room.hostTransferTimer = null;
    }
    this.touch(room);
    return {
      ack: { ok: true, room: publicRoomState(room), playerId: player.id },
      events: [{ kind: "state", room }],
    };
  }

  ready(playerId: string, rawReady: unknown): StoreResult<{ room: PublicRoomState }> {
    if (typeof rawReady !== "boolean") return fail("INVALID_PAYLOAD");
    const found = this.findPlayer(playerId);
    if (!found) return fail("UNAUTHORIZED");
    const { room, player } = found;
    if (room.phase !== "lobby") return fail("INVALID_STATE");
    player.ready = rawReady;
    this.touch(room);
    return { ack: { ok: true, room: publicRoomState(room) }, events: [{ kind: "state", room }] };
  }

  startGame(playerId: string): StoreResult<{ room: PublicRoomState }> {
    const found = this.findPlayer(playerId);
    if (!found) return fail("UNAUTHORIZED");
    const { room, player } = found;
    if (room.hostPlayerId !== player.id) return fail("NOT_HOST");
    if (room.phase !== "lobby") return fail("INVALID_STATE");
    const connected = [...room.players.values()].filter((item) => item.connected);
    if (connected.length < MIN_PLAYERS_TO_START) return fail("NOT_ENOUGH_PLAYERS");
    if (connected.some((item) => item.id !== room.hostPlayerId && !item.ready)) {
      return fail("NOT_READY");
    }
    try {
      room.rounds = buildPartyRounds(
        { riddles, trivia, pairs: poetryPairs, emoji: emojiRiddles },
        this.roundCount,
        randomInt(1_000_000_000),
        { categories: ["riddle", "trivia", "poetry", "emoji"] },
      );
    } catch {
      return fail("INVALID_STATE");
    }
    room.roundIndex = 0;
    room.answers = new Map();
    for (const item of room.players.values()) item.score = 0;
    room.phase = "question";
    room.deadline = this.now() + this.roundTimeMs;
    this.scheduleDeadline(room);
    this.touch(room);
    return {
      ack: { ok: true, room: publicRoomState(room) },
      events: [
        { kind: "state", room },
        { kind: "prompt", room },
      ],
    };
  }

  answer(
    playerId: string,
    rawRoundId: unknown,
    rawOptionId: unknown,
  ): StoreResult<{ room: PublicRoomState; duplicate?: boolean }> {
    if (typeof rawRoundId !== "string" || typeof rawOptionId !== "string") {
      return fail("INVALID_PAYLOAD");
    }
    const found = this.findPlayer(playerId);
    if (!found) return fail("UNAUTHORIZED");
    const { room, player } = found;
    if (room.phase !== "question") return fail("INVALID_STATE");
    const round = room.rounds[room.roundIndex];
    if (!round || round.id !== rawRoundId) return fail("WRONG_ROUND");
    if (!round.options.some((option) => option.id === rawOptionId)) {
      return fail("INVALID_PAYLOAD");
    }
    const existing = room.answers.get(player.id);
    if (existing) {
      // Idempotent: repeated submissions never score twice.
      return {
        ack: { ok: true, room: publicRoomState(room), duplicate: true },
        events: [],
      };
    }
    const correct = rawOptionId === round.correctOptionId;
    const record: AnswerRecord = {
      optionId: rawOptionId,
      correct,
      points: correct ? SCORE_PER_CORRECT : 0,
    };
    room.answers.set(player.id, record);
    player.score += record.points;
    this.touch(room);
    const activePlayers = [...room.players.values()].filter((item) => item.connected);
    const allAnswered = activePlayers.every((item) => room.answers.has(item.id));
    if (allAnswered) {
      this.finalizeReveal(room);
      return {
        ack: { ok: true, room: publicRoomState(room) },
        events: [
          { kind: "reveal", room },
          { kind: "state", room },
        ],
      };
    }
    return {
      ack: { ok: true, room: publicRoomState(room) },
      events: [{ kind: "state", room }],
    };
  }

  advance(playerId: string): StoreResult<{ room: PublicRoomState }> {
    const found = this.findPlayer(playerId);
    if (!found) return fail("UNAUTHORIZED");
    const { room, player } = found;
    if (room.hostPlayerId !== player.id) return fail("NOT_HOST");
    if (room.phase !== "reveal") return fail("INVALID_STATE");
    if (room.roundIndex + 1 >= room.rounds.length) {
      room.phase = "finished";
      room.deadline = null;
      this.clearTimers(room);
      this.touch(room);
      return {
        ack: { ok: true, room: publicRoomState(room) },
        events: [
          { kind: "state", room },
          { kind: "finished", room },
        ],
      };
    }
    room.roundIndex += 1;
    room.answers = new Map();
    room.phase = "question";
    room.deadline = this.now() + this.roundTimeMs;
    this.scheduleDeadline(room);
    this.touch(room);
    return {
      ack: { ok: true, room: publicRoomState(room) },
      events: [
        { kind: "prompt", room },
        { kind: "state", room },
      ],
    };
  }

  rematch(playerId: string): StoreResult<{ room: PublicRoomState }> {
    const found = this.findPlayer(playerId);
    if (!found) return fail("UNAUTHORIZED");
    const { room, player } = found;
    if (room.hostPlayerId !== player.id) return fail("NOT_HOST");
    if (room.phase !== "finished") return fail("INVALID_STATE");
    try {
      room.rounds = buildPartyRounds(
        { riddles, trivia, pairs: poetryPairs, emoji: emojiRiddles },
        this.roundCount,
        randomInt(1_500_000_000),
        { categories: ["riddle", "trivia", "poetry", "emoji"] },
      );
    } catch {
      return fail("INVALID_STATE");
    }
    room.roundIndex = 0;
    room.answers = new Map();
    for (const item of room.players.values()) item.score = 0;
    room.phase = "question";
    room.deadline = this.now() + this.roundTimeMs;
    this.scheduleDeadline(room);
    this.touch(room);
    return {
      ack: { ok: true, room: publicRoomState(room) },
      events: [
        { kind: "prompt", room },
        { kind: "state", room },
      ],
    };
  }

  leave(playerId: string): StoreResult<{ left: true }> {
    const found = this.findPlayer(playerId);
    if (!found) return fail("UNAUTHORIZED");
    const { room, player } = found;
    room.players.delete(player.id);
    room.answers.delete(player.id);
    const remaining = [...room.players.values()];
    if (remaining.length === 0) {
      this.deleteRoom(room);
      return { ack: { ok: true, left: true }, events: [] };
    }
    if (room.hostPlayerId === player.id) {
      this.transferHost(room);
    }
    if (room.phase === "question") {
      const active = remaining.filter((item) => item.connected);
      if (active.length > 0 && active.every((item) => room.answers.has(item.id))) {
        this.finalizeReveal(room);
        this.touch(room);
        return {
          ack: { ok: true, left: true },
          events: [
            { kind: "reveal", room },
            { kind: "state", room },
          ],
        };
      }
    }
    this.touch(room);
    return { ack: { ok: true, left: true }, events: [{ kind: "state", room }] };
  }

  disconnect(playerId: string): StoreEvent[] {
    const found = this.findPlayer(playerId);
    if (!found) return [];
    const { room, player } = found;
    player.connected = false;
    player.socketId = null;
    if (room.phase === "lobby" && player.id !== room.hostPlayerId) {
      room.players.delete(player.id);
      this.touch(room);
      return [{ kind: "state", room }];
    }
    if (player.id === room.hostPlayerId && !room.hostTransferTimer) {
      room.hostTransferTimer = setTimeout(() => {
        const current = this.rooms.get(room.code);
        if (!current) return;
        const host = current.players.get(current.hostPlayerId);
        if (host && !host.connected) {
          this.transferHost(current);
          this.touch(current);
          this.onEvents([{ kind: "state", room: current }]);
        }
      }, this.hostReconnectWindowMs);
      if (typeof room.hostTransferTimer.unref === "function") room.hostTransferTimer.unref();
    }
    this.touch(room);
    return [{ kind: "state", room }];
  }

  setSocketId(playerId: string, socketId: string | null): void {
    const found = this.findPlayer(playerId);
    if (found) found.player.socketId = socketId;
  }

  /** Callback hook used by the socket layer to broadcast timed events. */
  onEvents: (events: StoreEvent[]) => void = () => {};

  dispose(): void {
    for (const room of [...this.rooms.values()]) this.deleteRoom(room);
  }

  cleanup(): string[] {
    const now = this.now();
    const removed: string[] = [];
    for (const room of [...this.rooms.values()]) {
      if (now - room.lastActivity > this.idleExpiryMs) {
        this.deleteRoom(room);
        removed.push(room.code);
      }
    }
    return removed;
  }

  private findPlayer(playerId: string): { room: InternalRoom; player: InternalPlayer } | null {
    for (const room of this.rooms.values()) {
      const player = room.players.get(playerId);
      if (player) return { room, player };
    }
    return null;
  }

  private transferHost(room: InternalRoom): void {
    if (room.hostTransferTimer) {
      clearTimeout(room.hostTransferTimer);
      room.hostTransferTimer = null;
    }
    const candidates = [...room.players.values()].sort((a, b) => {
      if (a.connected !== b.connected) return a.connected ? -1 : 1;
      return a.joinedOrder - b.joinedOrder;
    });
    const next = candidates[0];
    if (next) {
      room.hostPlayerId = next.id;
      next.ready = true;
    }
  }

  private finalizeReveal(room: InternalRoom): void {
    room.phase = "reveal";
    room.deadline = null;
    if (room.deadlineTimer) {
      clearTimeout(room.deadlineTimer);
      room.deadlineTimer = null;
    }
  }

  private scheduleDeadline(room: InternalRoom): void {
    if (room.deadlineTimer) {
      clearTimeout(room.deadlineTimer);
      room.deadlineTimer = null;
    }
    if (room.deadline === null) return;
    const delay = Math.max(0, room.deadline - this.now());
    room.deadlineTimer = setTimeout(() => {
      const current = this.rooms.get(room.code);
      if (!current || current.phase !== "question") return;
      this.finalizeReveal(current);
      this.touch(current);
      this.onEvents([
        { kind: "reveal", room: current },
        { kind: "state", room: current },
      ]);
    }, delay);
    if (typeof room.deadlineTimer.unref === "function") room.deadlineTimer.unref();
  }
}

export function describeRoundKind(kind: EngineRound["kind"]): string {
  return roundKindLabel(kind).en;
}
