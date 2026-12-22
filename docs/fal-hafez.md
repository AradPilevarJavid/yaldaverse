# Fal-e Hafez dataset

Yaldaverse includes all 495 numbered ghazals in the Hafez ghazal category of the official [Ganjoor dataset](https://github.com/ganjoor/ganjoor-data). The source is pinned to [revision f912d73a1acbf646a8638fffe21c9bbc75806102](https://github.com/ganjoor/ganjoor-data/tree/f912d73a1acbf646a8638fffe21c9bbc75806102/poets/hafez/ghazal).

The versioned artifact, `packages/content/src/fixtures/hafez-ghazals.v1.json`, uses content version `2.0.0-draft`. Its ID is Ganjoor's numeric poem ID prefixed with `ganjoor-`. Each record contains the numbered ghazal, the entire Persian poem, a canonical Ganjoor URL, attribution and reuse terms, and bilingual draft reflections. The importer orders hemistichs by upstream verse order and preserves spelling, punctuation and diacritics. Internal line wraps within individual hemistichs in ghazals 185, 191 and 193 become spaces so each hemistich occupies one logical line. No other Ganjoor metadata, summaries, annotations or commentary are imported.

## Reproduce the import

Use Node.js 22 or later. From the Yaldaverse root, with dependencies installed:

```sh
git clone --filter=blob:none --no-checkout https://github.com/ganjoor/ganjoor-data.git /tmp/ganjoor-data
git -C /tmp/ganjoor-data sparse-checkout init --cone
git -C /tmp/ganjoor-data sparse-checkout set poets/hafez/ghazal
git -C /tmp/ganjoor-data checkout --detach f912d73a1acbf646a8638fffe21c9bbc75806102
npm run import:hafez -- /tmp/ganjoor-data
npm run validate:content
npm test
```

Alternatively, download the pinned `_cat.json` and `sh1.json` through `sh495.json` into `poets/hafez/ghazal/` within a local directory and pass that directory to the importer. The import requires no network access. It checks the category and poem identities, sequential ghazal numbers, alternating hemistich positions, complete verse sequences, uniqueness, schema and SHA-256 of the original input bytes (category first, then poems in numerical order). A mismatch fails before the output is written. Repeating the import with identical inputs and script produces identical JSON. Updating the source requires checking the new upstream license and index, updating the pinned revision and digest, reviewing the content changes, and incrementing the content version.

## Attribution and reuse

Poetry by Hafez (14th century), digitized and compiled by [Ganjoor (گنجور)](https://ganjoor.net). The Ganjoor compilation and this extracted dataset are offered under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), with its license text included in [GANJOOR-LICENSE.txt](../packages/content/src/fixtures/GANJOOR-LICENSE.txt). The underlying public-domain poems retain their public-domain status. The project's separate software license does not impose additional terms on the Ganjoor-derived dataset. Retain attribution, source links, the license, and a description of changes when redistributing adaptations of the dataset. Use of the licensed compilation is limited to noncommercial purposes under the upstream terms.

Changes made by Yaldaverse include extraction to a smaller JSON schema, line-wrap normalization, and added bilingual reflections. The reading displays the canonical poem link, Ganjoor repository link, and license. Share images use an opening couplet excerpt with the source credit and review disclosure.

## Interpretations

Persian and English reflections are AI-authored drafts generated deterministically by matching recurring poetic motifs in the entire ghazal against a set of bilingual thematic readings. They are intentionally brief, can recur across poems with similar motifs, and do not constitute a scholarly explanation or translation of each ghazal. No model is invoked at import time or runtime. The stored status `ai-generated-unreviewed` and visible disclosure identify their provenance. A literary reviewer should check the readings and replace them with poem-specific reviewed interpretations where appropriate.

## Draw history and offline use

A seeded draw selects uniformly among poems not yet drawn in the current cycle. The selected poem ID and ordered cycle history share the existing versioned Fal localStorage envelope. After all 495 have been drawn, the next draw starts a fresh cycle and avoids repeating the last poem immediately. The 15 legacy couplet IDs migrate to canonical Ganjoor IDs, including the previous reading where available. Clearing local data clears the history as well.

The dataset is committed to the repository and bundled by Vite. The service worker precaches the generated assets for root and GitHub Pages base paths, so draws, refreshes, language changes, and sharing work offline after installation. No Fal intention is stored or transmitted.
