import type { GameKind, LocalizedText, RoomPhase } from "./index";

export const PROTOCOL_VERSION = 1 as const;
export const ROOM_CODE_LENGTH = 6;
export const MAX_PLAYERS_PER_ROOM = 8;
export const MIN_PLAYERS_TO_START = 2;
export const MAX_ACTIVE_ROOMS = 200;
export const MAX_NICKNAME_LENGTH = 20;
export const MAX_MESSAGE_BYTES = 4096;
export const ROOM_IDLE_EXPIRY_MS = 2 * 60 * 60 * 1000;
export const HOST_RECONNECT_WINDOW_MS = 60 * 1000;
export const DEFAULT_ROUND_TIME_MS = 45 * 1000;
export const RATE_LIMIT_WINDOW_MS = 10 * 1000;
export const RATE_LIMIT_MAX_ACTIONS = 40;

export type ApiErrorCode =
  | "INVALID_PAYLOAD"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "ROOM_EXPIRED"
  | "NOT_HOST"
  | "NOT_READY"
  | "NOT_ENOUGH_PLAYERS"
  | "INVALID_STATE"
  | "UNAUTHORIZED"
  | "RATE_LIMITED"
  | "WRONG_ROUND"
  | "CODE_INVALID"
  | "NAME_REQUIRED"
  | "SERVER_FULL";

export type AckSuccess<T> = { ok: true } & T;
export type AckFailure = { ok: false; error: ApiErrorCode };
export type Ack<T> = AckSuccess<T> | AckFailure;

export type PublicOption = { id: string; text: LocalizedText };

/** Sanitized prompt: never contains the correct answer key. */
export type PublicPrompt = {
  roundId: string;
  kind: GameKind;
  prompt: LocalizedText;
  options: PublicOption[];
  emoji?: string;
  deadline: number | null;
};

export type PublicPlayer = {
  id: string;
  nickname: string;
  ready: boolean;
  connected: boolean;
  score: number;
  isHost: boolean;
};

export type PublicReveal = {
  roundId: string;
  roundIndex: number;
  correctOptionId: string;
  explanation?: LocalizedText;
  attribution?: { title: string; reference: string };
  options: PublicOption[];
  answers: Record<string, { optionId: string | null; correct: boolean; points: number }>;
};

export type PublicStanding = {
  playerId: string;
  nickname: string;
  score: number;
  rank: number;
};

/** Sanitized room state safe to send to any room member. */
export type PublicRoomState = {
  protocolVersion: typeof PROTOCOL_VERSION;
  code: string;
  phase: RoomPhase;
  revision: number;
  roundIndex: number;
  totalRounds: number;
  hostPlayerId: string;
  players: PublicPlayer[];
  prompt: PublicPrompt | null;
  reveal: PublicReveal | null;
  standings: PublicStanding[] | null;
  hostConnected: boolean;
};

export type CreateRoomPayload = { nickname: string };
export type JoinRoomPayload = { code: string; nickname: string };
export type ResumeRoomPayload = { code: string; sessionToken: string };
export type ReadyPayload = { ready: boolean };
export type AnswerPayload = { roundId: string; optionId: string };
export type EmptyPayload = Record<string, never>;

export type CreateRoomResult = {
  roomCode: string;
  playerId: string;
  sessionToken: string;
  room: PublicRoomState;
};
export type JoinRoomResult = {
  playerId: string;
  sessionToken: string;
  room: PublicRoomState;
};
export type ResumeRoomResult = { room: PublicRoomState };
export type RoomResult = { room: PublicRoomState };
export type AnswerResult = { room: PublicRoomState; duplicate?: boolean };

export type RoomStateEvent = PublicRoomState;
export type RoundPromptEvent = PublicPrompt & { roundIndex: number; totalRounds: number };
export type RoundRevealEvent = PublicReveal;
export type GameFinishedEvent = { standings: PublicStanding[] };
export type ErrorEvent = { code: ApiErrorCode; message: string };

export type ClientToServerEvents = {
  "room:create": (payload: CreateRoomPayload, ack: (result: Ack<CreateRoomResult>) => void) => void;
  "room:join": (payload: JoinRoomPayload, ack: (result: Ack<JoinRoomResult>) => void) => void;
  "room:resume": (payload: ResumeRoomPayload, ack: (result: Ack<ResumeRoomResult>) => void) => void;
  "room:leave": (payload: EmptyPayload, ack: (result: Ack<{ left: true }>) => void) => void;
  "room:ready": (payload: ReadyPayload, ack: (result: Ack<RoomResult>) => void) => void;
  "game:start": (payload: EmptyPayload, ack: (result: Ack<RoomResult>) => void) => void;
  "round:answer": (payload: AnswerPayload, ack: (result: Ack<AnswerResult>) => void) => void;
  "game:advance": (payload: EmptyPayload, ack: (result: Ack<RoomResult>) => void) => void;
  "game:rematch": (payload: EmptyPayload, ack: (result: Ack<RoomResult>) => void) => void;
};

export type ServerToClientEvents = {
  "room:state": (state: RoomStateEvent) => void;
  "round:prompt": (prompt: RoundPromptEvent) => void;
  "round:reveal": (reveal: RoundRevealEvent) => void;
  "game:finished": (result: GameFinishedEvent) => void;
  error: (error: ErrorEvent) => void;
};
