export const POETRY_CONTENT_VERSION = "1.0.0-draft";
const GENERATED_AT = "2026-12-20T00:00:00.000Z";

export const DRAFT_REUSE_NOTES =
  "Poem by Hafez (14th century), public domain. Draft fixture: digital edition, ghazal number and reuse terms must be verified before public launch.";

export const DRAFT_MODEL_ID = "draft-llm-2026-12";
export const DRAFT_PROMPT_VERSION = "draft-v2";

export type PairSeed = {
  id: string;
  theme: string;
  authentic: string;
  generated: string;
  explanationFa: string;
  explanationEn: string;
};

export function buildPair(seed: PairSeed) {
  const firstLine = seed.authentic.split("\n")[0] ?? seed.authentic;
  return {
    id: seed.id,
    theme: seed.theme,
    authentic: {
      text: seed.authentic,
      poet: "Hafez" as const,
      sourceTitle: "دیوان حافظ",
      sourceReference: `غزل با مطلع: ${firstLine}`,
      reuseNotes: DRAFT_REUSE_NOTES,
    },
    generated: {
      text: seed.generated,
      modelId: DRAFT_MODEL_ID,
      generatedAt: GENERATED_AT,
      promptVersion: DRAFT_PROMPT_VERSION,
    },
    explanationFa: seed.explanationFa,
    explanationEn: seed.explanationEn,
    contentVersion: POETRY_CONTENT_VERSION,
  };
}
