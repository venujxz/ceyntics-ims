// Real implementation — talks to Laravel API.

import type { AuditEntry } from "./types";
import { request } from "./client";

export interface AuditFilters {
  actor_user_id?: string;
  action?: string;
  entity_type?: string;
  from?: string; // ISO date
  to?: string;
  per_page?: number;
}

export const auditApi = {
  async list(filters?: AuditFilters): Promise<AuditEntry[]> {
    const qs = new URLSearchParams();
    if (filters?.actor_user_id) qs.set("actor_user_id", filters.actor_user_id);
    if (filters?.action) qs.set("action", filters.action);
    if (filters?.entity_type) qs.set("entity_type", filters.entity_type);
    if (filters?.from) qs.set("from", filters.from);
    if (filters?.to) qs.set("to", filters.to);
    if (filters?.per_page) qs.set("per_page", String(filters.per_page));
    const query = qs.toString() ? `?${qs}` : "";

    // Laravel paginate() returns { data: [...], ... } — unwrap it
    const res = await request<{ data: AuditEntry[] } | AuditEntry[]>(`/audit${query}`);
    return Array.isArray(res) ? res : res.data;
  },
};
