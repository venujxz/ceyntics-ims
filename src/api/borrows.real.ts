// Real implementation — talks to Laravel API.

import type { Borrow, BorrowerKind } from "./types";
import { request } from "./client";

export interface BorrowInput {
  item_id: string;
  borrower_kind: BorrowerKind;
  borrower_user_id?: string | null;
  borrower_name: string;
  borrower_contact?: string | null;
  quantity: number;
  borrow_date: string;
  expected_return_date: string;
}

export const borrowsApi = {
  async list(params?: { status?: string; item_id?: string }): Promise<Borrow[]> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.item_id) qs.set("item_id", params.item_id);
    const query = qs.toString() ? `?${qs}` : "";
    return request<Borrow[]>(`/borrows${query}`);
  },

  async listForItem(itemId: string): Promise<Borrow[]> {
    return request<Borrow[]>(`/items/${itemId}/borrows`);
  },

  async create(input: BorrowInput): Promise<Borrow> {
    return request<Borrow>("/borrows", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async returnBorrow(id: string, returnQty: number): Promise<Borrow> {
    return request<Borrow>(`/borrows/${id}/return`, {
      method: "POST",
      body: JSON.stringify({ quantity: returnQty }),
    });
  },
};
