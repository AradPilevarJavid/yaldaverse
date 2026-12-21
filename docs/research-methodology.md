# Research methodology (preview, collection disabled)

Yaldaverse includes an isolated, disabled-by-default foundation for a future study of how well people tell authentic Persian poetry from AI-generated poetry. **No research data is collected in this release.** `RESEARCH_ENABLED` is `false`, and no web or server code path records participation.

## What the future study aims to measure

- How often participants choose the authentic excerpt in Hafez or AI.
- Accuracy by poetry pair, by dataset version, and by recorded model where metadata is valid.
- Accuracy grouped by optional self-reported familiarity with Persian poetry.

## Allowed fields

`sanitizeResearchRecord` in `packages/shared/src/research.ts` accepts only:

| Field | Notes |
| --- | --- |
| `pairId` | Validated ID |
| `datasetVersion` | Validated version string |
| `presentationOrder` | `authentic-first` or `generated-first` |
| `selected` | `authentic` or `generated` |
| `correct` | Must match `selected` |
| `modelId` | Optional, only for generated excerpt metadata |
| `familiarity` | Optional: `low`, `medium`, `high` |
| `participantId` | Optional anonymous random ID (8–64 URL-safe chars) |
| `synthetic` | Marks synthetic preview rows |

Unknown keys cause the record to be rejected. Real names, locations, private wishes, raw IP addresses, and device fingerprints are not allowed.

## Consent requirements before enabling collection

Collection must not be enabled until all of the following exist and are approved by the maintainer:

1. An explicit opt-in screen that explains the purpose in Persian and English.
2. A play-without-participating path that keeps the full ordinary game.
3. A documented retention period and deletion mechanism.
4. Storage and access controls on the collecting endpoint.
5. Repeated-submission and rate-limit controls.
6. A review of the final dataset and removal of any accidental personal data before any publication.

## Current dashboard

`/research` renders `summarizeResearch(syntheticResearchRecords())`. The page labels the data as **SYNTHETIC DATA — not real research records** and states that collection is disabled. Synthetic rows use invented patterns and must never be reported as results.

## Statistics

- Overall and grouped accuracy use the Wilson score interval at 95% confidence (`wilsonInterval`).
- The dashboard reports judgment counts, anonymous participant count where measurable, per-pair, per-model, per-familiarity, and per-dataset breakdowns.

## Required interpretation caveats (for any future publication)

- Game accuracy measures performance on this specific multiple-choice task. It is not a measure of general language-model intelligence or overall Persian fluency.
- Repeated-item effects: players may see the same pair more than once across sessions, which can change accuracy.
- Sampling is self-selected and not representative of all Persian speakers.
- Presentation order is randomized, but offline clients contain answer keys; results are only trustworthy when collected through an authoritative server that hides answers until submission.
- Content is currently draft and unreviewed. Dataset version comparisons are meaningful only after versioned human review.
- Report sample sizes and uncertainty intervals alongside every estimate. Do not describe synthetic preview data as a benchmark.
