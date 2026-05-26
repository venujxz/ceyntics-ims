import type { Borrow, BorrowerKind } from "./types";
import { getDB, setDB, audit, ts, uid } from "./mock/db";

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
  async list(): Promise<Borrow[]> {
    return [...getDB().borrows].sort((a, b) =>
      a.created_at < b.created_at ? 1 : -1,
    );
  },
  async listForItem(itemId: string): Promise<Borrow[]> {
    return getDB()
      .borrows.filter((b) => b.item_id === itemId)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  },
  async create(input: BorrowInput): Promise<Borrow> {
    let created!: Borrow;
    setDB((db) => {
      const item = db.items.find((it) => it.id === input.item_id);
      if (!item) throw new Error("Item not found");
      if (input.quantity <= 0) throw new Error("Quantity must be positive");
      if (!['In-Store', 'Borrowed'].includes(item.status))
        throw new Error(`Item is not available for borrowing (status: ${item.status}).`);
      if (item.quantity < input.quantity)
        throw new Error(
          `Only ${item.quantity} available in stock`,
        );

      created = {
        id: uid(),
        item_id: input.item_id,
        borrower_kind: input.borrower_kind,
        borrower_user_id: input.borrower_user_id ?? null,
        borrower_name: input.borrower_name,
        borrower_contact: input.borrower_contact ?? null,
        quantity: input.quantity,
        quantity_returned: 0,
        borrow_date: input.borrow_date,
        expected_return_date: input.expected_return_date,
        returned_at: null,
        status: "Active",
        created_at: ts(),
      };
      db.borrows.push(created);

      const beforeItem = { quantity: item.quantity, status: item.status };
      item.quantity -= input.quantity;
      if (item.quantity === 0) item.status = "Borrowed";
      item.updated_at = ts();

      audit(db, "borrow.created", "borrow", created.id, null, created);
      if (item.quantity !== beforeItem.quantity)
        audit(db, "item.quantity_changed", "item", item.id, beforeItem, { quantity: item.quantity, status: item.status });
      if (item.status !== beforeItem.status)
        audit(db, "item.status_changed", "item", item.id, { status: beforeItem.status }, { status: item.status });
    });
    return created;
  },
  async returnBorrow(id: string, returnQty: number): Promise<Borrow> {
    let updated!: Borrow;
    setDB((db) => {
      const b = db.borrows.find((x) => x.id === id);
      if (!b) throw new Error("Borrow not found");
      if (b.status === "Returned") throw new Error("Already returned");
      const remaining = b.quantity - b.quantity_returned;
      if (returnQty <= 0 || returnQty > remaining)
        throw new Error(`Return quantity must be between 1 and ${remaining}`);

      const item = db.items.find((it) => it.id === b.item_id);
      if (!item) throw new Error("Item not found");

      const before = { ...b };
      const beforeItem = { quantity: item.quantity, status: item.status };

      b.quantity_returned += returnQty;
      item.quantity += returnQty;
      if (b.quantity_returned >= b.quantity) {
        b.status = "Returned";
        b.returned_at = ts();
      }
      // Restore status if we now have stock and previously was Borrowed.
      if (item.status === "Borrowed" && item.quantity > 0) {
        item.status = "In-Store";
      }
      item.updated_at = ts();
      updated = b;

      audit(db, "borrow.returned", "borrow", b.id, before, b);
      audit(db, "item.quantity_changed", "item", item.id, beforeItem, { quantity: item.quantity, status: item.status });
      if (item.status !== beforeItem.status)
        audit(db, "item.status_changed", "item", item.id, { status: beforeItem.status }, { status: item.status });
    });
    return updated;
  },
};
