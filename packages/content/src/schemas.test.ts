import { describe, expect, it } from "vitest";
import {
  choiceRecordUnionSchema,
  emojiRecordSchema,
  falDatasetSchema,
  personaQuizSchema,
  poetryDatasetSchema,
  wordPromptSchema,
} from "./schemas";
import { personaQuiz } from "./fixtures/persona";

const validRiddle = {
  id: "riddle-1",
  kind: "riddle" as const,
  difficulty: "easy" as const,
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

const personaIds = [
  "midnight-philosopher",
  "pomegranate-professional",
  "family-tech-support",
  "yalda-storyteller",
  "night-owl",
  "watermelon-strategist",
] as const;

const validPersona = (id: (typeof personaIds)[number]) => ({
  id,
  title: { fa: "عنوان", en: "Title" },
  description: { fa: "توضیح", en: "Description" },
  role: { fa: "نقش", en: "Role" },
  traits: [
    { fa: "ویژگی یک", en: "Trait one" },
    { fa: "ویژگی دو", en: "Trait two" },
    { fa: "ویژگی سه", en: "Trait three" },
  ],
  emblem: "🌙",
});

const validQuestion = (index: number) => ({
  id: `q${index}`,
  prompt: { fa: `سؤال شماره ${index}`, en: `Question number ${index}` },
  options: [
    { id: "a", text: { fa: "الف", en: "A" }, weights: { "night-owl": 3 } },
    { id: "b", text: { fa: "ب", en: "B" }, weights: { "midnight-philosopher": 2 } },
  ],
});

const validQuiz = (questionCount = 8) => ({
  contentVersion: "1.0.0",
  personas: personaIds.map(validPersona),
  questions: Array.from({ length: questionCount }, (_, index) => validQuestion(index + 1)),
});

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

  it("rejects duplicate option texts", () => {
    const bad = {
      ...validRiddle,
      options: [
        { id: "a", text: { fa: "انار", en: "Pomegranate" } },
        { id: "b", text: { fa: "انار", en: "Pomegranate" } },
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
    const bad = { ...validRiddle, prompt: { fa: "  ", en: "What is it?" } };
    expect(choiceRecordUnionSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects an emoji riddle without an emoji sequence", () => {
    expect(
      emojiRecordSchema.safeParse({ ...validRiddle, kind: "emoji" }).success,
    ).toBe(false);
    expect(
      emojiRecordSchema.safeParse({ ...validRiddle, kind: "emoji", emoji: "🍉" }).success,
    ).toBe(true);
  });

  it("rejects unsupported difficulty values", () => {
    expect(
      choiceRecordUnionSchema.safeParse({ ...validRiddle, difficulty: "impossible" }).success,
    ).toBe(false);
  });
});

describe("word prompt schema", () => {
  const validWord = {
    id: "word-1",
    kind: "word" as const,
    target: { fa: "انار", en: "Pomegranate" },
    forbidden: [
      { fa: "دانه", en: "Seed" },
      { fa: "سرخ", en: "Red" },
    ],
    difficulty: "easy" as const,
    contentVersion: "1.0.0",
  };

  it("accepts a valid word prompt", () => {
    expect(wordPromptSchema.safeParse(validWord).success).toBe(true);
  });

  it("rejects forbidden words that contain the target", () => {
    const bad = {
      ...validWord,
      forbidden: [
        { fa: "انار", en: "Pomegranate" },
        { fa: "سرخ", en: "Red" },
      ],
    };
    expect(wordPromptSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects too few forbidden words", () => {
    const bad = { ...validWord, forbidden: [{ fa: "دانه", en: "Seed" }] };
    expect(wordPromptSchema.safeParse(bad).success).toBe(false);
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

  it("rejects verified content that keeps a draft model id", () => {
    const badPair = {
      ...validPair,
      generated: { ...validPair.generated, modelId: "draft-llm-2026-12" },
    };
    expect(
      poetryDatasetSchema.safeParse({ contentVersion: "1.0.0", pairs: [badPair] }).success,
    ).toBe(false);
  });

  it("rejects identical authentic and generated texts", () => {
    const badPair = {
      ...validPair,
      generated: { ...validPair.generated, text: validPair.authentic.text },
    };
    expect(
      poetryDatasetSchema.safeParse({ contentVersion: "1.0.0", pairs: [badPair] }).success,
    ).toBe(false);
  });
});

describe("fal dataset schema", () => {
  const validPoem = {
    id: "ganjoor-2130",
    ganjoorId: 2130,
    ghazalNumber: 1,
    sourceUrl: "https://ganjoor.net/hafez/ghazal/sh1",
    interpretationStatus: "ai-generated-unreviewed",
    poet: "Hafez" as const,
    text: "الا یا ایها الساقی ادر کاسا و ناولها\nکه عشق آسان نمود اول ولی افتاد مشکل‌ها\nبه بوی نافه‌ای کاخر صبا زان طره بگشاید\nز تاب جعد مشکینش چه خون افتاد در دل‌ها",
    sourceTitle: "Divan-e Hafez",
    sourceReference: "Ghazal 1",
    reuseNotes: "Public domain poem; edition pending verification.",
    interpretationFa: "خوانشی بازتابی.",
    interpretationEn: "A reflective reading.",
    contentVersion: "1.0.0",
  };

  const provenance = {
    repository: "https://github.com/ganjoor/ganjoor-data",
    revision: "f912d73a1acbf646a8638fffe21c9bbc75806102",
    inputSha256: "d22474c921ceca533e639846334344687af40f85746e431347d540f0bc48d437",
    license: "CC-BY-NC-SA-4.0",
    attribution: "Ganjoor (گنجور)",
  };

  it("accepts a valid poem", () => {
    expect(
      falDatasetSchema.safeParse({ contentVersion: "1.0.0", provenance, poems: [validPoem] }).success,
    ).toBe(true);
  });

  it("rejects an empty poem text", () => {
    expect(
      falDatasetSchema.safeParse({
        contentVersion: "1.0.0",
        provenance,
        poems: [{ ...validPoem, text: "" }],
      }).success,
    ).toBe(false);
  });

  it("rejects incomplete couplets and mismatched Ganjoor identifiers", () => {
    for (const poem of [
      { ...validPoem, text: validPoem.text.split("\n").slice(0, 3).join("\n") },
      { ...validPoem, id: "ganjoor-999" },
      { ...validPoem, sourceUrl: "https://ganjoor.net/hafez/ghazal/sh2" },
      { ...validPoem, interpretationStatus: "reviewed" },
    ]) {
      expect(falDatasetSchema.safeParse({ contentVersion: "1.0.0", provenance, poems: [poem] }).success).toBe(false);
    }
  });

  it("rejects duplicate poem texts", () => {
    expect(
      falDatasetSchema.safeParse({
        contentVersion: "1.0.0",
        provenance,
        poems: [validPoem, { ...validPoem, id: "ganjoor-2131", ganjoorId: 2131, ghazalNumber: 2, sourceUrl: "https://ganjoor.net/hafez/ghazal/sh2" }],
      }).success,
    ).toBe(false);
  });
});

describe("persona quiz schema", () => {
  it("accepts a valid quiz with eight questions", () => {
    expect(personaQuizSchema.safeParse(validQuiz()).success).toBe(true);
  });

  it("rejects fewer than eight questions", () => {
    expect(personaQuizSchema.safeParse(validQuiz(7)).success).toBe(false);
  });

  it("rejects more than ten questions", () => {
    expect(personaQuizSchema.safeParse(validQuiz(11)).success).toBe(false);
  });

  it("rejects fewer than six personas", () => {
    const quiz = validQuiz();
    expect(
      personaQuizSchema.safeParse({ ...quiz, personas: quiz.personas.slice(1) }).success,
    ).toBe(false);
  });

  it("rejects invalid weights", () => {
    const quiz = validQuiz();
    quiz.questions[0]!.options[0]!.weights = { "night-owl": -1 };
    expect(personaQuizSchema.safeParse(quiz).success).toBe(false);
  });

  it("rejects an option with all-zero weights", () => {
    const quiz = validQuiz();
    quiz.questions[0]!.options[0]!.weights = { "night-owl": 0 };
    expect(personaQuizSchema.safeParse(quiz).success).toBe(false);
  });

  it("validates the shipped persona quiz", () => {
    expect(personaQuizSchema.safeParse(personaQuiz).success).toBe(true);
  });
});
