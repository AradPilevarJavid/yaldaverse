import { z } from "zod";

export const localizedTextSchema = z.object({
  fa: z.string().trim().min(1),
  en: z.string().trim().min(1),
});

export const contentVersionSchema = z.string().trim().min(1);

const optionSchema = z.object({
  id: z.string().trim().min(1),
  text: localizedTextSchema,
});

function uniqueOptionIds(options: { id: string }[]): boolean {
  return new Set(options.map((option) => option.id)).size === options.length;
}

function choiceRecordSchema<Kind extends "riddle" | "trivia">(kind: Kind) {
  return z
    .object({
      id: z.string().trim().min(1),
      kind: z.literal(kind),
      prompt: localizedTextSchema,
      options: z.array(optionSchema).min(2),
      answerOptionId: z.string().trim().min(1),
      explanation: localizedTextSchema.optional(),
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
    });
}

export const riddleRecordSchema = choiceRecordSchema("riddle");
export const triviaRecordSchema = choiceRecordSchema("trivia");
export const choiceRecordUnionSchema = z.union([
  choiceRecordSchema("riddle"),
  choiceRecordSchema("trivia"),
]);

export const poetryPairSchema = z.object({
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
  explanationFa: z.string().trim().min(1).optional(),
  explanationEn: z.string().trim().min(1).optional(),
  contentVersion: contentVersionSchema,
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
  });

export const falPoemSchema = z.object({
  id: z.string().trim().min(1),
  poet: z.literal("Hafez"),
  text: z.string().trim().min(1),
  sourceTitle: z.string().trim().min(1),
  sourceReference: z.string().trim().min(1),
  reuseNotes: z.string().trim().min(1),
  interpretationFa: z.string().trim().min(1),
  interpretationEn: z.string().trim().min(1),
  contentVersion: contentVersionSchema,
});

export const falDatasetSchema = z
  .object({
    contentVersion: contentVersionSchema,
    poems: z.array(falPoemSchema).min(1),
  })
  .superRefine((dataset, ctx) => {
    const ids = dataset.poems.map((poem) => poem.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["poems"],
        message: "Poem IDs must be unique.",
      });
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
});

export const personaQuestionSchema = z.object({
  id: z.string().trim().min(1),
  prompt: localizedTextSchema,
  options: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        text: localizedTextSchema,
        weights: z.record(personaIdSchema, z.number().int().min(0)),
      }),
    )
    .min(2),
});

export const personaQuizSchema = z
  .object({
    contentVersion: contentVersionSchema,
    personas: z.array(personaSchema),
    questions: z.array(personaQuestionSchema).min(6).max(10),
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
  });
