"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_PREFERENCE, USER_LOCATION } from "@/lib/constants";
import { SEED_PLACES } from "@/lib/mock-data";
import type {
  AccountRole,
  AuthUser,
  Coordinates,
  CrowdLevel,
  MenuItem,
  Place,
  PlaceUpdateInput,
  SortOption,
  UserPreference,
  UserRole,
  VisitPlan,
} from "@/lib/types";
import { budgetLevelFromPrice, uid } from "@/lib/utils";
import { apiClient } from "@/lib/api-client";

const now = () => new Date().toISOString();

export type NewPlaceInput = Omit<
  Place,
  | "id"
  | "budgetLevel"
  | "crowdUpdatedAt"
  | "rating"
  | "reviewCount"
  | "menuUpdatedAt"
  | "verification"
  | "submittedAt"
  | "verifiedAt"
  | "rejectionReason"
>;

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
  bio: string;
  badge: string;
  joinedDate: string;
  currentLocation?: string;
  businessName?: string;
  ownerKtpNumber?: string;
  bankAccount?: string;
  staffId?: string;
  department?: string;
}

export interface AppSettings {
  theme: "light" | "dark";
  layoutMode?: "auto" | "mobile";
  notifications: {
    visitReminders: boolean;
    crowdAlerts: boolean;
    promoUpdates: boolean;
  };
  distanceUnit: "km" | "m";
  autoLocation: boolean;
  offlineCache: boolean;
}

export const DEFAULT_AVATAR_URL = "/avatar-default.svg";

const DEFAULT_PROFILE: UserProfile = {
  name: "Budi Santoso",
  email: "budi@cocokin.id",
  phone: "+62 812-9876-5432",
  avatarUrl: DEFAULT_AVATAR_URL,
  bio: "Penikmat kopi manual brew & tempat tenang untuk WFC di Jaksel.",
  badge: "CocokIn Pro Explorer",
  joinedDate: "Maret 2024",
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  layoutMode: "auto",
  notifications: {
    visitReminders: true,
    crowdAlerts: true,
    promoUpdates: false,
  },
  distanceUnit: "km",
  autoLocation: true,
  offlineCache: true,
};

function notifyError(err: unknown, fallback: string) {
  const msg = err instanceof Error && err.message ? err.message : fallback;
  useToast.getState().show(msg, "error");
}

let prefSaveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSavePreferences(pref: UserPreference) {
  if (typeof window === "undefined") return;
  if (prefSaveTimer) clearTimeout(prefSaveTimer);
  prefSaveTimer = setTimeout(() => {
    apiClient.savePreferences(pref).catch(() => {});
  }, 350);
}

function userToProfile(user: AuthUser): UserProfile {
  return {
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl || DEFAULT_AVATAR_URL,
    bio: user.bio,
    badge: user.badge,
    joinedDate: user.joinedDate,
    currentLocation: user.currentLocation,
    businessName: user.businessName,
    ownerKtpNumber: user.ownerKtpNumber,
    bankAccount: user.bankAccount,
    staffId: user.staffId,
    department: user.department,
  };
}

interface AppState {
  places: Place[];
  preferences: UserPreference;
  searchQuery: string;
  sort: SortOption;
  userLocation: Coordinates & { label: string };
  favorites: string[];
  plans: VisitPlan[];
  role: UserRole;
  ownerName: string;
  profile: UserProfile;
  settings: AppSettings;
  authUser: AuthUser | null;
  authChecked: boolean;
  hasHydrated: boolean;
  isSyncing: boolean;

  // Auth
  fetchAuth: () => Promise<AuthUser | null>;
  login: (email: string, password: string) => Promise<boolean>;
  loginDemo: (demoRole: AccountRole) => Promise<boolean>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    role: "user" | "owner";
    phone?: string;
    businessName?: string;
    ownerKtpNumber?: string;
    bankAccount?: string;
  }) => Promise<boolean>;
  logout: () => Promise<void>;

  // Profile & Settings
  updateProfile: (patch: Partial<UserProfile>) => void;
  saveProfile: (patch: Partial<UserProfile>) => Promise<boolean>;
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleTheme: () => void;
  toggleLayoutMode: () => void;

  // Location
  setUserLocation: (location: Coordinates & { label: string }) => void;

  // Preferences / discovery
  setPreferences: (patch: Partial<UserPreference>) => void;
  resetPreferences: () => void;
  setSearchQuery: (q: string) => void;
  setSort: (s: SortOption) => void;

  // Backend Sync
  syncFromBackend: () => Promise<void>;
  applyUpdatedPlace: (place: Place) => void;

  // Favorites & plans
  toggleFavorite: (placeId: string) => boolean;
  addPlan: (plan: Omit<VisitPlan, "id" | "createdAt" | "guests" | "status"> & { guests?: number; status?: VisitPlan["status"] }) => string;
  updatePlan: (id: string, patch: Partial<Omit<VisitPlan, "id" | "placeId">>) => void;
  removePlan: (id: string) => void;

  // Owner & admin
  setRole: (role: UserRole) => void;
  setOwnerName: (name: string) => void;
  submitPlace: (input: NewPlaceInput) => Promise<string | null>;
  editPlace: (id: string, patch: PlaceUpdateInput) => Promise<boolean>;
  verifyPlace: (id: string) => Promise<boolean>;
  rejectPlace: (id: string, reason: string) => Promise<boolean>;
  updateCrowd: (id: string, level: CrowdLevel) => Promise<boolean>;
  updateMenu: (id: string, menu: MenuItem[]) => Promise<boolean>;
  deletePlace: (id: string) => Promise<boolean>;

  resetDemo: () => Promise<boolean>;
  _setHydrated: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      places: SEED_PLACES,
      preferences: DEFAULT_PREFERENCE,
      searchQuery: "",
      sort: "match",
      userLocation: USER_LOCATION,
      favorites: [],
      plans: [],
      role: "owner",
      ownerName: "Budi Santoso",
      profile: DEFAULT_PROFILE,
      settings: DEFAULT_SETTINGS,
      authUser: null,
      authChecked: false,
      hasHydrated: false,
      isSyncing: false,

      fetchAuth: async () => {
        try {
          const user = await apiClient.getMe();
          if (user) {
            set({
              authUser: user,
              authChecked: true,
              profile: userToProfile(user),
              ownerName: user.name,
              role: user.role === "admin" ? "admin" : "owner",
            });
          } else {
            set({ authUser: null, authChecked: true });
          }
          return user;
        } catch {
          set({ authChecked: true });
          return null;
        }
      },

      login: async (email, password) => {
        try {
          const user = await apiClient.login(email, password);
          set({
            authUser: user,
            authChecked: true,
            profile: userToProfile(user),
            ownerName: user.name,
            role: user.role === "admin" ? "admin" : "owner",
          });
          await get().syncFromBackend();
          return true;
        } catch (err) {
          notifyError(err, "Gagal masuk ke akun");
          return false;
        }
      },

      loginDemo: async (demoRole) => {
        try {
          const user = await apiClient.loginDemo(demoRole);
          set({
            authUser: user,
            authChecked: true,
            profile: userToProfile(user),
            ownerName: user.name,
            role: user.role === "admin" ? "admin" : "owner",
          });
          await get().syncFromBackend();
          return true;
        } catch (err) {
          notifyError(err, "Gagal masuk ke akun demo");
          return false;
        }
      },

      register: async (input) => {
        try {
          const user = await apiClient.register(input);
          set({
            authUser: user,
            authChecked: true,
            profile: userToProfile(user),
            ownerName: user.name,
            role: user.role === "admin" ? "admin" : "owner",
          });
          await get().syncFromBackend();
          return true;
        } catch (err) {
          notifyError(err, "Gagal mendaftar akun");
          return false;
        }
      },

      logout: async () => {
        try {
          await apiClient.logout();
        } catch {
          // ignore
        }
        set({ authUser: null, authChecked: true });
        await get().syncFromBackend();
      },

      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),

      saveProfile: async (patch) => {
        const prevProfile = get().profile;
        const prevAuth = get().authUser;
        set((s) => ({ profile: { ...s.profile, ...patch } }));
        if (!prevAuth) return true;

        try {
          const updated = await apiClient.updateProfile({
            name: patch.name,
            phone: patch.phone,
            bio: patch.bio,
            avatarUrl: patch.avatarUrl,
            currentLocation: patch.currentLocation,
            businessName: patch.businessName,
            ownerKtpNumber: patch.ownerKtpNumber,
            bankAccount: patch.bankAccount,
            staffId: patch.staffId,
            department: patch.department,
          });
          set({
            authUser: updated,
            profile: userToProfile(updated),
            ownerName: updated.name,
          });
          return true;
        } catch (err) {
          set({ profile: prevProfile, authUser: prevAuth });
          notifyError(err, "Gagal menyimpan profil");
          return false;
        }
      },

      updateSettings: (patch) => {
        set((s) => {
          const next = { ...s.settings, ...patch };
          if (patch.theme && typeof document !== "undefined") {
            if (patch.theme === "dark") {
              document.documentElement.classList.add("dark");
            } else {
              document.documentElement.classList.remove("dark");
            }
          }
          return { settings: next };
        });
      },

      toggleTheme: () => {
        const current = get().settings.theme;
        const next = current === "dark" ? "light" : "dark";
        get().updateSettings({ theme: next });
      },

      toggleLayoutMode: () => {
        const current = get().settings.layoutMode ?? "auto";
        const next = current === "mobile" ? "auto" : "mobile";
        get().updateSettings({ layoutMode: next });
      },

      setUserLocation: (userLocation) => set({ userLocation }),

      setPreferences: (patch) => {
        set((s) => {
          const next = { ...s.preferences, ...patch };
          scheduleSavePreferences(next);
          return { preferences: next };
        });
      },
      resetPreferences: () => {
        scheduleSavePreferences(DEFAULT_PREFERENCE);
        set({ preferences: DEFAULT_PREFERENCE });
      },
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setSort: (sort) => set({ sort }),

      syncFromBackend: async () => {
        try {
          set({ isSyncing: true });
          const [authUser, backendPlaces, backendFavorites, backendPlans, backendPrefs] = await Promise.all([
            apiClient.getMe().catch(() => null),
            apiClient.getPlaces({ all: true }).catch(() => null),
            apiClient.getFavorites().catch(() => null),
            apiClient.getPlans().catch(() => null),
            apiClient.getPreferences().catch(() => null),
          ]);

          set((s) => ({
            authUser,
            authChecked: true,
            ...(authUser
              ? {
                  profile: userToProfile(authUser),
                  ownerName: authUser.name,
                }
              : {}),
            places: backendPlaces && backendPlaces.length > 0 ? backendPlaces : s.places,
            favorites: backendFavorites !== null ? backendFavorites : s.favorites,
            plans: backendPlans !== null ? backendPlans : s.plans,
            preferences: backendPrefs !== null ? backendPrefs : s.preferences,
            isSyncing: false,
          }));
        } catch {
          set({ isSyncing: false, authChecked: true });
        }
      },

      applyUpdatedPlace: (updated) => {
        set((s) => ({
          places: s.places.map((p) => (p.id === updated.id ? updated : p)),
        }));
      },

      toggleFavorite: (placeId) => {
        const prev = get().favorites;
        const isFav = prev.includes(placeId);
        set({
          favorites: isFav ? prev.filter((id) => id !== placeId) : [placeId, ...prev],
        });

        apiClient.toggleFavorite(placeId).catch((err) => {
          set({ favorites: prev });
          notifyError(err, "Gagal memperbarui favorit");
        });
        return !isFav;
      },

      addPlan: (plan) => {
        const prev = get().plans;
        const id = uid("plan");
        const rawGuests = Number(plan.guests ?? 2);
        const guests = Number.isFinite(rawGuests) ? Math.max(1, Math.min(20, Math.round(rawGuests))) : 2;
        const status = plan.status ?? "scheduled";
        const newPlan: VisitPlan = { ...plan, guests, status, id, createdAt: now() };
        set({ plans: [...prev, newPlan] });

        apiClient.createPlan(newPlan).catch((err) => {
          set({ plans: prev });
          notifyError(err, "Gagal menyimpan rencana kunjungan");
        });
        return id;
      },

      updatePlan: (id, patch) => {
        const prev = get().plans;
        set({ plans: prev.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
        apiClient.updatePlan(id, patch).catch((err) => {
          set({ plans: prev });
          notifyError(err, "Gagal memperbarui rencana kunjungan");
        });
      },

      removePlan: (id) => {
        const prev = get().plans;
        set({ plans: prev.filter((p) => p.id !== id) });
        apiClient.deletePlan(id).catch((err) => {
          set({ plans: prev });
          notifyError(err, "Gagal menghapus rencana kunjungan");
        });
      },

      setRole: (role) => set({ role }),
      setOwnerName: (ownerName) => set({ ownerName }),

      submitPlace: async (input) => {
        const id = uid("p");
        const prev = get().places;
        const optimistic: Place = {
          ...input,
          id,
          budgetLevel: budgetLevelFromPrice(input.priceMax),
          crowdUpdatedAt: now(),
          rating: 0,
          reviewCount: 0,
          menuUpdatedAt: now(),
          verification: "pending",
          submittedAt: now(),
        };
        set({ places: [optimistic, ...prev] });

        try {
          const saved = await apiClient.createPlace({ ...input, id });
          set((s) => ({
            places: s.places.map((p) => (p.id === id ? saved : p)),
          }));
          return saved.id;
        } catch (err) {
          set({ places: prev });
          notifyError(err, "Gagal mendaftarkan tempat baru");
          return null;
        }
      },

      editPlace: async (id, patch) => {
        const prev = get().places;
        try {
          const updated = await apiClient.updatePlace(id, patch);
          set((s) => ({
            places: s.places.map((p) => (p.id === id ? updated : p)),
          }));
          return true;
        } catch (err) {
          set({ places: prev });
          notifyError(err, "Gagal menyimpan perubahan tempat");
          return false;
        }
      },

      verifyPlace: async (id) => {
        const prev = get().places;
        set({
          places: prev.map((p) =>
            p.id === id ? { ...p, verification: "verified", verifiedAt: now(), rejectionReason: undefined } : p
          ),
        });
        try {
          const updated = await apiClient.verifyPlace(id, "verify");
          set((s) => ({ places: s.places.map((p) => (p.id === id ? updated : p)) }));
          return true;
        } catch (err) {
          set({ places: prev });
          notifyError(err, "Gagal memverifikasi tempat");
          return false;
        }
      },

      rejectPlace: async (id, reason) => {
        const prev = get().places;
        set({
          places: prev.map((p) => (p.id === id ? { ...p, verification: "rejected", rejectionReason: reason } : p)),
        });
        try {
          const updated = await apiClient.verifyPlace(id, "reject", reason);
          set((s) => ({ places: s.places.map((p) => (p.id === id ? updated : p)) }));
          return true;
        } catch (err) {
          set({ places: prev });
          notifyError(err, "Gagal menolak tempat");
          return false;
        }
      },

      updateCrowd: async (id, level) => {
        const prev = get().places;
        set({
          places: prev.map((p) => (p.id === id ? { ...p, crowdLevel: level, crowdUpdatedAt: now() } : p)),
        });
        try {
          const updated = await apiClient.updateCrowd(id, level);
          set((s) => ({ places: s.places.map((p) => (p.id === id ? updated : p)) }));
          return true;
        } catch (err) {
          set({ places: prev });
          notifyError(err, "Gagal memperbarui status keramaian");
          return false;
        }
      },

      updateMenu: async (id, menu) => {
        const prev = get().places;
        const prices = menu.map((m) => m.price);
        const computedMin = prices.length > 0 ? Math.min(...prices) : undefined;
        const computedMax = prices.length > 0 ? Math.max(...prices) : undefined;

        set({
          places: prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  menu,
                  menuUpdatedAt: now(),
                  ...(computedMin !== undefined && computedMax !== undefined
                    ? {
                        priceMin: computedMin,
                        priceMax: computedMax,
                        budgetLevel: budgetLevelFromPrice(computedMax),
                      }
                    : {}),
                }
              : p
          ),
        });

        try {
          const updated = await apiClient.updateMenu(id, menu);
          set((s) => ({ places: s.places.map((p) => (p.id === id ? updated : p)) }));
          return true;
        } catch (err) {
          set({ places: prev });
          notifyError(err, "Gagal memperbarui menu");
          return false;
        }
      },

      deletePlace: async (id) => {
        const prevPlaces = get().places;
        const prevFavs = get().favorites;
        const prevPlans = get().plans;
        set({
          places: prevPlaces.filter((p) => p.id !== id),
          favorites: prevFavs.filter((f) => f !== id),
          plans: prevPlans.filter((pl) => pl.placeId !== id),
        });
        try {
          await apiClient.deletePlace(id);
          return true;
        } catch (err) {
          set({ places: prevPlaces, favorites: prevFavs, plans: prevPlans });
          notifyError(err, "Gagal menghapus tempat");
          return false;
        }
      },

      resetDemo: async () => {
        try {
          await apiClient.resetDatabase();
          set({
            places: SEED_PLACES,
            preferences: DEFAULT_PREFERENCE,
            searchQuery: "",
            sort: "match",
            userLocation: USER_LOCATION,
            favorites: [],
            plans: [],
          });
          await get().syncFromBackend();
          return true;
        } catch (err) {
          notifyError(err, "Gagal mereset database demo (harus masuk sebagai Admin)");
          return false;
        }
      },

      _setHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: "cocokin-store",
      version: 4,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ hasHydrated: _h, isSyncing: _s, authChecked: _a, places: _p, ...rest }) => {
        void _h;
        void _s;
        void _a;
        void _p;
        return Object.fromEntries(
          Object.entries(rest).filter(([, v]) => typeof v !== "function")
        ) as Partial<AppState>;
      },
      migrate: (persistedState: unknown, version: number) => {
        if (!persistedState || typeof persistedState !== "object") return persistedState as AppState;
        const state = { ...(persistedState as Record<string, unknown>) };
        delete state.places;
        if (version < 4) {
          const loc = state.userLocation as { label?: string } | undefined;
          if (!loc || loc.label === "Blok M, Jakarta Selatan") {
            state.userLocation = USER_LOCATION;
          }
        }
        return state as unknown as AppState;
      },
      onRehydrateStorage: () => (state) => {
        state?._setHydrated(true);
        state?.syncFromBackend().catch(() => {});
      },
    }
  )
);

export const usePlace = (id: string | undefined) =>
  useAppStore((s) => s.places.find((p) => p.id === id));

/* ------------------------------ Toasts ------------------------------------ */

export interface Toast {
  id: string;
  message: string;
  tone?: "default" | "success" | "error";
}

interface ToastState {
  toasts: Toast[];
  show: (message: string, tone?: Toast["tone"]) => void;
  dismiss: (id: string) => void;
}

export const useToast = create<ToastState>()((set, get) => ({
  toasts: [],
  show: (message, tone = "default") => {
    const id = uid("t");
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
    setTimeout(() => get().dismiss(id), 2600);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
