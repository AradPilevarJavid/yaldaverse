import { describe, expect, it } from "vitest";
import {
  RESEARCH_ENABLED,
  sanitizeResearchRecord,
  summarizeResearch,
  syntheticResearchRecords,
  wilsonInterval,
  type ResearchRecord,
} from "./research";

const base: ResearchRecord = {
  pairId: "pair-wine",
  datasetVersion: "synthetic-0.1",
  presentationOrder: "authentic-first",
  selected: "authentic",
  correct: true,
};

describe("research foundation", () => {
  it("is disabled by default", () => {
    expect(RESEARCH_ENABLED).toBe(false);
  });

  it("accepts a minimal valid record and computes correctness", () => {
    expect(sanitizeResearchRecord(base)).toEqual(base);
    expect(
      sanitizeResearchRecord({ ...base, selected: "generated", correct: false }),
    ).not.toBeNull();
  });

  it("rejects personal data, unknown fields, and inconsistent correctness", () => {
    expect(sanitizeResearchRecord({ ...base, name: "Ali" })).toBeNull();
    expect(sanitizeResearchRecord({ ...base, ip: "1.2.3.4" })).toBeNull();
    expect(sanitizeResearchRecord({ ...base, correct: false })).toBeNull();
    expect(sanitizeResearchRecord({ ...base, selected: "generated", correct: true })).toBeNull();
    expect(sanitizeResearchRecord({ ...base, pairId: "../evil" })).toBeNull();
    expect(sanitizeResearchRecord({ ...base, participantId: "short" })).toBeNull();
    expect(sanitizeResearchRecord({ ...base, familiarity: "expert" })).toBeNull();
    expect(sanitizeResearchRecord(null)).toBeNull();
    expect(sanitizeResearchRecord([])).toBeNull();
  });

  it("computes Wilson intervals with bounded output", () => {
    expect(wilsonInterval(0, 0)).toEqual({ estimate: 0, low: 0, high: 1, n: 0 });
    const interval = wilsonInterval(50, 100);
    expect(interval.estimate).toBeCloseTo(0.5);
    expect(interval.low).toBeGreaterThan(0.39);
    expect(interval.low).toBeLessThan(0.41);
    expect(interval.high).toBeGreaterThan(0.59);
    expect(interval.high).toBeLessThan(0.61);
    const extreme = wilsonInterval(10, 10);
    expect(extreme.high).toBeGreaterThan(0.99);
    expect(extreme.low).toBeGreaterThan(0.6);
  });

  it("summarizes synthetic data with breakdowns and a synthetic flag", () => {
    const records = syntheticResearchRecords();
    expect(records.length).toBeGreaterThan(0);
    expect(records.every((record) => record.synthetic === true)).toBe(true);
    // The generator is deterministic.
    expect(syntheticResearchRecords()).toEqual(records);

    const summary = summarizeResearch(records);
    expect(summary.syntheticOnly).toBe(true);
    expect(summary.judgments).toBe(records.length);
    expect(summary.uniqueParticipants).toBe(24);
    expect(summary.overall.n).toBe(records.length);
    expect(summary.overall.low).toBeLessThan(summary.overall.estimate);
    expect(summary.overall.high).toBeGreaterThan(summary.overall.estimate);
    expect(Object.keys(summary.perPair).sort()).toEqual([
      "pair-beloved",
      "pair-garden",
      "pair-night",
      "pair-wine",
    ]);
    expect(Object.keys(summary.perModel).sort()).toEqual([
      "synthetic-model-a",
      "synthetic-model-b",
    ]);
    expect(Object.keys(summary.perFamiliarity).sort()).toEqual(["high", "low", "medium"]);
    expect(Object.keys(summary.perDatasetVersion)).toEqual(["synthetic-0.1"]);
    const totalPerPair = Object.values(summary.perPair).reduce(
      (sum, group) => sum + group.judgments,
      0,
    );
    expect(totalPerPair).toBe(records.length);
  });

  it("flags mixed or non-synthetic records as not synthetic-only", () => {
    const records = syntheticResearchRecords().slice(0, 4);
    const real: ResearchRecord = { ...base, synthetic: false };
    expect(summarizeResearch([...records, real]).syntheticOnly).toBe(false);
    expect(summarizeResearch([]).syntheticOnly).toBe(true);
  });

  it("drops invalid records instead of crashing", () => {
    const summary = summarizeResearch([
      base,
      { ...base, name: "bad" } as unknown as ResearchRecord,
      null as unknown as ResearchRecord,
    ]);
    expect(summary.judgments).toBe(1);
    expect(summary.overall.estimate).toBe(1);
  });
});
