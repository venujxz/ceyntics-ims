import type { Item, ItemStatus } from "./types";
import { getDB, setDB, audit, ts, uid } from "./mock/db";

export interface ItemInput {
  name: string;
  code: string;
  quantity: number;
  serial_number?: string | null;
  image?: string | null;
  description?: string | null;
  place_id: string;
  status: ItemStatus;
}

export const itemsApi = {
  async list(): Promise<Item[]> {
    return [...getDB().items].sort((a, b) => a.name.localeCompare(b.name));
  },
  async get(id: string): Promise<Item> {
    const i = getDB().items.find((x) => x.id === id);
    if (!i) throw new Error("Item not found");
    return i;
  },
  async create(input: ItemInput): Promise<Item> {
    let created!: Item;
    setDB((db) => {
      if (db.items.some((it) => it.code.toLowerCase() === input.code.toLowerCase())) {
        throw new Error(`Code "${input.code}" is already in use`);
      }
      created = {
        id: uid(),
        ...input,
        serial_number: input.serial_number ?? null,
        image: input.image ?? null,
        description: input.description ?? null,
        created_at: ts(),
        updated_at: ts(),
      };
      db.items.push(created);
      audit(db, "item.created", "item", created.id, null, created);
    });
    return created;
  },
  async update(id: string, patch: Partial<ItemInput>): Promise<Item> {
    let updated!: Item;
    setDB((db) => {
      const idx = db.items.findIndex((it) => it.id === id);
      if (idx === -1) throw new Error("Item not found");
      if (
        patch.code &&
        db.items.some(
          (it) =>
            it.id !== id && it.code.toLowerCase() === patch.code!.toLowerCase(),
        )
      ) {
        throw new Error(`Code "${patch.code}" is already in use`);
      }
      const before = { ...db.items[idx] };
      const after: Item = { ...before, ...patch, updated_at: ts() };
      db.items[idx] = after;
      updated = after;

      // Targeted audit entries when quantity or status changed.
      if (patch.quantity !== undefined && patch.quantity !== before.quantity) {
        audit(db, "item.quantity_changed", "item", id, { quantity: before.quantity }, { quantity: after.quantity });
      }
      if (patch.status !== undefined && patch.status !== before.status) {
        audit(db, "item.status_changed", "item", id, { status: before.status }, { status: after.status });
      }
      audit(db, "item.updated", "item", id, before, after);
    });
    return updated;
  },
  async remove(id: string): Promise<void> {
    setDB((db) => {
      const active = db.borrows.some(
        (b) => b.item_id === id, // block on ALL borrows — mirrors the real FK constraint
      );
      if (active)
        throw new Error("Cannot delete an item with active borrows");
      const before = db.items.find((it) => it.id === id) ?? null;
      db.items = db.items.filter((it) => it.id !== id);
      audit(db, "item.deleted", "item", id, before, null);
    });
  },
  async adjustQuantity(id: string, delta: number): Promise<Item> {
    const current = await this.get(id);
    const next = current.quantity + delta;
    if (next < 0) throw new Error("Quantity cannot go below 0");
    return this.update(id, { quantity: next });
  },
};
