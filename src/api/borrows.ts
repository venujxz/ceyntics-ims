import { USE_MOCK } from "./client";
import * as mock from "./borrows.mock";
import * as real from "./borrows.real";

export type { BorrowInput } from "./borrows.mock";

export const borrowsApi = (USE_MOCK ? mock : real).borrowsApi;
