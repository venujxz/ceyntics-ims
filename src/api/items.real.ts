// Real implementation — talks to Laravel API.
// Images are sent as multipart/form-data; the server returns a URL.

import type { Item, ItemStatus } from "./types";
import { request, API_BASE_URL, tokenStore, ApiError } from "./client";

export interface ItemInput {
  name: string;
  code: string;
  quantity: number;
  serial_number?: string | null;
  image?: File | null; // File object for real uploads
  description?: string | null;
  place_id: string;
  status: ItemStatus;
}

/** Build a FormData body from ItemInput (handles optional image). */
function toFormData(input: Partial<ItemInput>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null) continue;
    if (key === "image") {
      if (value instanceof File) {
        // Freshly picked file — append directly.
        fd.append("image", value);
      } else if (typeof value === "string" && value.startsWith("data:")) {
        // The form stores a base64 preview string after the user picks a file.
        // Laravel's `image` validation rule requires a real uploaded file, not
        // a text field — convert the base64 to a Blob so multipart works.
        const [header, b64] = value.split(",");
        const mime = header.match(/:(.*?);/)![1];
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        fd.append("image", new Blob([bytes], { type: mime }), "image.jpg");
      }
      // Existing http URL or empty string → skip entirely.
      // Omitting the field tells the backend to leave the stored image unchanged.
      continue;
    }
    fd.append(key, String(value));
  }
  return fd;
}

/**
 * Laravel doesn't support PATCH with multipart, so item updates use
 * POST /items/:id with a _method=PATCH field (method spoofing).
 */
async function multipartRequest<T>(
  path: string,
  method: "POST" | "PATCH",
  body: FormData
): Promise<T> {
  if (method === "PATCH") {
    body.append("_method", "PATCH");
  }

  const headers = new Headers();
  headers.set("Accept", "application/json");
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST", // always POST when spoofing
    headers,
    body,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(
      (data && (data.message || data.error)) || res.statusText,
      res.status,
      data
    );
  }
  return data as T;
}

export const itemsApi = {
  async list(params?: {
    search?: string;
    status?: ItemStatus;
    place_id?: string;
    page?: number;
  }): Promise<Item[]> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.status) qs.set("status", params.status);
    if (params?.place_id) qs.set("place_id", params.place_id);
    if (params?.page) qs.set("page", String(params.page));
    const query = qs.toString() ? `?${qs}` : "";
    // Laravel paginate() returns { data: [...], meta: {...}, links: {...} }
    const res = await request<{ data: Item[] } | Item[]>(`/items${query}`);
    return Array.isArray(res) ? res : res.data;
  },

  async get(id: string): Promise<Item> {
    return request<Item>(`/items/${id}`);
  },

  async create(input: ItemInput): Promise<Item> {
    return multipartRequest<Item>("/items", "POST", toFormData(input));
  },

  async update(id: string, patch: Partial<ItemInput>): Promise<Item> {
    return multipartRequest<Item>(`/items/${id}`, "PATCH", toFormData(patch));
  },

  async remove(id: string): Promise<void> {
    await request(`/items/${id}`, { method: "DELETE" });
  },

  async adjustQuantity(id: string, delta: number): Promise<Item> {
    const current = await this.get(id);
    const next = current.quantity + delta;
    if (next < 0) throw new Error("Quantity cannot go below 0");
    return this.update(id, { quantity: next });
  },
};
