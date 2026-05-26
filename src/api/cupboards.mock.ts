import type { Cupboard, Place } from "./types";
import { getDB, setDB, audit, ts, uid } from "./mock/db";

export const cupboardsApi = {
  async list(): Promise<Cupboard[]> {
    return [...getDB().cupboards].sort((a, b) => a.name.localeCompare(b.name));
  },
  async get(id: string): Promise<Cupboard> {
    const c = getDB().cupboards.find((x) => x.id === id);
    if (!c) throw new Error("Cupboard not found");
    return c;
  },
  async create(input: { name: string; location?: string }): Promise<Cupboard> {
    let created!: Cupboard;
    setDB((db) => {
      created = {
        id: uid(),
        name: input.name,
        location: input.location ?? null,
        created_at: ts(),
      };
      db.cupboards.push(created);
      audit(db, "cupboard.created", "cupboard", created.id, null, created);
    });
    return created;
  },
  async update(
    id: string,
    patch: Partial<Pick<Cupboard, "name" | "location">>,
  ): Promise<Cupboard> {
    let updated!: Cupboard;
    setDB((db) => {
      const i = db.cupboards.findIndex((c) => c.id === id);
      if (i === -1) throw new Error("Cupboard not found");
      const before = { ...db.cupboards[i] };
      db.cupboards[i] = { ...db.cupboards[i], ...patch };
      updated = db.cupboards[i];
      audit(db, "cupboard.updated", "cupboard", id, before, updated);
    });
    return updated;
  },
  async remove(id: string): Promise<void> {
    setDB((db) => {
      const placeIds = db.places
        .filter((p) => p.cupboard_id === id)
        .map((p) => p.id);
      const hasItems = db.items.some((it) => placeIds.includes(it.place_id));
      if (hasItems)
        throw new Error("Cannot delete a cupboard that still contains items");
      const before = db.cupboards.find((c) => c.id === id) ?? null;
      db.cupboards = db.cupboards.filter((c) => c.id !== id);
      db.places = db.places.filter((p) => p.cupboard_id !== id);
      audit(db, "cupboard.deleted", "cupboard", id, before, null);
    });
  },
};

export const placesApi = {
  async listByCupboard(cupboardId: string): Promise<Place[]> {
    return getDB()
      .places.filter((p) => p.cupboard_id === cupboardId)
      .sort((a, b) => a.name.localeCompare(b.name));
  },
  async listAll(): Promise<Place[]> {
    return [...getDB().places];
  },
  async create(input: {
    cupboard_id: string;
    name: string;
    description?: string;
  }): Promise<Place> {
    let created!: Place;
    setDB((db) => {
      created = {
        id: uid(),
        cupboard_id: input.cupboard_id,
        name: input.name,
        description: input.description ?? null,
        created_at: ts(),
      };
      db.places.push(created);
      audit(db, "place.created", "place", created.id, null, created);
    });
    return created;
  },
  async update(
    id: string,
    patch: Partial<Pick<Place, "name" | "description">>,
  ): Promise<Place> {
    let updated!: Place;
    setDB((db) => {
      const i = db.places.findIndex((p) => p.id === id);
      if (i === -1) throw new Error("Place not found");
      const before = { ...db.places[i] };
      db.places[i] = { ...db.places[i], ...patch };
      updated = db.places[i];
      audit(db, "place.updated", "place", id, before, updated);
    });
    return updated;
  },
  async remove(id: string): Promise<void> {
    setDB((db) => {
      const hasItems = db.items.some((it) => it.place_id === id);
      if (hasItems)
        throw new Error("Cannot delete a place that still contains items");
      const before = db.places.find((p) => p.id === id) ?? null;
      db.places = db.places.filter((p) => p.id !== id);
      audit(db, "place.deleted", "place", id, before, null);
    });
  },
};
