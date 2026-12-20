import { describe, expect, it } from "vitest";
import { riddles, trivia } from "./party";
import { poetryDataset, poetryPairs } from "./poetry";

describe("fixture content", () => {
  it("has at least three rounds of each kind", () => {
    expect(riddles.length).toBeGreaterThanOrEqual(3);
    expect(trivia.length).toBeGreaterThanOrEqual(3);
    expect(poetryPairs.length).toBeGreaterThanOrEqual(5);
  });

  it("has unique IDs across all party content", () => {
    const ids = [
      ...riddles.map((item) => item.id),
      ...trivia.map((item) => item.id),
      ...poetryPairs.map((item) => item.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has valid answer keys and option IDs", () => {
    for (const item of [...riddles, ...trivia]) {
      expect(item.options.some((option) => option.id === item.answerOptionId)).toBe(true);
      expect(new Set(item.options.map((option) => option.id)).size).toBe(item.options.length);
    }
  });

  it("records provenance for every poetry pair", () => {
    for (const pair of poetryDataset.pairs) {
      expect(pair.authentic.poet).toBe("Hafez");
      expect(pair.authentic.sourceReference.length).toBeGreaterThan(0);
      expect(pair.authentic.reuseNotes.length).toBeGreaterThan(0);
      expect(pair.generated.modelId.length).toBeGreaterThan(0);
      expect(pair.generated.promptVersion.length).toBeGreaterThan(0);
    }
  });
});
