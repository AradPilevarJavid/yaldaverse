import type { GameState } from "@yaldaverse/shared";

/** Returns a fresh lobby state. Rules and transitions land in M1. */
export function createLobbyState(): GameState {
  return { phase: "lobby", roundIndex: 0, scores: {} };
}
