import {
  Briefcase,
  BookOpen,
  Users,
  UtensilsCrossed,
  Heart,
  Baby,
  Leaf,
  Presentation,
  Coffee,
  MessagesSquare,
  Soup,
  Mountain,
  FerrisWheel,
  Snowflake,
  Wifi,
  PlugZap,
  Trees,
  Landmark,
  Car,
  type LucideIcon,
} from "lucide-react";
import type {
  Activity,
  Atmosphere,
  Category,
  Coordinates,
  CrowdLevel,
  Facility,
  UserPreference,
} from "./types";

export const ACTIVITIES: { value: Activity; label: string; icon: LucideIcon }[] = [
  { value: "kerja", label: "Kerja / WFC", icon: Briefcase },
  { value: "belajar", label: "Belajar", icon: BookOpen },
  { value: "nongkrong", label: "Nongkrong", icon: Users },
  { value: "makan", label: "Makan", icon: UtensilsCrossed },
  { value: "date", label: "Date", icon: Heart },
  { value: "keluarga", label: "Keluarga", icon: Baby },
  { value: "healing", label: "Healing", icon: Leaf },
  { value: "meeting", label: "Meeting", icon: Presentation },
];

export const CATEGORIES: { value: Category; label: string; icon: LucideIcon }[] = [
  { value: "cafe", label: "Cafe", icon: Coffee },
  { value: "nongkrong", label: "Nongkrong", icon: MessagesSquare },
  { value: "makan", label: "Makan", icon: Soup },
  { value: "wisata", label: "Wisata", icon: Mountain },
  { value: "rekreasi", label: "Rekreasi", icon: FerrisWheel },
];

export const ATMOSPHERES: { value: Atmosphere; label: string; icon: string }[] = [
  { value: "tenang", label: "Tenang", icon: "volume_off" },
  { value: "ramai", label: "Ramai", icon: "celebration" },
  { value: "cozy", label: "Cozy", icon: "weekend" },
  { value: "work-friendly", label: "Work-friendly", icon: "laptop_mac" },
  { value: "romantis", label: "Romantis", icon: "favorite" },
  { value: "instagramable", label: "Instagramable", icon: "photo_camera" },
  { value: "family-friendly", label: "Ramah Keluarga", icon: "family_restroom" },
  { value: "alam", label: "Nuansa Alam", icon: "park" },
];

export const FACILITIES: { value: Facility; label: string; icon: LucideIcon }[] = [
  { value: "ac", label: "AC", icon: Snowflake },
  { value: "wifi", label: "WiFi", icon: Wifi },
  { value: "colokan", label: "Colokan", icon: PlugZap },
  { value: "outdoor", label: "Outdoor", icon: Trees },
  { value: "musholla", label: "Musholla", icon: Landmark },
  { value: "parkir", label: "Parkir", icon: Car },
];

export const CROWD_META: Record<
  CrowdLevel,
  { label: string; short: string; dot: string; text: string; bg: string; bars: number }
> = {
  low: { label: "Sepi", short: "Sepi", dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50", bars: 1 },
  medium: { label: "Sedang", short: "Sedang", dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50", bars: 2 },
  high: { label: "Ramai", short: "Ramai", dot: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50", bars: 3 },
};

export const labelOf = {
  activity: (v: Activity) => ACTIVITIES.find((a) => a.value === v)?.label ?? v,
  category: (v: Category) => CATEGORIES.find((c) => c.value === v)?.label ?? v,
  atmosphere: (v: Atmosphere) => ATMOSPHERES.find((a) => a.value === v)?.label ?? v,
  facility: (v: Facility) => FACILITIES.find((f) => f.value === v)?.label ?? v,
};

/** Default user location: Simpang Lima, Kota Semarang */
export const USER_LOCATION: Coordinates & { label: string } = {
  lat: -6.9904,
  lng: 110.4228,
  label: "Simpang Lima, Kota Semarang",
};

export const LOCATION_PRESETS: (Coordinates & { label: string; desc: string })[] = [
  { label: "Tembalang, Kota Semarang", desc: "Area kampus Undip, working space & kafe nugas", lat: -7.0520, lng: 110.4400 },
  { label: "Simpang Lima, Kota Semarang", desc: "Pusat kota, kuliner malam & cafe hits", lat: -6.9904, lng: 110.4228 },
  { label: "Kota Lama, Kota Semarang", desc: "Cagar budaya bersejarah & bistro estetik", lat: -6.9680, lng: 110.4280 },
  { label: "Gajahmungkur, Kota Semarang", desc: "Semarang Atas & resto vintage pemandangan bukit", lat: -7.0050, lng: 110.4180 },
  { label: "Blok M, Jakarta Selatan", desc: "Dekat MRT & M Bloc Space", lat: -6.2443, lng: 106.8004 },
  { label: "Senopati, Jakarta Selatan", desc: "Kawasan cafe hits & resto", lat: -6.2335, lng: 106.8125 },
  { label: "Kemang, Jakarta Selatan", desc: "Kedai kopi & lounge santai", lat: -6.275, lng: 106.816 },
  { label: "Tebet, Jakarta Selatan", desc: "Kuliner kaki lima & cafe terjangkau", lat: -6.23, lng: 106.85 },
  { label: "SCBD, Jakarta Selatan", desc: "Pusat bisnis & spot premium", lat: -6.225, lng: 106.808 },
  { label: "Bintaro, Tangerang Selatan", desc: "Pusat hiburan & mall keluarga", lat: -6.272, lng: 106.729 },
  { label: "Bogor Tengah, Kota Bogor", desc: "Sekitar Kebun Raya & kuliner adem", lat: -6.5976, lng: 106.7997 },
];

export interface FilterPreset {
  id: string;
  title: string;
  icon: string;
  desc: string;
  preference: Partial<UserPreference>;
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: "wfc",
    title: "Nugas & Kerja",
    icon: "laptop_mac",
    desc: "Colokan & WiFi kencang, suasana tenang",
    preference: {
      activity: "kerja",
      category: "cafe",
      maxBudget: 80_000,
      maxDistanceKm: 15,
      atmospheres: ["work-friendly", "tenang"],
      facilities: ["wifi", "colokan", "ac"],
    },
  },
  {
    id: "date",
    title: "Date Syahdu",
    icon: "favorite",
    desc: "Suasana romantis & estetik",
    preference: {
      activity: "date",
      category: null,
      maxBudget: 200_000,
      maxDistanceKm: 20,
      atmospheres: ["romantis", "cozy", "instagramable"],
      facilities: [],
    },
  },
  {
    id: "nongkrong",
    title: "Nongkrong Hemat",
    icon: "groups",
    desc: "Ramah kantong & seru bareng teman",
    preference: {
      activity: "nongkrong",
      category: "nongkrong",
      maxBudget: 40_000,
      maxDistanceKm: 15,
      atmospheres: ["ramai"],
      facilities: [],
    },
  },
  {
    id: "healing",
    title: "Healing Adem",
    icon: "park",
    desc: "Nuansa alam terbuka dan sejuk",
    preference: {
      activity: "healing",
      category: "wisata",
      maxBudget: 60_000,
      maxDistanceKm: 30,
      atmospheres: ["alam", "tenang"],
      facilities: ["outdoor"],
    },
  },
  {
    id: "keluarga",
    title: "Wisata Keluarga",
    icon: "family_restroom",
    desc: "Ramah anak, parkir luas, & musholla",
    preference: {
      activity: "keluarga",
      category: null,
      maxBudget: 150_000,
      maxDistanceKm: 25,
      atmospheres: ["family-friendly"],
      facilities: ["parkir", "musholla"],
    },
  },
];

export const BUDGET_RANGE = { min: 10_000, max: 500_000, step: 5_000 };
export const DISTANCE_RANGE = { min: 1, max: 30, step: 1 };

export const DEFAULT_PREFERENCE: UserPreference = {
  activity: null,
  category: null,
  maxBudget: 150_000,
  maxDistanceKm: 15,
  atmospheres: [],
  facilities: [],
};

/** Places scoring below this suitability are hidden from results. */
export const MIN_MATCH_SCORE = 45;

