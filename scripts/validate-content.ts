/**
 * Validate every content collection and enforce collection size targets.
 * Run with: npm run validate:content
 */
import {
  charadePrompts,
  emojiRiddles,
  falDataset,
  falPoems,
  normalizeText,
  personaQuiz,
  personaQuestions,
  personas,
  poetryDataset,
  poetryPairs,
  riddles,
  trivia,
  wordPrompts,
} from "../packages/content/src/index.ts";

const failures: string[] = [];
const check = (condition: boolean, message: string) => {
  if (!condition) failures.push(message);
};

type Named = { id: string };
const unique = (name: string, items: readonly Named[]) => {
  const ids = items.map((item) => item.id);
  check(new Set(ids).size === ids.length, `${name}: duplicate IDs`);
};

unique("riddles", riddles);
unique("trivia", trivia);
unique("poetry", poetryPairs);
unique("words", wordPrompts);
unique("charades", charadePrompts);
unique("emoji", emojiRiddles);
unique("fal", falPoems);
unique("personas", personas);
unique("personaQuestions", personaQuestions);

const allIds = [
  ...riddles,
  ...trivia,
  ...poetryPairs,
  ...wordPrompts,
  ...charadePrompts,
  ...emojiRiddles,
  ...falPoems,
  ...personas,
  ...personaQuestions,
].map((item) => item.id);
check(new Set(allIds).size === allIds.length, "IDs must be unique across all collections");

const targets: [string, number, number][] = [
  ["riddles", riddles.length, 30],
  ["trivia", trivia.length, 40],
  ["poetry", poetryPairs.length, 20],
  ["word prompts", wordPrompts.length, 40],
  ["charades", charadePrompts.length, 40],
  ["emoji riddles", emojiRiddles.length, 20],
  ["fal poems", falPoems.length, 495],
  ["personas", personas.length, 6],
  ["persona questions", personaQuestions.length, 8],
];
for (const [name, actual, target] of targets) {
  check(actual >= target, `${name}: expected at least ${target}, found ${actual}`);
}

const localized: [string, { fa: string; en: string }[]][] = [
  ["riddles", riddles.map((item) => item.prompt)],
  ["trivia", trivia.map((item) => item.prompt)],
  ["words", wordPrompts.map((item) => item.target)],
  ["charades", charadePrompts.map((item) => item.prompt)],
  ["emoji", emojiRiddles.map((item) => item.prompt)],
];
for (const [name, values] of localized) {
  for (const value of values) {
    check(value.fa.trim().length > 0 && value.en.trim().length > 0, `${name}: empty translation`);
  }
}

const duplicatePrompts: [string, string[]][] = [
  ["riddles", riddles.map((item) => item.prompt.fa)],
  ["trivia", trivia.map((item) => item.prompt.fa)],
  ["words", wordPrompts.map((item) => item.target.fa)],
  ["charades", charadePrompts.map((item) => item.prompt.fa)],
  ["emoji", emojiRiddles.map((item) => item.prompt.fa)],
  ["persona", personaQuestions.map((item) => item.prompt.fa)],
];
for (const [name, values] of duplicatePrompts) {
  const normalized = values.map(normalizeText);
  check(new Set(normalized).size === normalized.length, `${name}: duplicate prompts`);
}

for (const item of [...riddles, ...trivia, ...emojiRiddles]) {
  check(
    item.options.some((option) => option.id === item.answerOptionId),
    `${item.id}: answer key does not match an option`,
  );
  check(
    new Set(item.options.map((option) => option.id)).size === item.options.length,
    `${item.id}: duplicate option IDs`,
  );
}

for (const pair of poetryDataset.pairs) {
  check(pair.authentic.poet === "Hafez", `${pair.id}: authentic poet must be Hafez`);
  check(pair.authentic.sourceReference.length > 0, `${pair.id}: missing source reference`);
  check(pair.authentic.reuseNotes.length > 0, `${pair.id}: missing reuse notes`);
  check(pair.generated.modelId.length > 0, `${pair.id}: missing model id`);
  check(
    normalizeText(pair.authentic.text) !== normalizeText(pair.generated.text),
    `${pair.id}: generated text copies the authentic text`,
  );
  // Draft placeholders must not be promoted to verified identifiers.
  if (!pair.contentVersion.includes("draft")) {
    check(
      !pair.generated.modelId.toLowerCase().includes("draft"),
      `${pair.id}: verified content still has draft model id`,
    );
  }
}

check(falPoems.length === 495, "Fal must contain all 495 ghazals from the pinned index");
for (const [index, poem] of falDataset.poems.entries()) {
  check(poem.ghazalNumber === index + 1, `${poem.id}: missing or out-of-order ghazal`);
  check(poem.sourceTitle.length > 0 && poem.sourceReference.length > 0, `${poem.id}: missing source`);
  check(poem.reuseNotes.length > 0, `${poem.id}: missing reuse notes`);
  check(poem.text.split("\n").length >= 2, `${poem.id}: poem must keep line breaks`);
}

const personaIds = new Set(personas.map((persona) => persona.id));
for (const question of personaQuiz.questions) {
  for (const option of question.options) {
    check(
      Object.keys(option.weights).length > 0,
      `${question.id}/${option.id}: option needs at least one weight`,
    );
    for (const [personaId, weight] of Object.entries(option.weights)) {
      check(personaIds.has(personaId as typeof personas[number]["id"]), `${question.id}: unknown persona ${personaId}`);
      check(Number.isInteger(weight) && weight >= 0 && weight <= 10, `${question.id}: invalid weight`);
    }
  }
}

if (failures.length > 0) {
  console.error(`Content validation failed with ${failures.length} problem(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Content validation passed:");
console.log(
  JSON.stringify(
    {
      riddles: riddles.length,
      trivia: trivia.length,
      poetryPairs: poetryPairs.length,
      wordPrompts: wordPrompts.length,
      charadePrompts: charadePrompts.length,
      emojiRiddles: emojiRiddles.length,
      falPoems: falPoems.length,
      personas: personas.length,
      personaQuestions: personaQuestions.length,
      contentVersion: riddles[0]?.contentVersion,
    },
    null,
    2,
  ),
);
