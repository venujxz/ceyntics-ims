import { USE_MOCK } from "./client";
import * as mock from "./cupboards.mock";
import * as real from "./cupboards.real";

export const cupboardsApi = (USE_MOCK ? mock : real).cupboardsApi;
export const placesApi    = (USE_MOCK ? mock : real).placesApi;
