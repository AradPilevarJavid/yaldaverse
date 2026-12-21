import { falPoems, personaQuestions } from "@yaldaverse/content";

export type PersonaSessionState = {
  index: number;
  answers: Record<string, string>;
  finished: boolean;
};

export type FalSessionState = {
  poemId: string;
  previousId: string | null;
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

export function validateFalSession(value: unknown): value is FalSessionState {
  if (!isRecord(value)) return false;
  const { poemId, previousId } = value;
  if (typeof poemId !== "string" || !falPoems.some((poem) => poem.id === poemId)) return false;
  if (previousId !== null) {
    if (typeof previousId !== "string") return false;
    if (!falPoems.some((poem) => poem.id === previousId)) return false;
  }
  return true;
}
