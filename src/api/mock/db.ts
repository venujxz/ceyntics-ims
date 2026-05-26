// localStorage-backed mock database with built-in audit logging.
// Every mutation goes through this module so we can record audit entries
// in one place and so the swap to Laravel only requires replacing the
// caller modules in src/api/*.ts.

import type {
  AuditAction,
  AuditEntry,
  Borrow,
  Cupboard,
  Item,
  Place,
  User,
} from "../types";

const STORAGE_KEY = "ims_db_v1";

interface DB {
  users: User[];
  passwords: Record<string, string>; // userId -> plaintext (mock only!)
  cupboards: Cupboard[];
  places: Place[];
  items: Item[];
  borrows: Borrow[];
  audit: AuditEntry[];
}

export const uid = () =>
  (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)) as string;

const now = () => new Date().toISOString();

function seed(): DB {
  const adminId = uid();
  const admin: User = {
    id: adminId,
    name: "System Admin",
    email: "admin@ceyntics.local",
    role: "Admin",
    active: true,
    created_at: now(),
  };
  const staffId = uid();
  const staff: User = {
    id: staffId,
    name: "Demo Staff",
    email: "staff@ceyntics.local",
    role: "Staff",
    active: true,
    created_at: now(),
  };

  const cupA: Cupboard = {
    id: uid(),
    name: "Main Cupboard A",
    location: "Lab Room 1",
    created_at: now(),
  };
  const cupB: Cupboard = {
    id: uid(),
    name: "Components Cupboard",
    location: "Lab Room 2",
    created_at: now(),
  };
  const placeA1: Place = {
    id: uid(),
    cupboard_id: cupA.id,
    name: "Shelf 1",
    description: "Top shelf",
    created_at: now(),
  };
  const placeA2: Place = {
    id: uid(),
    cupboard_id: cupA.id,
    name: "Shelf 2",
    description: null,
    created_at: now(),
  };
  const placeB1: Place = {
    id: uid(),
    cupboard_id: cupB.id,
    name: "Drawer 1",
    description: "Resistors & capacitors",
    created_at: now(),
  };

  const items: Item[] = [
    {
      id: uid(),
      name: "Soldering Iron",
      code: "TOOL-001",
      quantity: 5,
      serial_number: "SI-2024-01",
      image: null,
      description: "60W adjustable soldering iron",
      place_id: placeA1.id,
      status: "In-Store",
      created_at: now(),
      updated_at: now(),
    },
    {
      id: uid(),
      name: "Digital Multimeter",
      code: "TOOL-002",
      quantity: 3,
      serial_number: null,
      image: null,
      description: "Fluke 117",
      place_id: placeA2.id,
      status: "In-Store",
      created_at: now(),
      updated_at: now(),
    },
    {
      id: uid(),
      name: "Arduino Uno R3",
      code: "COMP-001",
      quantity: 25,
      serial_number: null,
      image: null,
      description: "Microcontroller dev board",
      place_id: placeB1.id,
      status: "In-Store",
      created_at: now(),
      updated_at: now(),
    },
  ];

  return {
    users: [admin, staff],
    passwords: { [adminId]: "Admin@123", [staffId]: "Staff@123" },
    cupboards: [cupA, cupB],
    places: [placeA1, placeA2, placeB1],
    items,
    borrows: [],
    audit: [],
  };
}

function load(): DB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = seed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as DB;
  } catch {
    const fresh = seed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }
}

function save(db: DB) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function getDB(): DB {
  return load();
}

export function setDB(updater: (db: DB) => void): DB {
  const db = load();
  updater(db);
  save(db);
  return db;
}

export function resetDB() {
  const fresh = seed();
  save(fresh);
  return fresh;
}

// --- Auth context for mock (who's making the change) ---
let currentActorId: string | null = null;
export function setActor(userId: string | null) {
  currentActorId = userId;
}
export function getActor(): { id: string; name: string } {
  const db = load();
  const u = db.users.find((x) => x.id === currentActorId);
  return u ? { id: u.id, name: u.name } : { id: "system", name: "System" };
}

// --- Audit helper ---
export function audit(
  db: DB,
  action: AuditAction,
  entity_type: string,
  entity_id: string,
  before: unknown,
  after: unknown,
) {
  const actor = getActor();
  db.audit.unshift({
    id: uid(),
    actor_user_id: actor.id,
    actor_name: actor.name,
    action,
    entity_type,
    entity_id,
    before,
    after,
    created_at: now(),
  });
}

export const ts = now;
