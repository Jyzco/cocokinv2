import type {
  AccountRole,
  AuthUser,
  Category,
  CrowdLevel,
  MenuItem,
  Place,
  PlaceStats,
  PlaceUpdateInput,
  Review,
  UserPreference,
  VerificationStatus,
  VisitPlan,
} from "./types";
import type { NewPlaceInput } from "@/store/app-store";

async function requestJson<T>(input: string, init: RequestInit | undefined, fallbackError: string): Promise<T> {
  const res = await fetch(input, {
    ...init,
    credentials: "include",
  });
  let json: Record<string, unknown> | null = null;
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const serverMsg = typeof json?.error === "string" ? json.error : fallbackError;
    throw new Error(serverMsg);
  }
  return json as unknown as T;
}

export const apiClient = {
  async getHealth(): Promise<{ dbStatus: string; mode: "vercel-ephemeral" | "local-sqlite"; placesCount: number }> {
    const json = await requestJson<{
      dbStatus: string;
      mode: "vercel-ephemeral" | "local-sqlite";
      placesCount: number;
    }>("/api/health", undefined, "Gagal memeriksa status server");
    return json;
  },

  async getMe(): Promise<AuthUser | null> {
    const json = await requestJson<{ data: AuthUser | null }>("/api/auth/me", undefined, "Gagal memeriksa sesi akun");
    return json.data ?? null;
  },

  async login(email: string, password: string): Promise<AuthUser> {
    const json = await requestJson<{ data: AuthUser }>(
      "/api/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      },
      "Gagal masuk ke akun"
    );
    return json.data;
  },

  async loginDemo(demoRole: AccountRole): Promise<AuthUser> {
    const json = await requestJson<{ data: AuthUser }>(
      "/api/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoRole }),
      },
      "Gagal masuk ke akun demo"
    );
    return json.data;
  },

  async register(input: {
    name: string;
    email: string;
    password: string;
    role: "user" | "owner";
    phone?: string;
    businessName?: string;
    ownerKtpNumber?: string;
    bankAccount?: string;
  }): Promise<AuthUser> {
    const json = await requestJson<{ data: AuthUser }>(
      "/api/auth/register",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      },
      "Gagal mendaftarkan akun"
    );
    return json.data;
  },

  async logout(): Promise<void> {
    await requestJson("/api/auth/logout", { method: "POST" }, "Gagal keluar dari akun");
  },

  async updateProfile(
    patch: Partial<
      Pick<
        AuthUser,
        | "name"
        | "phone"
        | "bio"
        | "avatarUrl"
        | "currentLocation"
        | "businessName"
        | "ownerKtpNumber"
        | "bankAccount"
        | "staffId"
        | "department"
      >
    >
  ): Promise<AuthUser> {
    const json = await requestJson<{ data: AuthUser }>(
      "/api/auth/me",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      },
      "Gagal memperbarui profil"
    );
    return json.data;
  },

  async getPlaces(params?: {
    category?: Category;
    verification?: VerificationStatus;
    search?: string;
    all?: boolean;
  }): Promise<Place[]> {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.verification) qs.set("verification", params.verification);
    if (params?.search) qs.set("search", params.search);
    if (params?.all) qs.set("all", "true");

    const json = await requestJson<{ data?: Place[] }>(
      `/api/places?${qs.toString()}`,
      undefined,
      "Gagal mengambil data tempat dari backend"
    );
    return json.data || [];
  },

  async getPlaceById(id: string): Promise<Place | null> {
    try {
      const json = await requestJson<{ data?: Place }>(`/api/places/${id}`, undefined, "Tempat tidak ditemukan");
      return json.data || null;
    } catch {
      return null;
    }
  },

  async getPlaceWithStats(id: string): Promise<{ place: Place; stats: PlaceStats }> {
    const json = await requestJson<{ data: Place; stats: PlaceStats }>(
      `/api/places/${id}`,
      undefined,
      "Gagal mengambil statistik tempat"
    );
    return { place: json.data, stats: json.stats };
  },

  async createPlace(input: NewPlaceInput & { id?: string }): Promise<Place> {
    const json = await requestJson<{ data: Place }>(
      "/api/places",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      },
      "Gagal mendaftarkan tempat baru"
    );
    return json.data;
  },

  async updatePlace(id: string, patch: PlaceUpdateInput): Promise<Place> {
    const json = await requestJson<{ data: Place }>(
      `/api/places/${id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      },
      "Gagal memperbarui data tempat"
    );
    return json.data;
  },

  async updateCrowd(id: string, crowdLevel: CrowdLevel): Promise<Place> {
    const json = await requestJson<{ data: Place }>(
      `/api/places/${id}/crowd`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crowdLevel }),
      },
      "Gagal memperbarui status keramaian"
    );
    return json.data;
  },

  async updateMenu(id: string, menu: MenuItem[]): Promise<Place> {
    const json = await requestJson<{ data: Place }>(
      `/api/places/${id}/menu`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menu }),
      },
      "Gagal memperbarui menu"
    );
    return json.data;
  },

  async verifyPlace(id: string, action: "verify" | "reject", reason?: string): Promise<Place> {
    const json = await requestJson<{ data: Place }>(
      `/api/places/${id}/verify`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      },
      "Gagal memproses verifikasi tempat"
    );
    return json.data;
  },

  async deletePlace(id: string): Promise<boolean> {
    await requestJson(`/api/places/${id}`, { method: "DELETE" }, "Gagal menghapus tempat");
    return true;
  },

  async getReviews(placeId: string): Promise<Review[]> {
    const json = await requestJson<{ data?: Review[] }>(
      `/api/places/${placeId}/reviews`,
      undefined,
      "Gagal memuat ulasan"
    );
    return json.data || [];
  },

  async createReview(
    placeId: string,
    input: { rating: number; comment: string; visitType?: string; userName?: string }
  ): Promise<{ review: Review; place: Place }> {
    const json = await requestJson<{ data: { review: Review; place: Place } }>(
      `/api/places/${placeId}/reviews`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      },
      "Gagal mengirim ulasan"
    );
    return json.data;
  },

  async deleteReview(placeId: string, reviewId: string): Promise<{ place?: Place }> {
    const json = await requestJson<{ data?: { place?: Place } }>(
      `/api/places/${placeId}/reviews?reviewId=${encodeURIComponent(reviewId)}`,
      { method: "DELETE" },
      "Gagal menghapus ulasan"
    );
    return json.data || {};
  },

  async getFavorites(): Promise<string[]> {
    const json = await requestJson<{ data?: string[] }>("/api/favorites", undefined, "Gagal memuat favorit");
    return json.data || [];
  },

  async toggleFavorite(placeId: string): Promise<{ favorited: boolean }> {
    const json = await requestJson<{ data: { favorited: boolean } }>(
      "/api/favorites",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId }),
      },
      "Gagal memperbarui status favorit"
    );
    return json.data;
  },

  async getPlans(): Promise<VisitPlan[]> {
    const json = await requestJson<{ data?: VisitPlan[] }>("/api/plans", undefined, "Gagal memuat rencana kunjungan");
    return json.data || [];
  },

  async createPlan(plan: VisitPlan): Promise<VisitPlan> {
    const json = await requestJson<{ data: VisitPlan }>(
      "/api/plans",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      },
      "Gagal menyimpan rencana kunjungan"
    );
    return json.data;
  },

  async updatePlan(id: string, patch: Partial<VisitPlan>): Promise<boolean> {
    await requestJson(
      `/api/plans/${id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      },
      "Gagal memperbarui rencana kunjungan"
    );
    return true;
  },

  async deletePlan(id: string): Promise<boolean> {
    await requestJson(`/api/plans/${id}`, { method: "DELETE" }, "Gagal menghapus rencana kunjungan");
    return true;
  },

  async getPreferences(): Promise<UserPreference | null> {
    const json = await requestJson<{ data?: UserPreference | null }>(
      "/api/preferences",
      undefined,
      "Gagal memuat preferensi"
    );
    return json.data ?? null;
  },

  async savePreferences(pref: UserPreference): Promise<UserPreference> {
    const json = await requestJson<{ data: UserPreference }>(
      "/api/preferences",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pref),
      },
      "Gagal menyimpan preferensi"
    );
    return json.data;
  },

  async resetDatabase(): Promise<boolean> {
    await requestJson("/api/seed", { method: "POST" }, "Gagal mereset database");
    return true;
  },
};
