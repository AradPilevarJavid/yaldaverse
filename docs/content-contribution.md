# Content contribution

Content lives in `packages/content/src/fixtures/`. Collections use TypeScript fixtures or versioned JSON parsed by Zod schemas from `packages/content/src/schemas.ts` at import time, so invalid content fails fast.

## Rules for every entry

- Unique, stable ID (`kebab-case`, no spaces).
- Complete Persian (`fa`) and English (`en`) text. No empty strings.
- A `contentVersion`. Draft content must include `draft` (for example `1.0.0-draft`). Do not promote draft content to a release version without documented review.
- Difficulty (`easy`, `medium`, `hard`) where the schema asks for it.
- Choice items: at least two distinct options, unique option IDs, unique option text after normalization, and an `answerOptionId` that matches one option.
- Word prompts: 2–8 forbidden words. No forbidden word may contain the target word or be contained by it.
- Explanations in both languages.

## Poetry and Fal provenance

Every poetry pair needs:

- `authentic` / poem fields: `poet`, `sourceTitle`, `sourceReference`, `reuseNotes`.
- Generated side: `modelId`, `generatedAt` (ISO 8601), `promptVersion`.
- A short explanation in Persian and English.

Do not invent a model ID, edition, or review claim. If you generated an excerpt, record the actual model and date you used. If you do not have reliable model metadata, keep the draft placeholder and mark the item clearly.

Fal uses a versioned import of the complete Ganjoor ghazal collection. See [Fal provenance and reproducible import](fal-hafez.md) for the pinned source, licensing, schema, and interpretation review status.

Potentially copying authentic lines is checked automatically, but a human must still review each pair for quality and comparability.

## Duplicate detection

`normalizeText` in `schemas.ts` normalizes Persian/Arabic characters, half-spaces, diacritics, and punctuation. Tests reject duplicate IDs and duplicate normalized prompts within each collection.

## Adding an item

1. Edit the relevant fixture file. Use the existing entry format.
2. Run `npm run validate:content`.
3. Run `npm test`.
4. Update `docs/content-review.md` if collection sizes or provenance change.
5. Open a pull request that states what you wrote or verified, and what still needs review.

## Adding a new game category

1. Add the kind to `ChoiceKind` or `PromptKind` in `packages/shared`.
2. Add a schema and fixture with tests.
3. Convert items into `EngineRound` entries in `packages/game-engine/src/rounds.ts`.
4. Add UI copy in both `packages/i18n/src/fa.ts` and `en.ts` (key parity is tested).
5. Add engine tests for scoring, validation, and round building.
