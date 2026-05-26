import { USE_MOCK } from "./client";
import * as mock from "./audit.mock";
import * as real from "./audit.real";

export type { AuditFilters } from "./audit.real";

export const auditApi = (USE_MOCK ? mock : real).auditApi;
