// Thin fetch wrapper shared by all real API implementations.
//
// SWITCHING MODES
// ---------------
// Mock (default)  — no backend needed; data lives in memory.
// Real            — points at the Laravel API.
//
// To run against the real backend, create (or edit) .env.local:
//
//   VITE_USE_MOCK=false
//   VITE_API_BASE_URL=http://localhost:8000/api
//
// Each src/api/*.ts barrel reads USE_MOCK and re-exports from either
// the *.mock.ts or *.real.ts sibling automatically.

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? "true") !== "false";

const TOKEN_KEY = "ims_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!(init.body instanceof FormData) && init.body) {
    headers.set("Content-Type", "application/json");
  }
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(
      (data && (data.message || data.error)) || res.statusText,
      res.status,
      data,
    );
  }
  return data as T;
}
