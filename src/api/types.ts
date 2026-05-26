// Shared DTOs — these mirror the JSON shapes the Laravel API will return.
// Keep this file in sync with Laravel resources.

export type Role = "Admin" | "Staff";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  created_at: string;
}

export interface AuthSession {
  token: string;
  user: User;
}

export interface Cupboard {
  id: string;
  name: string;
  location?: string | null;
  created_at: string;
}

export interface Place {
  id: string;
  cupboard_id: string;
  name: string;
  description?: string | null;
  created_at: string;
}

export type ItemStatus = "In-Store" | "Borrowed" | "Damaged" | "Missing";

export interface Item {
  id: string;
  name: string;
  code: string;
  quantity: number;
  serial_number?: string | null;
  image?: string | null; // base64 in mock; URL from Laravel
  description?: string | null;
  place_id: string;
  status: ItemStatus;
  created_at: string;
  updated_at: string;
}

export type BorrowerKind = "internal" | "external";
export type BorrowStatus = "Active" | "Returned";

export interface Borrow {
  id: string;
  item_id: string;
  borrower_kind: BorrowerKind;
  borrower_user_id?: string | null; // when internal
  borrower_name: string;
  borrower_contact?: string | null;
  quantity: number;
  quantity_returned: number;
  borrow_date: string; // ISO date
  expected_return_date: string;
  returned_at?: string | null;
  status: BorrowStatus;
  created_at: string;
}

export type AuditAction =
  | "item.created"
  | "item.updated"
  | "item.deleted"
  | "item.quantity_changed"
  | "item.status_changed"
  | "borrow.created"
  | "borrow.returned"
  | "user.created"
  | "user.updated"
  | "cupboard.created"
  | "cupboard.updated"
  | "cupboard.deleted"
  | "place.created"
  | "place.updated"
  | "place.deleted";

export interface AuditEntry {
  id: string;
  actor_user_id: string;
  actor_name: string;
  action: AuditAction;
  entity_type: string;
  entity_id: string;
  before: unknown;
  after: unknown;
  created_at: string;
}
