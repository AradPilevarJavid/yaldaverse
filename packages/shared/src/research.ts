/**
 * Isolated, disabled-by-default research foundation for the Persian poetry
 * human-vs-AI evaluation.
 *
 * No code path in the web or server applications collects research records.
 * Public collection stays disabled until the maintainer approves documented
 * consent, retention, and deletion procedures. The functions here are pure
 * and used only by unit tests and the synthetic admin dashboard.
 */

export const RESEARCH_ENABLED = false as const;
export const RESEARCH_DATASET_VERSION = "synthetic-0.1" as const;
export const SYNTHETIC_LABEL = "SYNTHETIC DATA — not real research records" as const;

export type PresentationOrder = "authentic-first" | "generated-first";
export type ResearchSelection = "authentic" | "generated";
export type Familiarity = "low" | "medium" | "high";

/** Fields that may be stored for a consented research record. */
export type ResearchRecord = {
  pairId: string;
  datasetVersion: string;
  presentationOrder: PresentationOrder;
  selected: ResearchSelection;
  correct: boolean;
  modelId?: string;
  familiarity?: Familiarity;
  /** Random, anonymous participation identifier. Never a name or device ID. */
  participantId?: string;
  synthetic?: boolean;
};

const PAIR_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MODEL_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
const PARTICIPANT_ID = /^[a-z0-9-]{8,64}$/;
const DATASET_VERSION = /^[a-z0-9][a-z0-9._-]{0,31}$/i;
const ORDERS: readonly PresentationOrder[] = ["authentic-first", "generated-first"];
const SELECTIONS: readonly ResearchSelection[] = ["authentic", "generated"];
const FAMILIARITIES: readonly Familiarity[] = ["low", "medium", "high"];
const ALLOWED_KEYS = new Set([
  "pairId",
  "datasetVersion",
  "presentationOrder",
  "selected",
  "correct",
  "modelId",
  "familiarity",
  "participantId",
  "synthetic",
]);

/**
 * Validate and strip a raw record at the trust boundary. Unknown keys are
 * dropped so free-text personal data cannot be stored by accident.
 */
export function sanitizeResearchRecord(input: unknown): ResearchRecord | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) return null;
  }
  const { pairId, datasetVersion, presentationOrder, selected, correct } = raw;
  if (typeof pairId !== "string" || !PAIR_ID.test(pairId)) return null;
  if (typeof datasetVersion !== "string" || !DATASET_VERSION.test(datasetVersion)) return null;
  if (!ORDERS.includes(presentationOrder as PresentationOrder)) return null;
  if (!SELECTIONS.includes(selected as ResearchSelection)) return null;
  if (typeof correct !== "boolean") return null;
  if (correct !== (selected === "authentic")) return null;

  const record: ResearchRecord = {
    pairId,
    datasetVersion,
    presentationOrder: presentationOrder as PresentationOrder,
    selected: selected as ResearchSelection,
    correct,
  };
  if (raw.modelId !== undefined) {
    if (typeof raw.modelId !== "string" || !MODEL_ID.test(raw.modelId)) return null;
    record.modelId = raw.modelId;
  }
  if (raw.familiarity !== undefined) {
    if (!FAMILIARITIES.includes(raw.familiarity as Familiarity)) return null;
    record.familiarity = raw.familiarity as Familiarity;
  }
  if (raw.participantId !== undefined) {
    if (typeof raw.participantId !== "string" || !PARTICIPANT_ID.test(raw.participantId)) return null;
    record.participantId = raw.participantId;
  }
  if (raw.synthetic !== undefined) {
    if (typeof raw.synthetic !== "boolean") return null;
    record.synthetic = raw.synthetic;
  }
  return record;
}

export type Interval = { estimate: number; low: number; high: number; n: number };

/** Wilson score interval for a binomial proportion at 95% confidence. */
export function wilsonInterval(successes: number, total: number, z = 1.959963984540054): Interval {
  if (total <= 0) return { estimate: 0, low: 0, high: 1, n: 0 };
  const p = successes / total;
  const denominator = 1 + (z * z) / total;
  const center = p + (z * z) / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total));
  return {
    estimate: p,
    low: Math.max(0, (center - margin) / denominator),
    high: Math.min(1, (center + margin) / denominator),
    n: total,
  };
}

type Group = { judgments: number; correct: number; accuracy: Interval };

function group(records: ResearchRecord[]): Group {
  const correct = records.filter((record) => record.correct).length;
  return { judgments: records.length, correct, accuracy: wilsonInterval(correct, records.length) };
}

export type ResearchSummary = {
  syntheticOnly: boolean;
  judgments: number;
  uniqueParticipants: number;
  overall: Interval;
  perPair: Record<string, Group>;
  perModel: Record<string, Group>;
  perFamiliarity: Record<string, Group>;
  perDatasetVersion: Record<string, Group>;
};

export function summarizeResearch(records: readonly ResearchRecord[]): ResearchSummary {
  const valid = records.map(sanitizeResearchRecord).filter((record): record is ResearchRecord => record !== null);
  const correct = valid.filter((record) => record.correct).length;
  const participants = new Set(
    valid.map((record) => record.participantId).filter((value): value is string => Boolean(value)),
  );

  const by = (key: (record: ResearchRecord) => string | undefined): Record<string, Group> => {
    const buckets = new Map<string, ResearchRecord[]>();
    for (const record of valid) {
      const value = key(record);
      if (!value) continue;
      const list = buckets.get(value) ?? [];
      list.push(record);
      buckets.set(value, list);
    }
    const result: Record<string, Group> = {};
    for (const [bucket, list] of buckets) result[bucket] = group(list);
    return result;
  };

  return {
    syntheticOnly: valid.every((record) => record.synthetic === true),
    judgments: valid.length,
    uniqueParticipants: participants.size,
    overall: wilsonInterval(correct, valid.length),
    perPair: by((record) => record.pairId),
    perModel: by((record) => record.modelId),
    perFamiliarity: by((record) => record.familiarity),
    perDatasetVersion: by((record) => record.datasetVersion),
  };
}

/** Deterministic synthetic dataset used only to exercise the dashboard. */
export function syntheticResearchRecords(): ResearchRecord[] {
  const pairs = [
    { id: "pair-wine", model: "synthetic-model-a" },
    { id: "pair-night", model: "synthetic-model-a" },
    { id: "pair-beloved", model: "synthetic-model-b" },
    { id: "pair-garden", model: "synthetic-model-b" },
  ];
  const familiarities: Familiarity[] = ["low", "medium", "high"];
  const records: ResearchRecord[] = [];
  let state = 20261221;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  for (let participant = 0; participant < 24; participant += 1) {
    const familiarity = familiarities[participant % familiarities.length]!;
    const participantId = `synthetic-${String(participant + 1).padStart(4, "0")}`;
    for (const pair of pairs) {
      const order: PresentationOrder = next() > 0.5 ? "authentic-first" : "generated-first";
      // Poets are better at this synthetic task; that pattern is invented.
      const skill = familiarity === "high" ? 0.8 : familiarity === "medium" ? 0.6 : 0.45;
      const selected: ResearchSelection = next() < skill ? "authentic" : "generated";
      records.push({
        pairId: pair.id,
        datasetVersion: RESEARCH_DATASET_VERSION,
        presentationOrder: order,
        selected,
        correct: selected === "authentic",
        modelId: pair.model,
        familiarity,
        participantId,
        synthetic: true,
      });
    }
  }
  return records;
}
