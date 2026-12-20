import { describe, expect, it } from "vitest";
import {
  choiceRecordUnionSchema,
  falDatasetSchema,
  personaQuizSchema,
  poetryDatasetSchema,
} from "./schemas";

const validRiddle = {
  id: "riddle-1",
  kind: "riddle" as const,
  prompt: { fa: "چیست آن؟", en: "What is it?" },
  options: [
    { id: "a", text: { fa: "انار", en: "Pomegranate" } },
    { id: "b", text: { fa: "هندوانه", en: "Watermelon" } },
  ],
  answerOptionId: "a",
  explanation: { fa: "پاسخ درست انار است.", en: "The correct answer is pomegranate." },
  contentVersion: "1.0.0",
};

const validPair = {
  id: "pair-1",
  theme: "night",
  authentic: {
    text: "سینه مالامال درد است ای دریغا مرهمی",
    poet: "Hafez" as const,
    sourceTitle: "Divan-e Hafez",
    sourceReference: "Ghazal 470",
    reuseNotes: "Public domain poem; edition pending verification.",
  },
  generated: {
    text: "دل پر از اندوه شب‌ها، در هوای یک سحر",
    modelId: "offline-fixture",
    generatedAt: "2026-12-01T00:00:00.000Z",
    promptVersion: "v1",
  },
  explanationFa: "توضیح نمونه.",
  explanationEn: "Sample explanation.",
  contentVersion: "1.0.0",
};

describe("choice record schema", () => {
  it("accepts a valid riddle", () => {
    expect(choiceRecordUnionSchema.safeParse(validRiddle).success).toBe(true);
  });

  it("rejects duplicate option IDs", () => {
    const bad = {
      ...validRiddle,
      options: [
        { id: "a", text: { fa: "انار", en: "Pomegranate" } },
        { id: "a", text: { fa: "هندوانه", en: "Watermelon" } },
      ],
    };
    expect(choiceRecordUnionSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects an answer key that matches no option", () => {
    expect(
      choiceRecordUnionSchema.safeParse({ ...validRiddle, answerOptionId: "z" }).success,
    ).toBe(false);
  });

  it("rejects empty translations", () => {
    const bad = {
      ...validRiddle,
      prompt: { fa: "  ", en: "What is it?" },
    };
    expect(choiceRecordUnionSchema.safeParse(bad).success).toBe(false);
  });
});

describe("poetry dataset schema", () => {
  it("accepts a valid dataset", () => {
    expect(
      poetryDatasetSchema.safeParse({ contentVersion: "1.0.0", pairs: [validPair] }).success,
    ).toBe(true);
  });

  it("rejects missing provenance", () => {
    const badPair = {
      ...validPair,
      authentic: { ...validPair.authentic, reuseNotes: "" },
    };
    expect(
      poetryDatasetSchema.safeParse({ contentVersion: "1.0.0", pairs: [badPair] }).success,
    ).toBe(false);
  });

  it("rejects duplicate pair IDs", () => {
    expect(
      poetryDatasetSchema.safeParse({
        contentVersion: "1.0.0",
        pairs: [validPair, validPair],
      }).success,
    ).toBe(false);
  });
});

describe("fal dataset schema", () => {
  const validPoem = {
    id: "fal-1",
    poet: "Hafez" as const,
    text: "الا یا ایها الساقی ادر کاسا و ناولها",
    sourceTitle: "Divan-e Hafez",
    sourceReference: "Ghazal 1",
    reuseNotes: "Public domain poem; edition pending verification.",
    interpretationFa: "خوانشی بازتابی.",
    interpretationEn: "A reflective reading.",
    contentVersion: "1.0.0",
  };

  it("accepts a valid poem", () => {
    expect(
      falDatasetSchema.safeParse({ contentVersion: "1.0.0", poems: [validPoem] }).success,
    ).toBe(true);
  });

  it("rejects an empty poem text", () => {
    expect(
      falDatasetSchema.safeParse({
        contentVersion: "1.0.0",
        poems: [{ ...validPoem, text: "" }],
      }).success,
    ).toBe(false);
  });
});

describe("persona quiz schema", () => {
  const personaIds = [
    "midnight-philosopher",
    "pomegranate-professional",
    "family-tech-support",
    "yalda-storyteller",
    "night-owl",
    "watermelon-strategist",
  ] as const;

  it("rejects fewer than six questions", () => {
    const quiz = {
      contentVersion: "1.0.0",
      personas: personaIds.map((id) => ({
        id,
        title: { fa: "عنوان", en: "Title" },
        description: { fa: "توضیح", en: "Description" },
      })),
      questions: [
        {
          id: "q1",
          prompt: { fa: "سؤال", en: "Question" },
          options: [
            { id: "a", text: { fa: "الف", en: "A" }, weights: { "night-owl": 1 } },
            { id: "b", text: { fa: "ب", en: "B" }, weights: { "night-owl": 1 } },
          ],
        },
      ],
    };
    expect(personaQuizSchema.safeParse(quiz).success).toBe(false);
  });
});
