import { describe, expect, it } from "vitest";
import { normalizeText } from "../schemas";
import { riddles, trivia } from "./party";
import { poetryDataset, poetryPairs } from "./poetry";
import { emojiRiddles } from "./emoji";
import { wordPrompts } from "./words";
import { charadePrompts } from "./charades";
import { falDataset, falPoems } from "./fal";
import { personaQuestions, personaQuiz, personas } from "./persona";

describe("fixture content targets", () => {
  it("meets collection size targets", () => {
    expect(riddles.length).toBeGreaterThanOrEqual(30);
    expect(trivia.length).toBeGreaterThanOrEqual(40);
    expect(poetryPairs.length).toBeGreaterThanOrEqual(20);
    expect(emojiRiddles.length).toBeGreaterThanOrEqual(20);
    expect(wordPrompts.length).toBeGreaterThanOrEqual(40);
    expect(charadePrompts.length).toBeGreaterThanOrEqual(40);
    expect(falPoems).toHaveLength(495);
    expect(personas).toHaveLength(6);
    expect(personaQuestions.length).toBeGreaterThanOrEqual(8);
    expect(personaQuestions.length).toBeLessThanOrEqual(10);
  });

  it("uses a draft content version until human review completes", () => {
    const versions = [
      ...riddles.map((item) => item.contentVersion),
      ...trivia.map((item) => item.contentVersion),
      ...poetryPairs.map((item) => item.contentVersion),
      ...emojiRiddles.map((item) => item.contentVersion),
      ...wordPrompts.map((item) => item.contentVersion),
      ...charadePrompts.map((item) => item.contentVersion),
      ...falPoems.map((item) => item.contentVersion),
      personaQuiz.contentVersion,
    ];
    for (const version of versions) {
      expect(version).toContain("draft");
    }
  });
});

describe("fixture content integrity", () => {
  it("has unique IDs across all content collections", () => {
    const ids = [
      ...riddles.map((item) => item.id),
      ...trivia.map((item) => item.id),
      ...poetryPairs.map((item) => item.id),
      ...emojiRiddles.map((item) => item.id),
      ...wordPrompts.map((item) => item.id),
      ...charadePrompts.map((item) => item.id),
      ...falPoems.map((item) => item.id),
      ...personas.map((item) => item.id),
      ...personaQuestions.map((item) => item.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has valid answer keys and option IDs", () => {
    for (const item of [...riddles, ...trivia, ...emojiRiddles]) {
      expect(item.options.some((option) => option.id === item.answerOptionId)).toBe(true);
      expect(new Set(item.options.map((option) => option.id)).size).toBe(item.options.length);
    }
  });

  it("has no duplicate prompts within a collection after normalization", () => {
    const groups: [string, string[]][] = [
      ["riddles", riddles.map((item) => item.prompt.fa)],
      ["trivia", trivia.map((item) => item.prompt.fa)],
      ["emoji", emojiRiddles.map((item) => item.prompt.fa)],
      ["words", wordPrompts.map((item) => item.target.fa)],
      ["charades", charadePrompts.map((item) => item.prompt.fa)],
      ["persona", personaQuestions.map((item) => item.prompt.fa)],
    ];
    for (const [name, values] of groups) {
      const normalized = values.map(normalizeText);
      expect(new Set(normalized).size, name).toBe(normalized.length);
    }
  });

  it("records provenance for every poetry pair", () => {
    for (const pair of poetryDataset.pairs) {
      expect(pair.authentic.poet).toBe("Hafez");
      expect(pair.authentic.sourceReference.length).toBeGreaterThan(0);
      expect(pair.authentic.reuseNotes.length).toBeGreaterThan(0);
      expect(pair.generated.modelId.length).toBeGreaterThan(0);
      expect(pair.generated.promptVersion.length).toBeGreaterThan(0);
      expect(pair.generated.generatedAt.length).toBeGreaterThan(0);
      // Draft provenance must stay clearly marked until a human review happens.
      expect(pair.generated.modelId).toBe("draft-llm-2026-12");
    }
  });

  it("does not copy authentic lines into generated drafts", () => {
    const authenticLines = new Set(
      poetryPairs
        .flatMap((pair) => pair.authentic.text.split("\n"))
        .map(normalizeText),
    );
    for (const pair of poetryPairs) {
      for (const line of pair.generated.text.split("\n")) {
        expect(authenticLines.has(normalizeText(line)), pair.id).toBe(false);
      }
    }
  });

  it("records attribution and reflective readings for Fal poems", () => {
    for (const poem of falDataset.poems) {
      expect(poem.poet).toBe("Hafez");
      expect(poem.sourceTitle.length).toBeGreaterThan(0);
      expect(poem.sourceReference.length).toBeGreaterThan(0);
      expect(poem.reuseNotes.length).toBeGreaterThan(0);
      expect(poem.interpretationFa.length).toBeGreaterThan(0);
      expect(poem.interpretationEn.length).toBeGreaterThan(0);
      expect(poem.text.split("\n").length).toBeGreaterThanOrEqual(4);
      expect(poem.interpretationStatus).toBe("ai-generated-unreviewed");
    }
    expect(falPoems.map((poem) => poem.ghazalNumber)).toEqual(Array.from({ length: 495 }, (_, i) => i + 1));
  });

  it("gives every persona full bilingual details", () => {
    for (const persona of personas) {
      expect(persona.title.fa.length).toBeGreaterThan(0);
      expect(persona.title.en.length).toBeGreaterThan(0);
      expect(persona.description.fa.length).toBeGreaterThan(0);
      expect(persona.description.en.length).toBeGreaterThan(0);
      expect(persona.role.fa.length).toBeGreaterThan(0);
      expect(persona.traits.length).toBeGreaterThanOrEqual(3);
      expect(persona.emblem.length).toBeGreaterThan(0);
    }
  });

  it("keeps persona answer weights within valid persona IDs", () => {
    const ids = new Set(personas.map((persona) => persona.id));
    for (const question of personaQuestions) {
      for (const option of question.options) {
        for (const [personaId, weight] of Object.entries(option.weights)) {
          expect(ids.has(personaId as typeof personas[number]["id"]), `${question.id}:${personaId}`).toBe(true);
          expect(Number.isInteger(weight)).toBe(true);
          expect(weight).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
});
