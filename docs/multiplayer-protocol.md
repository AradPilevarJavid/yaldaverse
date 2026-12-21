# Multiplayer protocol

Version `1` (`PROTOCOL_VERSION`) over Socket.IO. Contracts live in `packages/shared/src/protocol.ts`. The server is in `apps/server`.

## Events

| Direction | Event | Payload | Ack |
| --- | --- | --- | --- |
| C → S | `room:create` | `{ nickname }` | `{ ok, roomCode, playerId, sessionToken, room }` |
| C → S | `room:join` | `{ code, nickname }` | `{ ok, playerId, sessionToken, room }` |
| C → S | `room:resume` | `{ code, sessionToken }` | `{ ok, room }` |
| C → S | `room:leave` | `{}` | `{ ok, left: true }` |
| C → S | `room:ready` | `{ ready }` | `{ ok, room }` |
| C → S | `game:start` | `{}` | `{ ok, room }` |
| C → S | `round:answer` | `{ roundId, optionId }` | `{ ok, room, duplicate? }` |
| C → S | `game:advance` | `{}` | `{ ok, room }` |
| C → S | `game:rematch` | `{}` | `{ ok, room }` |
| S → C | `room:state` | `PublicRoomState` | — |
| S → C | `round:prompt` | `PublicPrompt` + round index | — |
| S → C | `round:reveal` | `PublicReveal` | — |
| S → C | `game:finished` | `{ standings }` | — |
| S → C | `error` | `{ code, message }` | — |

Failures use `{ ok: false, error: ApiErrorCode }`.

## Sanitized public state

`PublicRoomState` contains: protocol version, room code, phase, revision, round index, total rounds, host player ID, players (`id`, `nickname`, `ready`, `connected`, `score`, `isHost`), a sanitized `prompt` (no answer key), a `reveal` object only in the reveal phase, standings only when finished, and `hostConnected`.

Internal `InternalRoom` includes session tokens, socket IDs, rounds with answer keys, and timers. It is never sent to clients.

## Lifecycle

1. Host creates a room. Codes are 6 characters from an unambiguous alphabet.
2. Players join by code or `?room=CODE` link. Joining is limited to the lobby phase and 8 players.
3. Guests mark ready. The host starts when at least 2 connected players exist and every non-host connected player is ready.
4. Each round has a deadline (`ROUND_TIME_MS`, default 45 s). A server timer reveals the round when the deadline passes.
5. Players answer once. Repeated answers are idempotent and never score twice. When every connected player has answered, the round reveals.
6. The host advances to the next round or finishes. The host can start a rematch from the finished phase.
7. Rooms expire after `ROOM_IDLE_EXPIRY_MS` (2 hours) without activity. Cleanup runs every minute and disconnects sockets in removed rooms.

## Reliability and security

- Session tokens are 24 random bytes (hex) from Node's cryptographic RNG. Player IDs use 8 random bytes.
- Payloads are checked for plain-object shape and field types. Nicknames strip control characters and angle brackets, collapse whitespace, and are limited to 20 characters.
- Each socket is limited to 40 actions per 10 seconds.
- Active rooms are limited (`MAX_ACTIVE_ROOMS`, default 200).
- Socket.IO `maxHttpBufferSize` is limited to 4096 bytes.
- CORS origins come from `ALLOWED_ORIGINS` (comma-separated). Local development origins are the default.
- Rate-limited and malformed actions return typed errors.
- When the host disconnects, a reconnect window (default 60 s) runs. If the host does not return, host moves to the first connected player by join order. If the host leaves explicitly, host transfers immediately.
- If a player disconnects in the lobby and is not the host, they are removed. In a running game they stay as disconnected until they resume or the room expires.

## Known limits

- Rooms are stored in memory. A restart clears all rooms.
- Horizontal scaling requires a shared store (for example Redis with the Socket.IO adapter) or sticky room routing. Sticky sessions alone are not implemented.
- `room:state` broadcasts full sanitized state. Revision numbers are included for stale-state detection; clients currently replace local state with the newest event.
