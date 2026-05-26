// Auto-switches between mock and real implementations based on VITE_USE_MOCK.
// Set VITE_USE_MOCK=false in .env.local to target the Laravel backend.
// Default (VITE_USE_MOCK=true) uses the in-memory mock — no backend needed.
import { USE_MOCK } from "./client";
import * as mock from "./auth.mock";
import * as real from "./auth.real";

export type { } // keep this a module

const impl = USE_MOCK ? mock : real;

export const authApi  = impl.authApi;
export const usersApi = impl.usersApi;
