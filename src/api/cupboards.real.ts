// Real implementation — talks to Laravel API.

import type { Cupboard, Place } from "./types";
import { request } from "./client";

export const cupboardsApi = {
  async list(): Promise<Cupboard[]> {
    return request<Cupboard[]>("/cupboards");
  },

  async get(id: string): Promise<Cupboard> {
    return request<Cupboard>(`/cupboards/${id}`);
  },

  async create(input: { name: string; location?: string }): Promise<Cupboard> {
    return request<Cupboard>("/cupboards", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async update(
    id: string,
    patch: Partial<Pick<Cupboard, "name" | "location">>
  ): Promise<Cupboard> {
    return request<Cupboard>(`/cupboards/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  async remove(id: string): Promise<void> {
    await request(`/cupboards/${id}`, { method: "DELETE" });
  },
};

export const placesApi = {
  async listByCupboard(cupboardId: string): Promise<Place[]> {
    return request<Place[]>(`/cupboards/${cupboardId}/places`);
  },

  async listAll(): Promise<Place[]> {
    return request<Place[]>("/places");
  },

  async create(input: {
    cupboard_id: string;
    name: string;
    description?: string;
  }): Promise<Place> {
    return request<Place>("/places", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async update(
    id: string,
    patch: Partial<Pick<Place, "name" | "description">>
  ): Promise<Place> {
    return request<Place>(`/places/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  async remove(id: string): Promise<void> {
    await request(`/places/${id}`, { method: "DELETE" });
  },
};
