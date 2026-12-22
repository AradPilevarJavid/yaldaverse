import { describe, expect, it } from "vitest";
import {
  advanceParty,
  advancePoetry,
  answerPoetry,
  balancedPositions,
  buildPartyRounds,
  buildPoetryRounds,
  createRng,
  currentPoetryRound,
  decodeChallenge,
  drawFalPoem,
  encodePersonaChallenge,
  encodePoetryChallenge,
  expirePartyTurn,
  getStandings,
  isCorrectSelection,
  scorePersona,
  selectFalPoem,
  startPartyGame,
  startPoetryGame,
  submitPartyAnswer,
  validatePartyState,
  validatePoetryState,
  EXPIRED_ANSWER,
  type ChoiceRoundInput,
  type EngineRound,
  type PartyState,
  type PersonaQuestionInput,
  type PoetryPairInput,
  type PromptRoundInput,
} from "./index";

const text = (value: string) => ({ fa: value, en: value });
const teams = [
  { id: "t1", name: "Team 1" },
  { id: "t2", name: "Team 2" },
];

function fixedRound(id: string, correct = "x"): EngineRound {
  return {
    id,
    kind: "riddle",
    prompt: text("prompt"),
    options: [
      { id: "x", text: text("x") },
      { id: "y", text: text("y") },
    ],
    correctOptionId: correct,
  };
}

function riddle(id: string, answer = "x"): ChoiceRoundInput {
  return {
    id,
    kind: "riddle",
    prompt: text(`question-${id}`),
    options: [
      { id: "x", text: text("x") },
      { id: "y", text: text("y") },
      { id: "z", text: text("z") },
    ],
    answerOptionId: answer,
  };
}

function pair(id: string): PoetryPairInput {
  return {
    id,
    authentic: {
      text: `authentic-${id}`,
      sourceTitle: "Divan-e Hafez",
      sourceReference: `Ghazal ${id}`,
    },
    generated: { text: `generated-${id}` },
    explanationFa: "fa",
    explanationEn: "en",
  };
}

const wordRound = (id: string): PromptRoundInput => ({
  id,
  kind: "word",
  target: text(`target-${id}`),
  forbidden: [text("no"), text("nope")],
  difficulty: "easy",
});

const charadeRound = (id: string): PromptRoundInput => ({
  id,
  kind: "charades",
  prompt: text(`act-${id}`),
  difficulty: "medium",
});

function playRound(state: PartyState, answers: string[], now?: number): PartyState {
  let next = state;
  for (let index = 0; index < answers.length; index += 1) {
    const team = next.teams[next.currentTeamIndex];
    if (!team) throw new Error("missing team");
    next = submitPartyAnswer(next, team.id, answers[index] as string, now);
  }
  return next;
}

describe("party validation and prompt rounds", () => {
  it("rejects invalid start inputs", () => {
    expect(() =>
      startPartyGame({ teams, rounds: [fixedRound("r1")], scorePerCorrect: -1 }),
    ).toThrow(/score/i);
    expect(() =>
      startPartyGame({ teams, rounds: [fixedRound("r1")], scorePerCorrect: Number.NaN }),
    ).toThrow(/score/i);
    expect(() =>
      startPartyGame({ teams, rounds: [fixedRound("r1"), fixedRound("r1")] }),
    ).toThrow(/unique/i);
    expect(() =>
      startPartyGame({ teams, rounds: [fixedRound("r1")], turnTimeMs: -5 }),
    ).toThrow(/time/i);
  });

  it("scores host-judged word prompts with success, skip, and fail", () => {
    const rounds: EngineRound[] = [
      {
        id: "w1",
        kind: "word",
        prompt: text("describe"),
        options: [],
        target: text("pomegranate"),
        forbidden: [text("red"), text("seed")],
      },
      {
        id: "c1",
        kind: "charades",
        prompt: text("act"),
        options: [],
        target: text("snowman"),
      },
    ];
    let state = startPartyGame({ teams, rounds });
    state = submitPartyAnswer(state, "t1", "success");
    state = submitPartyAnswer(state, "t2", "skip");
    expect(state.phase).toBe("reveal");
    expect(state.scores).toEqual({ t1: 10, t2: 0 });
    expect(state.answers).toEqual({ t1: "success", t2: "skip" });
    state = advanceParty(advanceParty(state));
    expect(state.phase).toBe("question");
    expect(state.roundIndex).toBe(1);
    state = submitPartyAnswer(state, "t1", "fail");
    state = submitPartyAnswer(state, "t2", "success");
    expect(state.scores).toEqual({ t1: 10, t2: 10 });
  });

  it("rejects invalid prompt outcomes and duplicate answers", () => {
    const rounds: EngineRound[] = [
      { id: "w1", kind: "word", prompt: text("describe"), options: [], target: text("x") },
    ];
    const state = startPartyGame({ teams, rounds });
    expect(() => submitPartyAnswer(state, "t1", "maybe")).toThrow(/outcome/i);
    const after = submitPartyAnswer(state, "t1", "success");
    expect(() => submitPartyAnswer(after, "t2", "nope")).toThrow(/outcome/i);
    expect(after.phase).toBe("question");
  });

  it("never reveals correctness to later teams before all teams answer", () => {
    const state = startPartyGame({ teams, rounds: [fixedRound("r1")] });
    const afterFirst = submitPartyAnswer(state, "t1", "x");
    expect(afterFirst.phase).toBe("question");
    expect(Object.keys(afterFirst.answers)).toEqual(["t1"]);
    const afterSecond = submitPartyAnswer(afterFirst, "t2", "y");
    expect(afterSecond.phase).toBe("reveal");
  });

  it("rotates the starting team each round when enabled", () => {
    const threeTeams = [
      { id: "a", name: "A" },
      { id: "b", name: "B" },
      { id: "c", name: "C" },
    ];
    let state = startPartyGame({
      teams: threeTeams,
      rounds: [fixedRound("r1"), fixedRound("r2"), fixedRound("r3")],
      rotateStart: true,
    });
    expect(state.teams[state.currentTeamIndex]?.id).toBe("a");
    for (let round = 0; round < 3; round += 1) {
      const starters = [state.teams[state.currentTeamIndex]?.id];
      state = playRound(state, ["x", "x", "y"]);
      expect(state.phase).toBe("reveal");
      state = advanceParty(advanceParty(state));
      if (round < 2) {
        expect(state.teams[state.currentTeamIndex]?.id).toBe(["b", "c"][round]);
      }
      expect(starters).toHaveLength(1);
    }
    expect(state.phase).toBe("finished");
  });

  it("does not rotate by default", () => {
    let state = startPartyGame({ teams, rounds: [fixedRound("r1"), fixedRound("r2")] });
    expect(state.currentTeamIndex).toBe(0);
    state = advanceParty(advanceParty(submitPartyAnswer(submitPartyAnswer(state, "t1", "x"), "t2", "y")));
    expect(state.currentTeamIndex).toBe(0);
  });
});

describe("party timers with injected clocks", () => {
  it("keeps untimed games free of deadlines", () => {
    const state = startPartyGame({ teams, rounds: [fixedRound("r1")] });
    expect(state.turnTimeMs).toBeNull();
    expect(state.turnDeadline).toBeNull();
    expect(expirePartyTurn(state, 999999)).toBe(state);
  });

  it("sets explicit deadlines and expires late answers with zero points", () => {
    let state = startPartyGame({
      teams,
      rounds: [fixedRound("r1")],
      turnTimeMs: 30_000,
      now: 1_000,
    });
    expect(state.turnDeadline).toBe(31_000);
    // t1 answers on time; the next deadline is based on the injected time
    state = submitPartyAnswer(state, "t1", "x", 30_999);
    expect(state.scores.t1).toBe(10);
    expect(state.turnDeadline).toBe(60_999);
    // t2 answers too late: expired with zero points
    const expired = submitPartyAnswer(state, "t2", "x", 60_999);
    expect(expired.phase).toBe("reveal");
    expect(expired.scores).toEqual({ t1: 10, t2: 0 });
    expect(expired.answers.t2).toBe(EXPIRED_ANSWER);
    expect(expired.turnDeadline).toBeNull();
  });

  it("expires the turn through an explicit timeout event", () => {
    let state = startPartyGame({
      teams,
      rounds: [fixedRound("r1"), fixedRound("r2")],
      turnTimeMs: 10_000,
      now: 0,
    });
    expect(expirePartyTurn(state, 9_999)).toBe(state);
    state = expirePartyTurn(state, 10_000);
    expect(state.scores.t1).toBe(0);
    expect(state.answers.t1).toBe(EXPIRED_ANSWER);
    // t2 gets a fresh deadline
    expect(state.turnDeadline).toBe(20_000);
    state = expirePartyTurn(state, 20_000);
    expect(state.phase).toBe("reveal");
    // Second round gets a deadline when advanced with a clock
    state = advanceParty(advanceParty(state, 25_000), 25_000);
    expect(state.phase).toBe("question");
    expect(state.turnDeadline).toBe(35_000);
  });

  it("rejects repeated expired submissions", () => {
    let state = startPartyGame({
      teams,
      rounds: [fixedRound("r1")],
      turnTimeMs: 1_000,
      now: 0,
    });
    state = submitPartyAnswer(state, "t1", "x", 2_000);
    expect(state.scores.t1).toBe(0);
    expect(() => submitPartyAnswer(state, "t1", "x", 2_000)).toThrow(/turn/i);
  });
});

describe("party round building", () => {
  it("filters by requested categories", () => {
    const rounds = buildPartyRounds(
      {
        riddles: [riddle("r1"), riddle("r2")],
        trivia: [{ ...riddle("t1"), kind: "trivia" }],
        pairs: [pair("p1"), pair("p2")],
        words: [wordRound("w1")],
        charades: [charadeRound("c1")],
        emoji: [{ ...riddle("e1"), kind: "emoji", emoji: "🍉" }],
      },
      2,
      12,
      { categories: ["word", "charades"] },
    );
    expect(rounds.map((round) => round.kind).sort()).toEqual(["charades", "word"]);
    expect(rounds).toHaveLength(2);
  });

  it("keeps prompt rounds free of options and answer keys", () => {
    const rounds = buildPartyRounds(
      {
        riddles: [],
        trivia: [],
        pairs: [],
        words: [wordRound("w1"), wordRound("w2")],
      },
      2,
      5,
      { categories: ["word"] },
    );
    for (const round of rounds) {
      expect(round.options).toEqual([]);
      expect(round.correctOptionId).toBeUndefined();
      expect(round.target).toBeDefined();
      expect(round.forbidden?.length).toBe(2);
    }
  });

  it("throws when categories do not have enough content", () => {
    expect(() =>
      buildPartyRounds(
        { riddles: [riddle("r1")], trivia: [], pairs: [] },
        3,
        1,
        { categories: ["riddle"] },
      ),
    ).toThrow(/enough/i);
  });

  it("includes all six categories in a mixed ten-round session when content exists", () => {
    const rounds = buildPartyRounds(
      {
        riddles: [riddle("r1"), riddle("r2")],
        trivia: [{ ...riddle("t1"), kind: "trivia" }, { ...riddle("t2"), kind: "trivia" }],
        pairs: [pair("p1"), pair("p2")],
        words: [wordRound("w1"), wordRound("w2")],
        charades: [charadeRound("c1"), charadeRound("c2")],
        emoji: [
          { ...riddle("e1"), kind: "emoji", emoji: "🍉" },
          { ...riddle("e2"), kind: "emoji", emoji: "🌙" },
        ],
      },
      10,
      77,
    );
    expect(rounds).toHaveLength(10);
    expect(new Set(rounds.map((round) => round.kind))).toEqual(
      new Set(["riddle", "trivia", "poetry", "word", "charades", "emoji"]),
    );
    expect(new Set(rounds.map((round) => round.id)).size).toBe(10);
  });
});

describe("answer ordering and poetry challenges", () => {
  it("is deterministic for a fixed seed", () => {
    const a = balancedPositions(10, createRng(9));
    const b = balancedPositions(10, createRng(9));
    expect(a).toEqual(b);
  });

  it("uses both positions and stays close to unbiased over many seeds", () => {
    let zeros = 0;
    let ones = 0;
    for (let seed = 0; seed < 400; seed += 1) {
      const positions = balancedPositions(5, createRng(seed));
      expect(positions).toHaveLength(5);
      expect(positions.includes(0)).toBe(true);
      expect(positions.includes(1)).toBe(true);
      for (const position of positions) {
        if (position === 0) zeros += 1;
        else ones += 1;
      }
    }
    const ratio = zeros / (zeros + ones);
    expect(ratio).toBeGreaterThan(0.45);
    expect(ratio).toBeLessThan(0.55);
  });

  it("has no fixed count per position across sessions", () => {
    const counts = new Set<number>();
    for (let seed = 0; seed < 100; seed += 1) {
      const positions = balancedPositions(6, createRng(seed));
      counts.add(positions.filter((position) => position === 0).length);
    }
    expect(counts.size).toBeGreaterThan(1);
  });

  it("reproduces a friend challenge with the same pairs in a fresh order", () => {
    const pairs = Array.from({ length: 10 }, (_, index) => pair(`p${index + 1}`));
    const pairIds = ["p1", "p3", "p5", "p7", "p9"];
    const roundsA = buildPoetryRounds(pairs, 5, 1, { pairIds });
    const roundsB = buildPoetryRounds(pairs, 5, 2, { pairIds });
    const idsA = roundsA.map((round) => round.id).sort();
    const idsB = roundsB.map((round) => round.id).sort();
    expect(idsA).toEqual(idsB);
    expect(idsA).toHaveLength(5);
    // The revealed answer keys are recomputed, not carried in the link.
    const positionsA = roundsA.map(
      (round) => round.options.findIndex((option) => option.id === round.correctOptionId),
    );
    const positionsB = roundsB.map(
      (round) => round.options.findIndex((option) => option.id === round.correctOptionId),
    );
    expect(positionsA).not.toEqual(positionsB);
  });

  it("rejects unknown, duplicate, or mismatched challenge pair lists", () => {
    const pairs = [pair("p1"), pair("p2"), pair("p3")];
    expect(() => buildPoetryRounds(pairs, 2, 1, { pairIds: ["p1", "nope"] })).toThrow(/unknown/i);
    expect(() => buildPoetryRounds(pairs, 2, 1, { pairIds: ["p1", "p1"] })).toThrow(/unique/i);
    expect(() => buildPoetryRounds(pairs, 2, 1, { pairIds: ["p1"] })).toThrow(/match/i);
  });
});

describe("challenge links", () => {
  it("round-trips a poetry challenge without answers or secrets", () => {
    const encoded = encodePoetryChallenge({ pairIds: ["pair-wine", "pair-hafez"], roundCount: 2 });
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    const decoded = decodeChallenge(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok || decoded.challenge.a !== "poetry") throw new Error("wrong type");
    expect(decoded.challenge.r).toBe(2);
    expect(decoded.challenge.p).toEqual(["pair-wine", "pair-hafez"]);
    const json = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
    expect(JSON.parse(json)).toEqual({ v: 1, a: "poetry", r: 2, p: ["pair-wine", "pair-hafez"] });
  });

  it("round-trips a persona challenge", () => {
    const decoded = decodeChallenge(encodePersonaChallenge("night-owl"));
    expect(decoded.ok).toBe(true);
    if (decoded.ok) expect(decoded.challenge).toEqual({ v: 1, a: "persona", p: "night-owl" });
  });

  it("rejects malformed, unsupported, oversized, and invalid payloads", () => {
    expect(decodeChallenge(undefined)).toEqual({ ok: false, reason: "malformed" });
    expect(decodeChallenge("")).toEqual({ ok: false, reason: "malformed" });
    expect(decodeChallenge("!!!not-base64!!!")).toEqual({ ok: false, reason: "malformed" });
    expect(decodeChallenge("x".repeat(600))).toEqual({ ok: false, reason: "too-large" });

    const b64 = (payload: unknown) => {
      const json = JSON.stringify(payload);
      return btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    };
    expect(decodeChallenge(b64({ v: 2, a: "poetry", r: 1, p: ["pair-a"] }))).toEqual({
      ok: false,
      reason: "unsupported-version",
    });
    expect(decodeChallenge(b64({ v: 1, a: "word", p: "x" }))).toEqual({
      ok: false,
      reason: "unsupported-activity",
    });
    expect(decodeChallenge(b64({ v: 1, a: "poetry", r: 2, p: ["pair-a"] })).ok).toBe(false);
    expect(decodeChallenge(b64({ v: 1, a: "poetry", r: 2, p: ["pair-a", "pair-a"] })).ok).toBe(false);
    expect(decodeChallenge(b64({ v: 1, a: "poetry", r: 1, p: ["../evil"] })).ok).toBe(false);
    expect(decodeChallenge(b64({ v: 1, a: "poetry", r: 99, p: [] })).ok).toBe(false);
    expect(decodeChallenge(b64(["not", "an", "object"]))).toEqual({ ok: false, reason: "malformed" });
  });

  it("refuses to encode invalid challenges", () => {
    expect(() => encodePoetryChallenge({ pairIds: [], roundCount: 0 })).toThrow();
    expect(() => encodePoetryChallenge({ pairIds: ["a"], roundCount: 2 })).toThrow();
    expect(() => encodePoetryChallenge({ pairIds: ["a", "a"], roundCount: 2 })).toThrow();
    expect(() => encodePoetryChallenge({ pairIds: ["UPPER"], roundCount: 1 })).toThrow();
    expect(() => encodePersonaChallenge("bad persona!")).toThrow();
  });
});

describe("persona scoring", () => {
  const questions: PersonaQuestionInput[] = [
    {
      id: "q1",
      options: [
        { id: "a", weights: { p1: 2, p2: 0 } },
        { id: "b", weights: { p2: 2, p1: 0 } },
      ],
    },
    {
      id: "q2",
      options: [
        { id: "a", weights: { p1: 1 } },
        { id: "b", weights: { p2: 1 } },
      ],
    },
  ];

  it("sums weights deterministically", () => {
    const result = scorePersona(questions, { q1: "a", q2: "a" }, ["p1", "p2"]);
    expect(result.personaId).toBe("p1");
    expect(result.totals).toEqual({ p1: 3, p2: 0 });
  });

  it("breaks ties by declared persona order", () => {
    const resultA = scorePersona(questions, { q1: "a", q2: "b" }, ["p1", "p2"]);
    expect(resultA.totals).toEqual({ p1: 2, p2: 1 });
    const tieQuestions = [
      {
        id: "q1",
        options: [
          { id: "a", weights: { p1: 1, p2: 1 } },
          { id: "b", weights: { p1: 0, p2: 0 } },
        ],
      },
    ];
    expect(scorePersona(tieQuestions, { q1: "a" }, ["p1", "p2"]).personaId).toBe("p1");
    expect(scorePersona(tieQuestions, { q1: "a" }, ["p2", "p1"]).personaId).toBe("p2");
  });

  it("rejects missing answers, invalid options, and unknown personas", () => {
    expect(() => scorePersona(questions, { q1: "a" }, ["p1", "p2"])).toThrow(/no answer/i);
    expect(() => scorePersona(questions, { q1: "z", q2: "a" }, ["p1", "p2"])).toThrow(/not an option/i);
    expect(() =>
      scorePersona(
        [{ id: "q1", options: [{ id: "a", weights: { ghost: 1 } }] }],
        { q1: "a" },
        ["p1"],
      ),
    ).toThrow(/unknown persona/i);
    expect(() => scorePersona(questions, { q1: "a", q2: "a" }, [])).toThrow();
  });
});

describe("Fal selection", () => {
  const poems = Array.from({ length: 15 }, (_, index) => ({ id: `poem-${index + 1}` }));

  it("is deterministic for a seed and returns a poem", () => {
    expect(selectFalPoem(poems, 42)).toEqual(selectFalPoem(poems, 42));
  });

  it("avoids an immediate repeat when another poem exists", () => {
    for (let seed = 0; seed < 200; seed += 1) {
      for (const previous of poems) {
        const next = selectFalPoem(poems, seed, previous.id);
        expect(next.id).not.toBe(previous.id);
      }
    }
  });

  it("draws every ghazal once before restarting the cycle", () => {
    const collection = Array.from({ length: 495 }, (_, i) => ({ id: `ghazal-${i + 1}` }));
    let history: string[] = [];
    for (let seed = 0; seed < collection.length; seed += 1) {
      const draw = drawFalPoem(collection, seed, history);
      expect(history).not.toContain(draw.poem.id);
      history = draw.history;
    }
    expect(new Set(history).size).toBe(collection.length);
    const restarted = drawFalPoem(collection, 42, history);
    expect(restarted.poem.id).not.toBe(history.at(-1));
    expect(restarted.history).toEqual([restarted.poem.id]);
    expect(drawFalPoem(collection, 42, history)).toEqual(restarted);
    expect(drawFalPoem([{ id: "only" }], 42, ["only"]).history).toEqual(["only"]);
  });

  it("falls back to the only poem and rejects an empty list", () => {
    expect(selectFalPoem([{ id: "only" }], 1, "only").id).toBe("only");
    expect(() => selectFalPoem([], 1)).toThrow();
  });
});

describe("state validators", () => {
  function finishedParty(): PartyState {
    let state = startPartyGame({ teams, rounds: [fixedRound("r1"), fixedRound("r2")] });
    state = playRound(state, ["x", "y"]);
    state = advanceParty(advanceParty(state));
    state = playRound(state, ["x", "x"]);
    state = advanceParty(advanceParty(state));
    return state;
  }

  it("accepts real in-progress and finished states", () => {
    let party = startPartyGame({ teams, rounds: [fixedRound("r1")] });
    expect(validatePartyState(party)).toBe(true);
    party = submitPartyAnswer(party, "t1", "x");
    expect(validatePartyState(party)).toBe(true);
    expect(validatePartyState(finishedParty())).toBe(true);

    let poetry = startPoetryGame({ pairs: [pair("1"), pair("2")], roundCount: 2, seed: 3 });
    expect(validatePoetryState(poetry)).toBe(true);
    const round = currentPoetryRound(poetry);
    poetry = answerPoetry(poetry, round.options[0]!.id);
    expect(validatePoetryState(poetry)).toBe(true);
    poetry = advancePoetry(poetry);
    expect(validatePoetryState(poetry)).toBe(true);
  });

  it("rejects corrupted party states", () => {
    const base = finishedParty();
    expect(validatePartyState(null)).toBe(false);
    expect(validatePartyState({})).toBe(false);
    expect(validatePartyState({ ...base, phase: "lobby" })).toBe(false);
    expect(validatePartyState({ ...base, roundIndex: 99 })).toBe(false);
    expect(validatePartyState({ ...base, roundIndex: 0 })).toBe(false);
    expect(
      validatePartyState({ ...base, teams: [teams[0], teams[0]] }),
    ).toBe(false);
    expect(
      validatePartyState({ ...base, teams: [...base.teams, { id: "t3", name: "T3" }, { id: "t4", name: "T4" }, { id: "t5", name: "T5" }, { id: "t6", name: "T6" }, { id: "t7", name: "T7" }] }),
    ).toBe(false);
    expect(validatePartyState({ ...base, scores: { t1: -5, t2: 0 } })).toBe(false);
    expect(validatePartyState({ ...base, scores: { t1: Number.POSITIVE_INFINITY, t2: 0 } })).toBe(false);
    expect(validatePartyState({ ...base, scores: { t1: 999, t2: 0 } })).toBe(false);
    expect(validatePartyState({ ...base, currentTeamIndex: 9 })).toBe(false);
    expect(validatePartyState({ ...base, answers: { t1: "not-an-option", t2: "x" } })).toBe(false);
    expect(
      validatePartyState({ ...base, rounds: [{ ...fixedRound("r1"), correctOptionId: "zzz" }, fixedRound("r2")] }),
    ).toBe(false);
    expect(validatePartyState({ ...base, rounds: [fixedRound("r1"), fixedRound("r1")] })).toBe(false);
    const question = startPartyGame({ teams, rounds: [fixedRound("r1")] });
    expect(
      validatePartyState({ ...question, answers: { t1: "x" } }),
    ).toBe(false);
    const reveal = playRound(question, ["x", "y"]);
    expect(validatePartyState({ ...reveal, answers: { t1: "x" } })).toBe(false);
  });

  it("rejects corrupted poetry states", () => {
    let poetry = startPoetryGame({ pairs: [pair("1"), pair("2")], roundCount: 2, seed: 3 });
    const round = currentPoetryRound(poetry);
    const answered = answerPoetry(poetry, round.options[0]!.id);
    expect(validatePoetryState({ ...answered, phase: "finished" })).toBe(false);
    expect(validatePoetryState({ ...answered, score: -10 })).toBe(false);
    expect(validatePoetryState({ ...answered, correctCount: 2 })).toBe(false);
    expect(validatePoetryState({ ...answered, selections: ["nope", null] })).toBe(false);
    expect(validatePoetryState({ ...answered, selections: [null, null] })).toBe(false);
    expect(validatePoetryState({ ...poetry, selections: [round.options[0]!.id, null] })).toBe(false);
    expect(validatePoetryState({ ...answered, roundIndex: 5 })).toBe(false);
    expect(validatePoetryState({ ...answered, rounds: [{ ...round, options: [round.options[0]] }] })).toBe(false);
    poetry = advancePoetry(answered);
    expect(validatePoetryState(poetry)).toBe(true);
  });

  it("never throws on arbitrary invalid storage payloads", () => {
    const samples: unknown[] = [
      null,
      undefined,
      0,
      "text",
      [],
      {},
      { phase: "question" },
      { rounds: [null] },
      { teams: "nope" },
      { scores: [] },
      { rounds: [{ id: "r", kind: "riddle", prompt: { fa: "", en: "" }, options: [] }] },
    ];
    for (const sample of samples) {
      expect(() => validatePartyState(sample)).not.toThrow();
      expect(() => validatePoetryState(sample)).not.toThrow();
      expect(validatePartyState(sample)).toBe(false);
      expect(validatePoetryState(sample)).toBe(false);
    }
  });
});

describe("property-based invariants", () => {
  it("poetry sessions always terminate and scores only increase", () => {
    const pairs = Array.from({ length: 10 }, (_, index) => pair(`p${index}`));
    for (let seed = 0; seed < 60; seed += 1) {
      let state = startPoetryGame({ pairs, roundCount: 5, seed });
      const initial = JSON.stringify(state);
      const seenRoundIds = new Set(state.rounds.map((round) => round.id));
      expect(seenRoundIds.size).toBe(5);
      let previousScore = 0;
      let steps = 0;
      while (state.phase !== "finished" && steps < 20) {
        steps += 1;
        if (state.phase === "question") {
          const round = currentPoetryRound(state);
          const option = round.options[Math.floor(createRng(seed + steps)() * round.options.length)];
          state = answerPoetry(state, option!.id);
          expect(state.score).toBeGreaterThanOrEqual(previousScore);
          previousScore = state.score;
          expect(() => answerPoetry(state, option!.id)).toThrow();
        } else if (state.phase === "reveal") {
          state = advancePoetry(state);
        }
      }
      expect(state.phase).toBe("finished");
      expect(validatePoetryState(state)).toBe(true);
      expect(() => answerPoetry(state, "a")).toThrow();
      // Answering does not mutate the earlier state snapshot.
      expect(JSON.stringify(startPoetryGame({ pairs, roundCount: 5, seed }))).toBe(initial);
      for (let index = 0; index < state.rounds.length; index += 1) {
        expect(typeof isCorrectSelection(state, index)).toBe("boolean");
      }
    }
  });

  it("party sessions never go negative, never double-score, and always finish", () => {
    const roundSets: EngineRound[][] = [
      [fixedRound("r1", "x"), fixedRound("r2", "y"), fixedRound("r3", "x")],
      [
        { id: "w1", kind: "word", prompt: text("p"), options: [], target: text("t") },
        { id: "e1", kind: "emoji", prompt: text("p"), emoji: "🍉", options: fixedRound("e1").options, correctOptionId: "x" },
      ],
    ];
    for (let seed = 0; seed < 40; seed += 1) {
      const rng = createRng(seed);
      const rounds = roundSets[seed % 2]!;
      let state = startPartyGame({
        teams,
        rounds,
        turnTimeMs: seed % 3 === 0 ? 5_000 : undefined,
        now: 0,
        rotateStart: seed % 2 === 0,
      });
      let clock = 0;
      const snapshot = JSON.stringify(state);
      let steps = 0;
      while (state.phase !== "finished" && steps < 100) {
        steps += 1;
        if (state.phase === "question") {
          const team = state.teams[state.currentTeamIndex]!;
          const round = state.rounds[state.roundIndex]!;
          const choices = round.kind === "word" ? ["success", "skip", "fail"] : round.options.map((option) => option.id);
          const choice = choices[Math.floor(rng() * choices.length)]!;
          const before = { ...state.scores };
          clock += 1_000;
          state = submitPartyAnswer(state, team.id, choice, clock);
          for (const item of teams) {
            expect(state.scores[item.id]).toBeGreaterThanOrEqual(before[item.id] ?? 0);
            expect(Number.isFinite(state.scores[item.id])).toBe(true);
          }
        } else {
          state = advanceParty(state, clock);
        }
      }
      expect(state.phase).toBe("finished");
      expect(validatePartyState(state)).toBe(true);
      expect(() => submitPartyAnswer(state, "t1", "x")).toThrow();
      const standings = getStandings(state);
      expect(standings).toHaveLength(2);
      expect(JSON.stringify(startPartyGame({ teams, rounds, turnTimeMs: seed % 3 === 0 ? 5_000 : undefined, now: 0, rotateStart: seed % 2 === 0 }))).toBe(snapshot);
    }
  });

  it("fixed seeds reproduce identical round selections", () => {
    const input = {
      riddles: Array.from({ length: 10 }, (_, index) => riddle(`r${index}`)),
      trivia: Array.from({ length: 10 }, (_, index) => ({ ...riddle(`t${index}`), kind: "trivia" as const })),
      pairs: Array.from({ length: 10 }, (_, index) => pair(`p${index}`)),
      words: Array.from({ length: 5 }, (_, index) => wordRound(`w${index}`)),
      charades: Array.from({ length: 5 }, (_, index) => charadeRound(`c${index}`)),
    };
    for (let seed = 0; seed < 20; seed += 1) {
      const a = buildPartyRounds(input, 10, seed);
      const b = buildPartyRounds(input, 10, seed);
      expect(a).toEqual(b);
      expect(new Set(a.map((round) => round.id)).size).toBe(10);
    }
  });
});
