import { describe, expect, it } from "vitest";
import { scorePersona } from "@yaldaverse/game-engine";
import { personaQuestions, personaQuiz, personas } from "./persona";

describe("persona quiz reachability", () => {
  it("can reach every persona with a valid combination of answers", () => {
    const order = personas.map((persona) => persona.id);
    // Dynamic programming over distinct score vectors keeps the search exact.
    let frontier = new Map<string, Record<string, number>>();
    const zero: Record<string, number> = {};
    for (const id of order) zero[id] = 0;
    frontier.set(JSON.stringify(zero), zero);

    for (const question of personaQuestions) {
      const next = new Map<string, Record<string, number>>();
      for (const totals of frontier.values()) {
        for (const option of question.options) {
          const updated: Record<string, number> = { ...totals };
          for (const [personaId, weight] of Object.entries(option.weights)) {
            updated[personaId] = (updated[personaId] ?? 0) + (weight ?? 0);
          }
          next.set(JSON.stringify(updated), updated);
        }
      }
      frontier = next;
    }

    const reachable = new Set<string>();
    for (const totals of frontier.values()) {
      const ranking = [...order].sort((a, b) => {
        const diff = (totals[b] ?? 0) - (totals[a] ?? 0);
        if (diff !== 0) return diff;
        return order.indexOf(a) - order.indexOf(b);
      });
      if (ranking[0]) reachable.add(ranking[0]);
    }
    expect([...reachable].sort()).toEqual([...order].sort());
  });

  it("scores sample answers with the engine without errors", () => {
    const answers: Record<string, string> = {};
    for (const question of personaQuestions) {
      answers[question.id] = question.options[0]!.id;
    }
    const result = scorePersona(
      personaQuestions,
      answers,
      personas.map((persona) => persona.id),
    );
    expect(personas.some((persona) => persona.id === result.personaId)).toBe(true);
    expect(Object.values(result.totals).every((total) => Number.isFinite(total))).toBe(true);
  });

  it("keeps every persona id in the quiz definition", () => {
    expect(personaQuiz.personas.map((persona) => persona.id).sort()).toEqual(
      [
        "family-tech-support",
        "midnight-philosopher",
        "night-owl",
        "pomegranate-professional",
        "watermelon-strategist",
        "yalda-storyteller",
      ].sort(),
    );
  });
});
