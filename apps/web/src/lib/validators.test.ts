import { describe, expect, it } from "vitest";
import { migrateFalSession, validateFalSession } from "./validators";

describe("Fal session persistence", () => {
  it("migrates both legacy couplet IDs to the corresponding full ghazals", () => {
    const migrated = migrateFalSession({ poemId: "fal-wine-and-love", previousId: "fal-yusuf-hope" });
    expect(migrated).toEqual({ poemId: "ganjoor-2130", history: ["ganjoor-2384", "ganjoor-2130"] });
    expect(validateFalSession(migrated)).toBe(true);
    expect(migrateFalSession(migrated)).toBe(migrated);
  });

  it("requires valid, unique history ending with the current reading", () => {
    expect(validateFalSession({ poemId: "ganjoor-2130", history: ["ganjoor-2130"] })).toBe(true);
    for (const history of [
      [],
      ["ganjoor-2130", "ganjoor-2130"],
      ["unknown", "ganjoor-2130"],
      ["ganjoor-2130", "ganjoor-2131"],
    ]) {
      expect(validateFalSession({ poemId: "ganjoor-2130", history })).toBe(false);
    }
    expect(validateFalSession(migrateFalSession({ poemId: "unknown", previousId: null }))).toBe(false);
  });
});
