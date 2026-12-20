import { describe, expect, it } from "vitest";
import { dictionaries, fa, en } from "./index";

function leafKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) {
    return [prefix];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    leafKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

function leaves(value: unknown, prefix = ""): [string, string][] {
  if (typeof value === "string") {
    return [[prefix, value]];
  }
  if (typeof value !== "object" || value === null) {
    return [];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    leaves(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("dictionaries", () => {
  it("have the same keys in Persian and English", () => {
    expect(leafKeys(fa).sort()).toEqual(leafKeys(en).sort());
  });

  it("have no empty strings", () => {
    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      for (const [key, value] of leaves(dictionary)) {
        expect(value.trim(), `${locale}:${key}`).not.toBe("");
      }
    }
  });
});
