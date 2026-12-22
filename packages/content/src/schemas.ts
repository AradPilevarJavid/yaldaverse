import { z } from "zod";

export const localizedTextSchema = z.object({
  fa: z.string().trim().min(1),
  en: z.string().trim().min(1),
});

export const contentVersionSchema = z.string().trim().min(1);
export const difficultySchema = z.enum(["easy", "medium", "hard"]);

const optionSchema = z.object({
  id: z.string().trim().min(1),
  text: localizedTextSchema,
});

function uniqueOptionIds(options: { id: string }[]): boolean {
  return new Set(options.map((option) => option.id)).size === options.length;
}

function choiceRecordSchema<Kind extends "riddle" | "trivia" | "emoji">(kind: Kind) {
  return z
    .object({
      id: z.string().trim().min(1),
      kind: z.literal(kind),
      prompt: localizedTextSchema,
      options: z.array(optionSchema).min(2),
      answerOptionId: z.string().trim().min(1),
      explanation: localizedTextSchema,
      difficulty: difficultySchema,
      emoji: z.string().trim().min(1).optional(),
      contentVersion: contentVersionSchema,
    })
    .superRefine((record, ctx) => {
      if (!uniqueOptionIds(record.options)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: "Option IDs must be unique.",
        });
      }
      if (!record.options.some((option) => option.id === record.answerOptionId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["answerOptionId"],
          message: "answerOptionId must match one of the options.",
        });
      }
      const faTexts = record.options.map((option) => normalizeText(option.text.fa));
      if (new Set(faTexts).size !== faTexts.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: "Option texts must be distinct.",
        });
      }
      if (kind === "emoji" && !record.emoji) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["emoji"],
          message: "Emoji riddles need an emoji sequence.",
        });
      }
    });
}

export const riddleRecordSchema = choiceRecordSchema("riddle");
export const triviaRecordSchema = choiceRecordSchema("trivia");
export const emojiRecordSchema = choiceRecordSchema("emoji");
export const choiceRecordUnionSchema = z.union([
  choiceRecordSchema("riddle"),
  choiceRecordSchema("trivia"),
]);

export const wordPromptSchema = z
  .object({
    id: z.string().trim().min(1),
    kind: z.literal("word"),
    target: localizedTextSchema,
    forbidden: z.array(localizedTextSchema).min(2).max(8),
    difficulty: difficultySchema,
    contentVersion: contentVersionSchema,
  })
  .superRefine((prompt, ctx) => {
    const targetFa = normalizeText(prompt.target.fa);
    for (const forbidden of prompt.forbidden) {
      if (normalizeText(forbidden.fa).includes(targetFa) || targetFa.includes(normalizeText(forbidden.fa))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["forbidden"],
          message: "Forbidden words must not contain the target word.",
        });
      }
    }
  });

export const charadePromptSchema = z.object({
  id: z.string().trim().min(1),
  kind: z.literal("charades"),
  prompt: localizedTextSchema,
  difficulty: difficultySchema,
  contentVersion: contentVersionSchema,
});

export const promptRecordUnionSchema = z.union([wordPromptSchema, charadePromptSchema]);

export const poetryPairSchema = z
  .object({
    id: z.string().trim().min(1),
    theme: z.string().trim().min(1),
    authentic: z.object({
      text: z.string().trim().min(1),
      poet: z.literal("Hafez"),
      sourceTitle: z.string().trim().min(1),
      sourceReference: z.string().trim().min(1),
      reuseNotes: z.string().trim().min(1),
    }),
    generated: z.object({
      text: z.string().trim().min(1),
      modelId: z.string().trim().min(1),
      generatedAt: z.string().datetime(),
      promptVersion: z.string().trim().min(1),
    }),
    explanationFa: z.string().trim().min(1),
    explanationEn: z.string().trim().min(1),
    contentVersion: contentVersionSchema,
  })
  .superRefine((pair, ctx) => {
    if (normalizeText(pair.authentic.text) === normalizeText(pair.generated.text)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["generated", "text"],
        message: "Generated excerpt must differ from the authentic excerpt.",
      });
    }
    // Draft fixtures must keep clear draft provenance. Verified content must not
    // keep placeholder draft identifiers.
    const isDraft = pair.contentVersion.includes("draft");
    if (!isDraft && pair.generated.modelId.toLowerCase().includes("draft")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["generated", "modelId"],
        message: "Verified content must record a real model identifier.",
      });
    }
  });

export const poetryDatasetSchema = z
  .object({
    contentVersion: contentVersionSchema,
    pairs: z.array(poetryPairSchema).min(1),
  })
  .superRefine((dataset, ctx) => {
    const ids = dataset.pairs.map((pair) => pair.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pairs"],
        message: "Pair IDs must be unique.",
      });
    }
    const authenticTexts = dataset.pairs.map((pair) => normalizeText(pair.authentic.text));
    if (new Set(authenticTexts).size !== authenticTexts.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pairs"],
        message: "Authentic excerpts must be unique.",
      });
    }
    const generatedTexts = dataset.pairs.map((pair) => normalizeText(pair.generated.text));
    if (new Set(generatedTexts).size !== generatedTexts.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pairs"],
        message: "Generated excerpts must be unique.",
      });
    }
  });

export const falPoemSchema = z.object({
  id: z.string().regex(/^ganjoor-\d+$/),
  ganjoorId: z.number().int().positive(),
  ghazalNumber: z.number().int().positive(),
  poet: z.literal("Hafez"),
  text: z.string().min(1).refine((text) => {
    const lines = text.split("\n");
    return lines.length >= 4 && lines.length % 2 === 0 && lines.every((line) => line.trim().length > 0);
  }, "A ghazal must contain complete couplets."),
  sourceTitle: z.string().trim().min(1),
  sourceReference: z.string().trim().min(1),
  sourceUrl: z.string().url(),
  reuseNotes: z.string().trim().min(1),
  interpretationFa: z.string().trim().min(1),
  interpretationEn: z.string().trim().min(1),
  interpretationStatus: z.literal("ai-generated-unreviewed"),
  contentVersion: contentVersionSchema,
}).refine((poem) => poem.id === `ganjoor-${poem.ganjoorId}` &&
  poem.sourceUrl === `https://ganjoor.net/hafez/ghazal/sh${poem.ghazalNumber}`, "Invalid Ganjoor identity or source URL.");

export const falDatasetSchema = z
  .object({
    contentVersion: contentVersionSchema,
    provenance: z.object({
      repository: z.literal("https://github.com/ganjoor/ganjoor-data"),
      revision: z.string().regex(/^[a-f0-9]{40}$/),
      inputSha256: z.string().regex(/^[a-f0-9]{64}$/),
      license: z.literal("CC-BY-NC-SA-4.0"),
      attribution: z.literal("Ganjoor (گنجور)"),
    }),
    poems: z.array(falPoemSchema).min(1),
  })
  .superRefine((dataset, ctx) => {
    const poems = dataset.poems;
    for (const [name, values] of [
      ["IDs", poems.map((poem) => poem.id)],
      ["numbers", poems.map((poem) => poem.ghazalNumber)],
      ["texts", poems.map((poem) => normalizeText(poem.text))],
    ] as const) {
      if (new Set<string | number>(values).size !== values.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["poems"], message: `Poem ${name} must be unique.` });
      }
    }
  });

export const personaIdSchema = z.enum([
  "midnight-philosopher",
  "pomegranate-professional",
  "family-tech-support",
  "yalda-storyteller",
  "night-owl",
  "watermelon-strategist",
]);

export const personaSchema = z.object({
  id: personaIdSchema,
  title: localizedTextSchema,
  description: localizedTextSchema,
  role: localizedTextSchema,
  traits: z.array(localizedTextSchema).min(3).max(5),
  emblem: z.string().trim().min(1).max(8),
});

export const personaQuestionSchema = z
  .object({
    id: z.string().trim().min(1),
    prompt: localizedTextSchema,
    options: z
      .array(
        z.object({
          id: z.string().trim().min(1),
          text: localizedTextSchema,
          weights: z.record(personaIdSchema, z.number().int().min(0).max(10)),
        }),
      )
      .min(2)
      .max(5),
  })
  .superRefine((question, ctx) => {
    if (!uniqueOptionIds(question.options)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Option IDs must be unique.",
      });
    }
    for (const option of question.options) {
      const entries = Object.values(option.weights);
      if (entries.length === 0 || entries.every((weight) => weight === 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: "Every option needs at least one positive weight.",
        });
      }
    }
  });

export const personaQuizSchema = z
  .object({
    contentVersion: contentVersionSchema,
    personas: z.array(personaSchema).length(6),
    questions: z.array(personaQuestionSchema).min(8).max(10),
  })
  .superRefine((quiz, ctx) => {
    const personaIds = quiz.personas.map((persona) => persona.id);
    if (new Set(personaIds).size !== personaIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["personas"],
        message: "Persona IDs must be unique.",
      });
    }
    const questionIds = quiz.questions.map((question) => question.id);
    if (new Set(questionIds).size !== questionIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["questions"],
        message: "Question IDs must be unique.",
      });
    }
    const prompts = quiz.questions.map((question) => normalizeText(question.prompt.fa));
    if (new Set(prompts).size !== prompts.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["questions"],
        message: "Question prompts must be unique.",
      });
    }
  });

/** Normalize Persian/Arabic characters and spacing for duplicate detection. */
export function normalizeText(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/ۀ/g, "ه")
    .replace(/[\u200c\u200f\u200e]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}
