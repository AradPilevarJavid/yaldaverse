# Content Review Status (M1 draft fixtures)

All fixtures in `packages/content/src/fixtures/` use version `1.0.0-draft`. They pass the
content schemas and engine tests, but they are **draft launch content** and need human
review before v0.1.0, as required by README section 3.2 and section 10.

## Persian Riddles and Yalda Trivia

- Original questions written for Yaldaverse.
- Reviewers should check Persian wording, factual accuracy, and cultural framing
  (especially the Mithra-root question).

## Hafez or AI? poetry pairs

- Authentic excerpts are famous opening couplets of Hafez (14th century, public domain).
- `sourceReference` uses the ghazal opening line instead of a ghazal number. A reviewer must
  add the verified edition (publisher, year, page or ghazal number) and reuse terms.
- AI excerpts are model-style drafts recorded as `modelId: "draft-llm-2026-12"`,
  `promptVersion: "draft-v1"`, generated `2026-12-20`. A human reviewer must check each
  excerpt for quality, comparability, and accidental copying of Hafez lines.
- Explanations are draft observations about structure and imagery, not research claims.

## Not yet included (M2)

- Fal-e Hafez poems and curated reflective readings.
- Persona quiz questions, persona descriptions, and illustrations.
- Bundled fonts and artwork.
