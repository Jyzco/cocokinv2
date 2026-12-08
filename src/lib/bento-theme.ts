import type { Category, CrowdLevel, Place } from "./types";

export interface CategoryVisual {
  label: string;
  shortLabel: string;
  bg: string;
  fg: string;
  icon: string;
}

export const CAT_VISUAL: Record<Category, CategoryVisual> = {
  cafe: {
    label: "Cafe",
    shortLabel: "Cafe",
    bg: "var(--coral)",
    fg: "var(--ink)",
    icon: "/icons/cafe.webp",
  },
  nongkrong: {
    label: "Nongkrong",
    shortLabel: "Nongkrong",
    bg: "var(--yellow)",
    fg: "var(--ink)",
    icon: "/icons/work.webp",
  },
  makan: {
    label: "Resto & Makan",
    shortLabel: "Resto",
    bg: "var(--peri)",
    fg: "var(--white)",
    icon: "/icons/menu.webp",
  },
  wisata: {
    label: "Outdoor & Wisata",
    shortLabel: "Wisata",
    bg: "var(--sage)",
    fg: "var(--ink)",
    icon: "/icons/maps.webp",
  },
  rekreasi: {
    label: "Rekreasi",
    shortLabel: "Rekreasi",
    bg: "var(--ice)",
    fg: "var(--ink)",
    icon: "/icons/house.webp",
  },
};

export const CROWD_BENTO: Record<
  CrowdLevel,
  { label: string; short: string; bg: string; fg: string }
> = {
  low: { label: "Lengang", short: "Sepi", bg: "var(--ice)", fg: "var(--ink)" },
  medium: { label: "Kondusif", short: "Sedang", bg: "var(--yellow)", fg: "var(--ink)" },
  high: { label: "Ramai", short: "Ramai", bg: "var(--coral)", fg: "var(--ink)" },
};

export function getPlaceClayIcon(place: Pick<Place, "category" | "activities" | "atmospheres">): string {
  if (
    place.category === "cafe" &&
    (place.activities.includes("kerja") || place.atmospheres.includes("work-friendly"))
  ) {
    return "/icons/work.webp";
  }
  return CAT_VISUAL[place.category]?.icon ?? "/icons/cafe.webp";
}

export function formatRp(n: number): string {
  return "Rp " + n.toLocaleString("id-ID");
}

export function formatBudgetBadge(n: number): string {
  if (n >= 500_000) return "500k+";
  return `${Math.round(n / 1000)}k`;
}
