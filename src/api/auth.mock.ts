import type { AuthSession, User, Role } from "./types";
import { getDB, setDB, setActor, audit, ts, uid } from "./mock/db";
import { tokenStore } from "./client";

const SESSION_KEY = "ims_session_user";

function persistSession(user: User) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  setActor(user.id);
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  setActor(null);
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthSession> {
    const db = getDB();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.active,
    );
    if (!user || db.passwords[user.id] !== password) {
      throw new Error("Invalid email or password");
    }
    const token = `mock.${user.id}.${Date.now()}`;
    tokenStore.set(token);
    persistSession(user);
    return { token, user };
  },

  async logout() {
    tokenStore.clear();
    clearSession();
  },

  current(): User | null {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw || !tokenStore.get()) return null;
    try {
      const u = JSON.parse(raw) as User;
      setActor(u.id);
      return u;
    } catch {
      return null;
    }
  },

  // Mirrors the real API's fetchMe() so AuthContext can call the same method
  // in both mock and real mode. In mock mode there's no network call — we just
  // resolve the cached session or throw if no session exists.
  async fetchMe(): Promise<User> {
    const user = authApi.current();
    if (!user) throw new Error("No active session");
    return user;
  },
};

export const usersApi = {
  async list(): Promise<User[]> {
    return [...getDB().users].sort((a, b) =>
      a.created_at < b.created_at ? 1 : -1,
    );
  },

  async create(input: {
    name: string;
    email: string;
    password: string;
    role: Role;
  }): Promise<User> {
    let created!: User;
    setDB((db) => {
      if (
        db.users.some(
          (u) => u.email.toLowerCase() === input.email.toLowerCase(),
        )
      ) {
        throw new Error("Email already in use");
      }
      created = {
        id: uid(),
        name: input.name,
        email: input.email,
        role: input.role,
        active: true,
        created_at: ts(),
      };
      db.users.push(created);
      db.passwords[created.id] = input.password;
      audit(db, "user.created", "user", created.id, null, {
        name: created.name,
        email: created.email,
        role: created.role,
      });
    });
    return created;
  },

  async update(
    id: string,
    patch: Partial<Pick<User, "name" | "role" | "active">>,
  ): Promise<User> {
    let updated!: User;
    setDB((db) => {
      const idx = db.users.findIndex((u) => u.id === id);
      if (idx === -1) throw new Error("User not found");
      const before = { ...db.users[idx] };
      db.users[idx] = { ...db.users[idx], ...patch };
      updated = db.users[idx];
      audit(db, "user.updated", "user", id, before, updated);
    });
    return updated;
  },
};
