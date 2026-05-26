// Real implementation — talks to Laravel Sanctum.
// Switch on by setting VITE_USE_MOCK=false in your .env

import type { AuthSession, User, Role } from "./types";
import { request, tokenStore } from "./client";

export const authApi = {
  async login(email: string, password: string): Promise<AuthSession> {
    const session = await request<AuthSession>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    tokenStore.set(session.token);
    return session;
  },

  async logout(): Promise<void> {
    await request("/auth/logout", { method: "POST" });
    tokenStore.clear();
    sessionStorage.removeItem("ims_user"); // clear stale cache alongside the token
  },

  current(): User | null {
    // Resolved via /auth/me on app bootstrap — keep a cache in sessionStorage
    const raw = sessionStorage.getItem("ims_user");
    if (!raw || !tokenStore.get()) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },

  async fetchMe(): Promise<User> {
    const user = await request<User>("/auth/me");
    sessionStorage.setItem("ims_user", JSON.stringify(user));
    return user;
  },
};

export const usersApi = {
  async list(): Promise<User[]> {
    return request<User[]>("/users");
  },

  async create(input: {
    name: string;
    email: string;
    password: string;
    role: Role;
  }): Promise<User> {
    return request<User>("/users", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async update(
    id: string,
    patch: Partial<Pick<User, "name" | "role" | "active">> & {
      // Admin-only password reset. Backend requires password_confirmation.
      password?: string;
      password_confirmation?: string;
    }
  ): Promise<User> {
    return request<User>(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },
};
