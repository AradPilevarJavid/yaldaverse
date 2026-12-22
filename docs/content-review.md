# Content review status

Most fixtures in `packages/content/src/fixtures/` use version `1.0.0-draft`; Fal uses `2.0.0-draft`. They pass schema validation (`npm run validate:content`) and content tests, but they are **draft launch content** and need human review before a public launch.

## Current collection sizes

| Collection | Count | Target |
| --- | --- | --- |
| Persian riddles | 30 | 30 |
| Yalda trivia | 40 | 40 |
| Hafez or AI pairs | 20 | 20 |
| Guess the Word prompts | 41 | 40 |
| Charades prompts | 40 | 40 |
| Emoji riddles | 20 | 20 |
| Fal-e Hafez ghazals | 495 | 495 |
| Persona quiz questions | 8 | 8–10 |
| Personas | 6 | 6 |

## Persian riddles, trivia, word prompts, charades, emoji riddles

- Written in Persian and English for Yaldaverse.
- Reviewers should check Persian wording, punctuation, half-spaces, factual accuracy, and cultural framing.
- Every choice item has a correct answer key, an explanation, a difficulty, and a content version.
- Emoji riddles include emoji sequences and explanations in both languages.

## Hafez or AI poetry pairs

- **Authentic excerpts:** famous verses of Hafez (14th century, public domain). `sourceReference` currently uses the ghazal opening line. A reviewer must add a verified edition (publisher, year, page or ghazal number) and check reuse terms for the digital source.
- **Generated excerpts:** model-style drafts recorded as `modelId: "draft-llm-2026-12"`, `promptVersion: "draft-v1"`, generated `2026-12-20`. These placeholders are intentionally preserved and must not be promoted to a real model identifier without actual model records.
- A human reviewer must check every generated excerpt for quality, comparability, and accidental copying. A test checks that no generated line matches any authentic line after normalization; that test does not replace human review.
- Explanations are draft observations, not research claims.
- The schema rejects verified content (`contentVersion` without `draft`) that keeps a draft model ID.

## Fal-e Hafez

- All 495 ghazals from the pinned official Ganjoor index, with stable numeric IDs, source URLs, attribution, and CC BY-NC-SA 4.0 reuse terms.
- Persian and English AI-authored thematic reflections are explicitly marked unreviewed. Human literary review is pending.
- Complete hemistichs are displayed with `white-space: pre-line` and `dir="rtl" lang="fa"`.
- See [Fal provenance and reproducible import](fal-hafez.md).

## Persona quiz

- 8 humorous questions, 6 personas, integer weights. Every persona is reachable (tested).
- Persona names match the product brief. The quiz is labelled as entertainment, not a psychological assessment.
- Traits use an emoji emblem rather than a bespoke raster illustration. A reviewer may replace emblems with original illustrations before launch.

## Cultural page

- Written carefully to avoid unsupported historical claims and to describe regional variety.
- The page states that it is a brief overview, not a substitute for detailed sources. A reviewer should add specific reliable references before launch.

## Not yet done

- Human review sign-off for any collection.
- Verified edition numbers and reuse terms for poetry sources.
- Original illustrations for personas if desired (currently emoji emblems plus CSS/SVG art).
- Review of the repository's custom MIT + No Claude License and separate content reuse terms.
