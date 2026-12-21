import { EngineError } from "./types";

export const CHALLENGE_VERSION = 1 as const;
export const MAX_CHALLENGE_LENGTH = 512;

export type PoetryChallenge = {
  v: 1;
  a: "poetry";
  /** Number of rounds. */
  r: number;
  /** Ordered pair IDs; presentation order is re-randomized for the friend. */
  p: string[];
};

export type PersonaChallenge = {
  v: 1;
  a: "persona";
  /** Persona ID the friend is challenged to compare with. */
  p: string;
};

export type Challenge = PoetryChallenge | PersonaChallenge;

export type ChallengeDecodeResult =
  | { ok: true; challenge: Challenge }
  | {
      ok: false;
      reason: "malformed" | "unsupported-version" | "unsupported-activity" | "too-large" | "invalid";
    };

const PAIR_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const PERSONA_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
const MAX_ROUNDS = 20;

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(encoded: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) throw new Error("Invalid characters.");
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const withPadding = padded + "=".repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(withPadding);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/**
 * Encode a friend challenge. The payload contains only the selected pair IDs
 * and round count: no answers, no previous selections, no secrets, no names.
 */
export function encodePoetryChallenge(input: {
  pairIds: readonly string[];
  roundCount: number;
}): string {
  if (
    !Number.isInteger(input.roundCount) ||
    input.roundCount < 1 ||
    input.roundCount > MAX_ROUNDS ||
    input.roundCount !== input.pairIds.length
  ) {
    throw new EngineError("Invalid poetry challenge.");
  }
  if (new Set(input.pairIds).size !== input.pairIds.length) {
    throw new EngineError("Invalid poetry challenge.");
  }
  for (const id of input.pairIds) {
    if (!PAIR_ID_PATTERN.test(id)) throw new EngineError("Invalid poetry challenge.");
  }
  const payload: PoetryChallenge = {
    v: CHALLENGE_VERSION,
    a: "poetry",
    r: input.roundCount,
    p: [...input.pairIds],
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  if (encoded.length > MAX_CHALLENGE_LENGTH) throw new EngineError("Challenge is too large.");
  return encoded;
}

export function encodePersonaChallenge(personaId: string): string {
  if (!PERSONA_ID_PATTERN.test(personaId)) throw new EngineError("Invalid persona challenge.");
  const payload: PersonaChallenge = { v: CHALLENGE_VERSION, a: "persona", p: personaId };
  return toBase64Url(JSON.stringify(payload));
}

export function decodeChallenge(raw: unknown): ChallengeDecodeResult {
  if (typeof raw !== "string") return { ok: false, reason: "malformed" };
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { ok: false, reason: "malformed" };
  if (trimmed.length > MAX_CHALLENGE_LENGTH) return { ok: false, reason: "too-large" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(fromBase64Url(trimmed));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: "malformed" };
  }
  const candidate = parsed as Record<string, unknown>;
  if (candidate.v !== CHALLENGE_VERSION) return { ok: false, reason: "unsupported-version" };

  if (candidate.a === "poetry") {
    const { r, p } = candidate;
    if (
      typeof r !== "number" ||
      !Number.isInteger(r) ||
      r < 1 ||
      r > MAX_ROUNDS ||
      !Array.isArray(p) ||
      p.length !== r
    ) {
      return { ok: false, reason: "invalid" };
    }
    if (p.some((id) => typeof id !== "string" || !PAIR_ID_PATTERN.test(id))) {
      return { ok: false, reason: "invalid" };
    }
    if (new Set(p).size !== p.length) return { ok: false, reason: "invalid" };
    return {
      ok: true,
      challenge: { v: 1, a: "poetry", r, p: p as string[] },
    };
  }

  if (candidate.a === "persona") {
    const { p } = candidate;
    if (typeof p !== "string" || !PERSONA_ID_PATTERN.test(p)) {
      return { ok: false, reason: "invalid" };
    }
    return { ok: true, challenge: { v: 1, a: "persona", p } };
  }

  return { ok: false, reason: "unsupported-activity" };
}
