/**
 * CocokIn Suitability Score engine.
 *
 * Pipeline per place:
 *   1. Hard constraints (exclusion): unverified, beyond max distance, cheapest item above
 *      budget, unrelated category, or covering < 50% of required facilities.
 *   2. Soft scoring: each *active* criterion yields a value in [0, 1] and has a weight.
 *      Criteria the user didn't specify are skipped and the weights re-normalised, so
 *      "92% cocok" always means "92% of what YOU asked for".
 *   3. Score = Σ(value × weight) / Σ(weight) × 100, then places below MIN_MATCH_SCORE are hidden.
 *   4. Rank by score desc, tie-break by rating desc then distance asc.
 */
import { MIN_MATCH_SCORE, USER_LOCATION, labelOf, DISTANCE_RANGE, BUDGET_RANGE } from "./constants";
import type {
  Activity,
  Atmosphere,
  Category,
  Coordinates,
  MatchResult,
  Place,
  ScoreComponent,
  SortOption,
  UserPreference,
} from "./types";
import { formatDistance, formatRupiahShort, haversineKm } from "./utils";

export const WEIGHTS = {
  category: 20,
  activity: 20,
  budget: 20,
  distance: 15,
  atmosphere: 15,
  facilities: 10,
} as const;

/** Partial credit for "neighbouring" categories (e.g. a cafe is decent for nongkrong). */
const CATEGORY_AFFINITY: Record<Category, Partial<Record<Category, number>>> = {
  cafe: { nongkrong: 0.6, makan: 0.4 },
  nongkrong: { cafe: 0.6, makan: 0.4, rekreasi: 0.3 },
  makan: { cafe: 0.4, nongkrong: 0.4 },
  wisata: { rekreasi: 0.6 },
  rekreasi: { wisata: 0.6, nongkrong: 0.3 },
};

/** Atmospheres that make a place implicitly suitable for an activity. */
const ACTIVITY_AFFINITY: Record<Activity, Atmosphere[]> = {
  kerja: ["work-friendly", "tenang"],
  belajar: ["tenang", "work-friendly"],
  nongkrong: ["ramai", "cozy"],
  makan: ["family-friendly", "cozy"],
  date: ["romantis", "cozy", "instagramable"],
  keluarga: ["family-friendly"],
  healing: ["alam", "tenang"],
  meeting: ["work-friendly", "tenang"],
};

export interface Evaluation {
  result: MatchResult;
  /** Human-readable reason if the place fails a hard constraint, else null. */
  excludedReason: string | null;
}

export function evaluatePlace(
  place: Place,
  pref: UserPreference,
  origin: Coordinates = USER_LOCATION
): Evaluation {
  const distanceKm = haversineKm(origin, place.coords);
  const components: ScoreComponent[] = [];
  let excludedReason: string | null = null;
  const exclude = (reason: string) => {
    if (!excludedReason) excludedReason = reason;
  };

  if (place.verification !== "verified") exclude("Belum terverifikasi");

  // --- Category -----------------------------------------------------------
  if (pref.category) {
    const value =
      place.category === pref.category ? 1 : CATEGORY_AFFINITY[pref.category][place.category] ?? 0;
    if (value === 0) exclude(`Bukan kategori ${labelOf.category(pref.category)}`);
    components.push({
      key: "category",
      label: "Kategori",
      value,
      weight: WEIGHTS.category,
      detail:
        value === 1
          ? `Sesuai: ${labelOf.category(place.category)}`
          : `${labelOf.category(place.category)} (mirip ${labelOf.category(pref.category)})`,
    });
  }

  // --- Activity -----------------------------------------------------------
  if (pref.activity) {
    let value: number;
    let detail: string;
    if (place.activities.includes(pref.activity)) {
      value = 1;
      detail = `Cocok untuk ${labelOf.activity(pref.activity).toLowerCase()}`;
    } else {
      const aff = ACTIVITY_AFFINITY[pref.activity];
      const overlap = aff.filter((a) => place.atmospheres.includes(a)).length;
      value = aff.length ? 0.5 * (overlap / aff.length) : 0;
      detail = value > 0 ? "Cukup mendukung aktivitasmu" : "Kurang cocok untuk aktivitas ini";
    }
    components.push({ key: "activity", label: "Aktivitas", value, weight: WEIGHTS.activity, detail });
  }

  // --- Budget (always active) --------------------------------------------
  {
    let value: number;
    let detail: string;
    if (place.priceMin > pref.maxBudget) {
      value = 0;
      detail = `Mulai ${formatRupiahShort(place.priceMin)}, di atas budget`;
      exclude(`Di atas budget ${formatRupiahShort(pref.maxBudget)}`);
    } else if (place.priceMax <= pref.maxBudget) {
      value = 1;
      detail = `Masuk budget (maks ${formatRupiahShort(place.priceMax)})`;
    } else {
      const span = Math.max(1, place.priceMax - place.priceMin);
      const affordable = (pref.maxBudget - place.priceMin) / span;
      value = 0.4 + 0.6 * affordable;
      detail = `Sebagian menu di atas ${formatRupiahShort(pref.maxBudget)}`;
    }
    components.push({ key: "budget", label: "Budget", value, weight: WEIGHTS.budget, detail });
  }

  // --- Distance (always active) ------------------------------------------
  {
    let value: number;
    if (distanceKm > pref.maxDistanceKm) {
      value = 0;
      exclude(`Lebih dari ${pref.maxDistanceKm} km`);
    } else {
      // Closer is better: 1.0 at your doorstep, 0.4 at the edge of your radius.
      value = 1 - 0.6 * (distanceKm / pref.maxDistanceKm);
    }
    components.push({
      key: "distance",
      label: "Jarak",
      value,
      weight: WEIGHTS.distance,
      detail: `${formatDistance(distanceKm)} dari lokasimu`,
    });
  }

  // --- Atmosphere (with real-time crowd adjustment) -------------------------
  const matchedAtmospheres = pref.atmospheres.filter((a) => place.atmospheres.includes(a));
  if (pref.atmospheres.length) {
    let value = matchedAtmospheres.length / pref.atmospheres.length;
    let detail = matchedAtmospheres.length
      ? `${matchedAtmospheres.length}/${pref.atmospheres.length} suasana sesuai`
      : "Suasana berbeda dari preferensimu";
    if (pref.atmospheres.includes("tenang") && place.crowdLevel === "high") {
      value *= 0.7;
      detail += " · sedang ramai sekarang";
    } else if (pref.atmospheres.includes("ramai") && place.crowdLevel === "low") {
      value *= 0.85;
      detail += " · sedang sepi sekarang";
    }
    components.push({ key: "atmosphere", label: "Suasana", value, weight: WEIGHTS.atmosphere, detail });
  }

  // --- Facilities -----------------------------------------------------------
  const missingFacilities = pref.facilities.filter((f) => !place.facilities.includes(f));
  if (pref.facilities.length) {
    const value = 1 - missingFacilities.length / pref.facilities.length;
    if (value < 0.5) exclude("Fasilitas utama tidak tersedia");
    components.push({
      key: "facilities",
      label: "Fasilitas",
      value,
      weight: WEIGHTS.facilities,
      detail: missingFacilities.length
        ? `Tidak ada: ${missingFacilities.map(labelOf.facility).join(", ")}`
        : "Semua fasilitas tersedia",
    });
  }

  const totalWeight = components.reduce((s, c) => s + c.weight, 0);
  const raw = components.reduce((s, c) => s + c.value * c.weight, 0) / (totalWeight || 1);
  const score = Math.round(raw * 100);

  if (!excludedReason && score < MIN_MATCH_SCORE) exclude("Tingkat kecocokan terlalu rendah");

  return {
    result: { place, score, distanceKm, components, missingFacilities, matchedAtmospheres },
    excludedReason,
  };
}

export function matchesQuery(place: Place, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    place.name,
    place.area,
    place.address,
    place.category,
    ...place.atmospheres,
    ...place.menu.map((m) => m.name),
  ]
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((token) => hay.includes(token));
}

const SORTERS: Record<SortOption, (a: MatchResult, b: MatchResult) => number> = {
  match: (a, b) =>
    b.score - a.score || b.place.rating - a.place.rating || a.distanceKm - b.distanceKm,
  distance: (a, b) => a.distanceKm - b.distanceKm,
  price: (a, b) => a.place.priceMin - b.place.priceMin || a.place.priceMax - b.place.priceMax,
  rating: (a, b) => b.place.rating - a.place.rating || b.score - a.score,
};

export function rankPlaces(
  places: Place[],
  pref: UserPreference,
  opts: { query?: string; sort?: SortOption; origin?: Coordinates } = {}
): MatchResult[] {
  return places
    .filter((p) => matchesQuery(p, opts.query ?? ""))
    .map((p) => evaluatePlace(p, pref, opts.origin))
    .filter((e) => e.excludedReason === null)
    .map((e) => e.result)
    .sort(SORTERS[opts.sort ?? "match"]);
}

/* -------------------------------------------------------------------------- */
/*  Fallback helper: which single tweak would unlock the most results?        */
/* -------------------------------------------------------------------------- */

export interface Relaxation {
  id: string;
  label: string;
  gained: number;
  patch: Partial<UserPreference>;
}

export function suggestRelaxations(
  places: Place[],
  pref: UserPreference,
  query = "",
  origin?: Coordinates
): Relaxation[] {
  const base = rankPlaces(places, pref, { query, origin }).length;
  const candidates: Omit<Relaxation, "gained">[] = [];

  if (pref.maxDistanceKm < DISTANCE_RANGE.max) {
    const next = Math.min(DISTANCE_RANGE.max, Math.max(pref.maxDistanceKm * 2, pref.maxDistanceKm + 5));
    candidates.push({ id: "distance", label: `Perluas jarak ke ${next} km`, patch: { maxDistanceKm: next } });
  }
  if (pref.maxBudget < BUDGET_RANGE.max) {
    const next = Math.min(BUDGET_RANGE.max, Math.round((pref.maxBudget * 2) / 5000) * 5000);
    candidates.push({ id: "budget", label: `Naikkan budget ke ${formatRupiahShort(next)}`, patch: { maxBudget: next } });
  }
  if (pref.category)
    candidates.push({ id: "category", label: "Semua kategori", patch: { category: null } });
  if (pref.activity)
    candidates.push({ id: "activity", label: "Abaikan jenis aktivitas", patch: { activity: null } });
  if (pref.facilities.length)
    candidates.push({ id: "facilities", label: "Hapus syarat fasilitas", patch: { facilities: [] } });
  if (pref.atmospheres.length)
    candidates.push({ id: "atmosphere", label: "Suasana apa saja", patch: { atmospheres: [] } });

  return candidates
    .map((c) => ({ ...c, gained: rankPlaces(places, { ...pref, ...c.patch }, { query, origin }).length - base }))
    .filter((c) => c.gained > 0)
    .sort((a, b) => b.gained - a.gained);
}

export function countActiveFilters(pref: UserPreference, defaults: UserPreference): number {
  let n = 0;
  if (pref.activity) n++;
  if (pref.category) n++;
  if (pref.maxBudget !== defaults.maxBudget) n++;
  if (pref.maxDistanceKm !== defaults.maxDistanceKm) n++;
  n += pref.atmospheres.length;
  n += pref.facilities.length;
  return n;
}
