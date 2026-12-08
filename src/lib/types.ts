/**
 * CocokIn — Core domain types.
 * These mirror the entities described in the system spec:
 * Places, User Preference Filter, Saved Places (Favorites) and Visit Plans.
 */

export type Category = "cafe" | "nongkrong" | "makan" | "wisata" | "rekreasi";

export type Activity =
  | "kerja"
  | "belajar"
  | "nongkrong"
  | "makan"
  | "date"
  | "keluarga"
  | "healing"
  | "meeting";

export type Atmosphere =
  | "tenang"
  | "ramai"
  | "cozy"
  | "work-friendly"
  | "romantis"
  | "instagramable"
  | "family-friendly"
  | "alam";

export type Facility = "ac" | "wifi" | "colokan" | "outdoor" | "musholla" | "parkir";

export type CrowdLevel = "low" | "medium" | "high";

/** 1 = murah (< 25rb), 2 = sedang, 3 = agak mahal, 4 = premium */
export type BudgetLevel = 1 | 2 | 3 | 4;

export type VerificationStatus = "pending" | "verified" | "rejected";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface MenuItem {
  name: string;
  /** Price in IDR */
  price: number;
  group?: string;
}

export interface OpenHours {
  /** "HH:mm" 24h */
  open: string;
  /** "HH:mm" 24h. May be "24:00" for midnight close. */
  close: string;
}

export interface Place {
  id: string;
  name: string;
  category: Category;
  description: string;
  address: string;
  area: string;
  coords: Coordinates;

  /** Typical spend per person, IDR */
  priceMin: number;
  priceMax: number;
  budgetLevel: BudgetLevel;

  atmospheres: Atmosphere[];
  facilities: Facility[];
  /** Activities this place is well suited for */
  activities: Activity[];

  crowdLevel: CrowdLevel;
  /** ISO timestamp of the last crowd update */
  crowdUpdatedAt: string;

  rating: number;
  reviewCount: number;
  openHours: OpenHours;

  images: string[];
  /** Optional short vertical (9:16) preview video */
  videoUrl?: string;

  menu: MenuItem[];
  /** ISO timestamp of last menu/price update */
  menuUpdatedAt: string;

  verification: VerificationStatus;
  rejectionReason?: string;
  ownerAccountId?: string;
  ownerName?: string;
  vibe?: string;
  verifiedByAdminId?: string;
  verifiedByAdminName?: string;
  submittedAt?: string;
  verifiedAt?: string;
  phone?: string;
  website?: string;
  googleMapsUrl?: string;
}

/** The user's search preferences (Smart Filter). */
export interface UserPreference {
  activity: Activity | null;
  category: Category | null;
  /** Max spend per person in IDR */
  maxBudget: number;
  maxDistanceKm: number;
  atmospheres: Atmosphere[];
  facilities: Facility[];
}

export type VisitPlanStatus = "scheduled" | "completed" | "cancelled";

export interface VisitPlan {
  id: string;
  placeId: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm" */
  time: string;
  guests: number;
  status?: VisitPlanStatus;
  notes: string;
  createdAt: string;
}

export interface WeatherInfo {
  temperatureC: number;
  weatherCode: number;
  label: string;
  icon: string;
  fetchedAt: string;
}

export interface CrowdSlotForecast {
  time: string;
  label: "Lengang" | "Kondusif" | "Ramai";
  level: CrowdLevel;
  occupancyPct: number;
}

export type UserRole = "owner" | "admin";

export type AccountRole = "user" | "owner" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  phone: string;
  bio: string;
  avatarUrl: string;
  badge: string;
  joinedDate: string;
  currentLocation?: string;
  businessName?: string;
  ownerKtpNumber?: string;
  bankAccount?: string;
  staffId?: string;
  department?: string;
}

export interface NavigationRoute {
  routeId: string;
  estimatedDistanceKm: number;
  estimatedTimeMinutes: number;
  googleMapsUrl: string;
}

export interface Review {
  id: string;
  placeId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  visitType?: string;
  createdAt: string;
}

export interface PlaceStats {
  favoritesCount: number;
  plansCount: number;
  reviewsCount: number;
  averageRating: number;
  menuCount: number;
}

export interface PlaceUpdateInput {
  name?: string;
  category?: Category;
  description?: string;
  address?: string;
  area?: string;
  coords?: Coordinates;
  priceMin?: number;
  priceMax?: number;
  atmospheres?: Atmosphere[];
  facilities?: Facility[];
  activities?: Activity[];
  openHours?: OpenHours;
  images?: string[];
  videoUrl?: string;
  resubmit?: boolean;
}

export type SortOption = "match" | "distance" | "price" | "rating";

/** Breakdown of the suitability score, per criterion. */
export interface ScoreComponent {
  key: "category" | "activity" | "budget" | "distance" | "atmosphere" | "facilities";
  label: string;
  /** 0..1 */
  value: number;
  weight: number;
  detail: string;
}

export interface MatchResult {
  place: Place;
  /** 0..100 */
  score: number;
  distanceKm: number;
  components: ScoreComponent[];
  missingFacilities: Facility[];
  matchedAtmospheres: Atmosphere[];
}
