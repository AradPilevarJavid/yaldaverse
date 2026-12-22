import { falDatasetSchema } from "../schemas";
import ghazals from "./hafez-ghazals.v1.json";

export const falDataset = falDatasetSchema.parse(ghazals);
export const falPoems = falDataset.poems;
