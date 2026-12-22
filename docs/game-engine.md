# Game engine

`packages/game-engine` is pure TypeScript with no I/O. It depends only on `@yaldaverse/shared`.

## Modules

| File | Responsibility |
| --- | --- |
| `rng.ts` | Seeded PRNG and shuffle |
| `rounds.ts` | Build rounds for party and poetry; balanced answer positions |
| `party.ts` | Shared-device party state machine |
| `poetry.ts` | Standalone Hafez or AI state machine |
| `persona.ts` | Weighted deterministic persona scoring |
| `fal.ts` | Seeded Fal poem selection with no immediate repeat |
| `challenge.ts` | Versioned base64url challenge links |
| `validation.ts` | Full-state validators used for persisted sessions |

## Party state machine

```mermaid
stateDiagram-v2
    [*] --> question: startPartyGame
    question --> question: submitPartyAnswer (more teams to answer)
    question --> reveal: submitPartyAnswer (all teams answered)
    question --> question: expirePartyTurn (team changes)
    reveal --> scoreboard: advanceParty
    scoreboard --> question: advanceParty (next round)
    scoreboard --> finished: advanceParty (last round)
    finished --> [*]
```

Rules:

- At least 2 teams (up to 6 in the UI), unique team IDs and round IDs, non-negative finite score values.
- Only the current team may answer. Duplicate answers and out-of-turn answers throw `EngineError`.
- For choice rounds, the answer must be an option ID. For host-judged prompts (`word`, `charades`), the outcome must be `success`, `skip`, or `fail`; only `success` scores.
- The correct answer is not revealed until the phase becomes `reveal`.
- Optional timers use `turnTimeMs` and an explicit `turnDeadline`. `now` is always passed in by the caller. When a deadline has passed, the turn is recorded as `__expired__` with zero points.
- With `rotateStart`, each round starts with `roundIndex % teamCount`.
- `getStandings` keeps ties at the same rank and sorts equal scores by declared team order.

## Hafez or AI state machine

```mermaid
stateDiagram-v2
    [*] --> question: startPoetryGame
    question --> reveal: answerPoetry
    reveal --> question: advancePoetry
    reveal --> finished: advancePoetry (last round)
    finished --> [*]
```

- `balancedPositions` uses independent 0/1 coin flips and rerolls an all-same session (up to 20 times, with a deterministic fallback). Every session of at least two rounds shows both positions, but the number of authentic answers in position 0 changes between sessions, so players cannot count positions.
- A friend challenge stores only `{ v, a, r, p }`: version, activity, round count, and ordered pair IDs. It contains no answers, selections, names, or tokens. The friend receives the same pairs in a fresh order with fresh answer positions.
- Malformed, unsupported, oversized, or invalid challenge payloads return a typed failure reason.

## Persona scoring

- Totals start at 0 for every persona.
- Each answer adds integer weights to personas. Unknown persona IDs, negative or non-finite weights, missing answers, and invalid options throw.
- The highest total wins. Ties go to the persona listed first in `personaOrder`.
- `packages/content/src/fixtures/persona.test.ts` proves every persona is reachable with dynamic programming over distinct score vectors.

## Fal selection

`drawFalPoem(poems, seed, history)` uses seeded randomness to select an unseen poem and returns the updated cycle history. After all poems have been drawn, the next draw starts a new cycle and avoids an immediate repeat. The underlying `selectFalPoem` primitive still throws on an empty list.

## Validation

`validatePartyState` and `validatePoetryState` check:

- phase values and finished-state round index
- round ID uniqueness, option uniqueness, and answer-key references
- team ID uniqueness and bounds
- finite non-negative scores that are multiples of the score per correct answer
- valid answers for the active round and answer counts per phase
- timer fields
- poetry selection consistency, score = correct × points, and finished completeness

Validators never throw on arbitrary input; they return `false`.
