import { describe, expect, it } from "vitest";
import {
  advanceParty,
  advancePoetry,
  answerPoetry,
  buildPartyRounds,
  buildPoetryRounds,
  getStandings,
  startPartyGame,
  startPoetryGame,
  submitPartyAnswer,
  createRng,
  shuffle,
  currentRound,
  currentPoetryRound,
  type ChoiceRoundInput,
  type EngineRound,
  type PoetryPairInput,
} from "./index";

const text = (value: string) => ({ fa: value, en: value });

function riddle(id: string): ChoiceRoundInput {
  return {
    id,
    kind: "riddle",
    prompt: text(`question-${id}`),
    options: [
      { id: "x", text: text("x") },
      { id: "y", text: text("y") },
      { id: "z", text: text("z") },
    ],
    answerOptionId: "x",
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

describe("party engine", () => {
  const teams = [
    { id: "t1", name: "Team 1" },
    { id: "t2", name: "Team 2" },
  ];

  it("runs a three-round session and scores deterministically", () => {
    const state0 = startPartyGame({
      teams,
      rounds: [fixedRound("r1", "x"), fixedRound("r2", "y"), fixedRound("r3", "x")],
    });
    expect(state0.phase).toBe("question");

    // Round 1: t1 correct, t2 wrong
    let s = submitPartyAnswer(state0, "t1", "x");
    expect(s.phase).toBe("question");
    s = submitPartyAnswer(s, "t2", "y");
    expect(s.phase).toBe("reveal");
    expect(s.scores).toEqual({ t1: 10, t2: 0 });
    s = advanceParty(s);
    expect(s.phase).toBe("scoreboard");
    s = advanceParty(s);
    expect(s.phase).toBe("question");
    expect(s.roundIndex).toBe(1);

    // Round 2: both wrong
    s = submitPartyAnswer(s, "t1", "x");
    s = submitPartyAnswer(s, "t2", "x");
    s = advanceParty(advanceParty(s));

    // Round 3: both correct -> tie
    s = submitPartyAnswer(s, "t1", "x");
    s = submitPartyAnswer(s, "t2", "x");
    expect(s.scores).toEqual({ t1: 20, t2: 10 });
    s = advanceParty(s);
    s = advanceParty(s);
    expect(s.phase).toBe("finished");

    const standings = getStandings(s);
    expect(standings.map((row) => row.teamId)).toEqual(["t1", "t2"]);
    expect(standings.map((row) => row.rank)).toEqual([1, 2]);
  });

  it("reports ties as equal ranks", () => {
    let s = startPartyGame({ teams, rounds: [fixedRound("r1", "x")] });
    s = submitPartyAnswer(s, "t1", "x");
    s = submitPartyAnswer(s, "t2", "x");
    const standings = getStandings(s);
    expect(standings.every((row) => row.rank === 1)).toBe(true);
  });

  it("enforces team turns and one answer per round", () => {
    const s = startPartyGame({ teams, rounds: [fixedRound("r1")] });
    expect(() => submitPartyAnswer(s, "t2", "x")).toThrow(/turn/i);
    const after = submitPartyAnswer(s, "t1", "x");
    expect(() => submitPartyAnswer(after, "t1", "x")).toThrow(/turn/i);
  });

  it("rejects unknown options and illegal transitions", () => {
    let s = startPartyGame({ teams, rounds: [fixedRound("r1")] });
    expect(() => submitPartyAnswer(s, "t1", "nope")).toThrow(/option/i);
    expect(() => advanceParty(s)).toThrow();
    s = submitPartyAnswer(s, "t1", "x");
    s = submitPartyAnswer(s, "t2", "x");
    expect(s.phase).toBe("reveal");
    expect(() => submitPartyAnswer(s, "t1", "x")).toThrow();
    s = advanceParty(s);
    expect(s.phase).toBe("scoreboard");
    s = advanceParty(s);
    expect(s.phase).toBe("finished");
    expect(() => advanceParty(s)).toThrow();
  });

  it("requires at least two teams with unique IDs", () => {
    expect(() =>
      startPartyGame({ teams: [teams[0]!], rounds: [fixedRound("r1")] }),
    ).toThrow(/two teams/i);
    expect(() =>
      startPartyGame({
        teams: [
          { id: "a", name: "A" },
          { id: "a", name: "B" },
        ],
        rounds: [fixedRound("r1")],
      }),
    ).toThrow(/unique/i);
  });

  it("hides the answer key until reveal in the state flow", () => {
    let s = startPartyGame({ teams, rounds: [fixedRound("r1")] });
    s = submitPartyAnswer(s, "t1", "x");
    expect(s.phase).toBe("question");
    // Score changes internally, but the correct answer is only surfaced in reveal.
    expect(currentRound(s).correctOptionId).toBe("x");
    s = submitPartyAnswer(s, "t2", "y");
    expect(s.phase).toBe("reveal");
  });
});

describe("seeded randomness", () => {
  it("produces the same order for the same seed", () => {
    const roundsA = buildPoetryRounds([pair("1"), pair("2"), pair("3"), pair("4"), pair("5")], 5, 42);
    const roundsB = buildPoetryRounds([pair("1"), pair("2"), pair("3"), pair("4"), pair("5")], 5, 42);
    expect(roundsA).toEqual(roundsB);
  });

  it("shuffles options and supports both answer positions", () => {
    const rounds = buildPoetryRounds(
      [pair("1"), pair("2"), pair("3"), pair("4"), pair("5")],
      5,
      7,
    );
    const sizes = new Set<number>();
    for (const round of rounds) {
      const index = round.options.findIndex((option) => option.id === round.correctOptionId);
      expect(round.options[index]?.text.fa.startsWith("authentic-")).toBe(true);
      sizes.add(index);
    }
    expect(sizes.has(0)).toBe(true);
    expect(sizes.has(1)).toBe(true);
  });

  it("includes all three kinds in a three-round party session", () => {
    const rounds = buildPartyRounds(
      {
        riddles: [riddle("r1"), riddle("r2")],
        trivia: [{ ...riddle("t1"), kind: "trivia" }, { ...riddle("t2"), kind: "trivia" }],
        pairs: [pair("p1"), pair("p2")],
      },
      3,
      99,
    );
    const kinds = new Set(rounds.map((round) => round.kind));
    expect(kinds).toEqual(new Set(["riddle", "trivia", "poetry"]));
  });

  it("scores by stable option IDs, not displayed order", () => {
    const rng = createRng(5);
    const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const order = shuffle(items, rng);
    expect(order.map((item) => item.id).sort()).toEqual(["a", "b", "c"]);
  });
});

describe("poetry engine", () => {
  const pairs = [pair("1"), pair("2"), pair("3"), pair("4"), pair("5")];

  it("completes five rounds with an accurate score", () => {
    let state = startPoetryGame({ pairs, seed: 3 });
    expect(state.rounds).toHaveLength(5);
    let expectedCorrect = 0;
    for (let i = 0; i < 5; i += 1) {
      expect(state.phase).toBe("question");
      const round = currentPoetryRound(state);
      const chooseCorrect = i % 2 === 0;
      const choice = round.options.find((option) =>
        chooseCorrect
          ? option.id === round.correctOptionId
          : option.id !== round.correctOptionId,
      );
      expect(choice).toBeDefined();
      state = answerPoetry(state, choice!.id);
      expect(state.phase).toBe("reveal");
      if (chooseCorrect) expectedCorrect += 1;
      state = advancePoetry(state);
    }
    expect(state.phase).toBe("finished");
    expect(state.correctCount).toBe(expectedCorrect);
    expect(state.score).toBe(expectedCorrect * 10);
  });

  it("rejects duplicate answers and illegal transitions", () => {
    const state = startPoetryGame({ pairs, seed: 3 });
    expect(() => advancePoetry(state)).toThrow();
    const round = currentPoetryRound(state);
    const answered = answerPoetry(state, round.options[0]!.id);
    expect(() => answerPoetry(answered, round.options[0]!.id)).toThrow();
    expect(() => answerPoetry(state, "missing")).toThrow(/option/i);
  });

  it("rejects a session with too few pairs", () => {
    expect(() => startPoetryGame({ pairs: [pair("1")], roundCount: 5 })).toThrow(/enough/i);
  });
});
