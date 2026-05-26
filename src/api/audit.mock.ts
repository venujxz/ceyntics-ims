import type { AuditEntry } from "./types";
import { getDB } from "./mock/db";

export const auditApi = {
  async list(): Promise<AuditEntry[]> {
    return [...getDB().audit];
  },
};
