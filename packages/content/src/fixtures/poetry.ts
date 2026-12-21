import { poetryDatasetSchema } from "../schemas";
import { POETRY_CONTENT_VERSION } from "./poetry-builder";
import { pairsPart1 } from "./poetry-pairs-1";
import { pairsPart2 } from "./poetry-pairs-2";

export const poetryDataset = poetryDatasetSchema.parse({
  contentVersion: POETRY_CONTENT_VERSION,
  pairs: [...pairsPart1, ...pairsPart2],
});

export const poetryPairs = poetryDataset.pairs;
