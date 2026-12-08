import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type {
  BudgetLevel,
  Coordinates,
  CrowdSlotForecast,
  NavigationRoute,
  OpenHours,
  Place,
} from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Rp 25rb / Rp 1,2jt style compact IDR format. */
export function formatRupiahShort(value: number): string {
  if (value >= 1_000_000) {
    const v = value / 1_000_000;
    return `Rp${v.toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  }
  if (value >= 1_000) return `Rp${Math.round(value / 1_000)}rb`;
  return `Rp${value}`;
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPriceRange(min: number, max: number): string {
  if (min === 0 && max === 0) return "Gratis";
  if (min === 0) return `Gratis – ${formatRupiahShort(max)}`;
  return `${formatRupiahShort(min)} – ${formatRupiahShort(max)}`;
}

export function budgetSymbol(level: BudgetLevel): string {
  return "$".repeat(level);
}

export function budgetLevelFromPrice(priceMax: number): BudgetLevel {
  if (priceMax <= 35_000) return 1;
  if (priceMax <= 90_000) return 2;
  if (priceMax <= 200_000) return 3;
  return 4;
}

/** Great-circle distance in kilometers (Haversine). */
export function haversineKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number, unit: "km" | "m" = "km"): string {
  if (unit === "m") {
    return `${Math.round(km * 1000).toLocaleString("id-ID")} m`;
  }
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function isOpenNow(hours: OpenHours, now = new Date()): boolean {
  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  const cur = now.getHours() * 60 + now.getMinutes();
  if (close <= open) return cur >= open || cur < close; // overnight
  return cur >= open && cur < close;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const s = Math.floor(diff / 1000);
  if (s < 60) return "baru saja";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  return `${d} hari lalu`;
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

/** Local "YYYY-MM-DD" (not UTC). */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDateLong(key: string): string {
  return parseDateKey(key).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function relativeDayLabel(key: string, now = new Date()): string {
  const today = parseDateKey(toDateKey(now)).getTime();
  const target = parseDateKey(key).getTime();
  const days = Math.round((target - today) / 86_400_000);
  if (days === 0) return "Hari ini";
  if (days === 1) return "Besok";
  if (days === -1) return "Kemarin";
  if (days > 1) return `${days} hari lagi`;
  return `${Math.abs(days)} hari lalu`;
}

export function googleMapsDirectionUrl(c: Coordinates, name?: string): string {
  void name;
  const dest = encodeURIComponent(`${c.lat},${c.lng}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
}

export function calculateNavigationRoute(
  origin: Coordinates,
  dest: Coordinates,
  placeName?: string
): NavigationRoute {
  const estimatedDistanceKm = haversineKm(origin, dest);
  const estimatedTimeMinutes = Math.max(2, Math.round(estimatedDistanceKm * 3.5));
  return {
    routeId: `route_${dest.lat.toFixed(4)}_${dest.lng.toFixed(4)}`,
    estimatedDistanceKm,
    estimatedTimeMinutes,
    googleMapsUrl: googleMapsDirectionUrl(dest, placeName),
  };
}

export function openStreetMapEmbedUrl(c: Coordinates, delta = 0.006): string {
  const bbox = `${c.lng - delta},${c.lat - delta},${c.lng + delta},${c.lat + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${c.lat},${c.lng}`;
}

export function estimateCrowdSlots(place: Place): CrowdSlotForecast[] {
  const isWorkOrCafe = place.category === "cafe" || place.activities.includes("kerja");
  const baseLevels: Array<{ time: string; level: CrowdSlotForecast["level"]; basePct: number }> = isWorkOrCafe
    ? [
        { time: "10:00", level: "low", basePct: 28 },
        { time: "14:00", level: "medium", basePct: 58 },
        { time: "17:00", level: "medium", basePct: 64 },
        { time: "20:00", level: "high", basePct: 84 },
      ]
    : place.category === "wisata" || place.category === "rekreasi"
    ? [
        { time: "10:00", level: "medium", basePct: 52 },
        { time: "14:00", level: "high", basePct: 80 },
        { time: "17:00", level: "medium", basePct: 62 },
        { time: "20:00", level: "low", basePct: 32 },
      ]
    : [
        { time: "10:00", level: "low", basePct: 24 },
        { time: "14:00", level: "medium", basePct: 54 },
        { time: "17:00", level: "high", basePct: 76 },
        { time: "20:00", level: "high", basePct: 88 },
      ];

  const shift = place.crowdLevel === "low" ? -8 : place.crowdLevel === "high" ? 8 : 0;

  return baseLevels.map((slot) => {
    const pct = Math.max(15, Math.min(95, slot.basePct + shift));
    const level: CrowdSlotForecast["level"] = pct < 42 ? "low" : pct < 72 ? "medium" : "high";
    const label: CrowdSlotForecast["label"] =
      level === "low" ? "Lengang" : level === "medium" ? "Kondusif" : "Ramai";
    return {
      time: slot.time,
      level,
      label,
      occupancyPct: pct,
    };
  });
}

export function describeBudgetFit(place: Place, maxBudget: number): string {
  if (place.priceMin === 0 && place.priceMax === 0) {
    return "Gratis masuk, sesuai semua budget";
  }
  if (place.priceMin <= maxBudget) {
    return `Budget pas (${formatRupiahShort(place.priceMin)} vs maks ${formatRupiahShort(maxBudget)})`;
  }
  return `Mulai ${formatRupiahShort(place.priceMin)}, di atas maks ${formatRupiahShort(maxBudget)}`;
}
