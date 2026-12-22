import { falPoems, personaQuestions } from "@yaldaverse/content";

export type PersonaSessionState = {
  index: number;
  answers: Record<string, string>;
  finished: boolean;
};

export type FalSessionState = {
  poemId: string;
  history: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validatePersonaSession(value: unknown): value is PersonaSessionState {
  if (!isRecord(value)) return false;
  const { index, answers, finished } = value;
  if (typeof index !== "number" || !Number.isInteger(index)) return false;
  if (index < 0 || index >= personaQuestions.length) return false;
  if (typeof finished !== "boolean") return false;
  if (!isRecord(answers)) return false;
  const questionIds = new Set(personaQuestions.map((question) => question.id));
  for (const [questionId, answerId] of Object.entries(answers)) {
    if (!questionIds.has(questionId)) return false;
    const question = personaQuestions.find((item) => item.id === questionId);
    if (!question || typeof answerId !== "string") return false;
    if (!question.options.some((option) => option.id === answerId)) return false;
  }
  if (finished) {
    if (Object.keys(answers).length !== personaQuestions.length) return false;
    if (index !== personaQuestions.length - 1) return false;
  }
  return true;
}

const falIds = new Set(falPoems.map((poem) => poem.id));

const legacyFalIds: Record<string, string> = {
  "fal-wine-and-love": "ganjoor-2130",
  "fal-yusuf-hope": "ganjoor-2384",
  "fal-angels-tavern": "ganjoor-2313",
  "fal-loneliness": "ganjoor-2599",
  "fal-right-path": "ganjoor-2131",
  "fal-renewal": "ganjoor-2503",
  "fal-seeking-within": "ganjoor-2272",
  "fal-friends": "ganjoor-2498",
  "fal-veil": "ganjoor-2471",
  "fal-night-bloom": "ganjoor-2259",
  "fal-sweet-complaint": "ganjoor-2223",
  "fal-prayer-distracted": "ganjoor-2302",
  "fal-heart-in-hands": "ganjoor-2134",
  "fal-shiraz": "ganjoor-2408",
  "fal-origin-of-love": "ganjoor-2281",
};

export function migrateFalSession(value: unknown): unknown {
  if (!isRecord(value) || "history" in value) return value;
  const { poemId, previousId } = value;
  if (typeof poemId !== "string" || !Object.hasOwn(legacyFalIds, poemId)) return value;
  const current = legacyFalIds[poemId]!;
  const previous = typeof previousId === "string" && Object.hasOwn(legacyFalIds, previousId)
    ? legacyFalIds[previousId] : undefined;
  return { poemId: current, history: previous && previous !== current ? [previous, current] : [current] };
}

export function validateFalSession(value: unknown): value is FalSessionState {
  if (!isRecord(value)) return false;
  const { poemId, history } = value;
  return typeof poemId === "string" && falIds.has(poemId) &&
    Array.isArray(history) && history.length <= falIds.size &&
    history.every((id) => typeof id === "string" && falIds.has(id)) &&
    new Set(history).size === history.length && history.at(-1) === poemId;
}
