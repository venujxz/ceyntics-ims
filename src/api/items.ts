import { USE_MOCK } from "./client";
import * as mock from "./items.mock";
import * as real from "./items.real";

export type { ItemInput } from "./items.mock"; // shared interface shape

export const itemsApi = (USE_MOCK ? mock : real).itemsApi;
