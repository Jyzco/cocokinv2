import { getDatabase } from "./index";
import type {
  AccountRole,
  Activity,
  Atmosphere,
  AuthUser,
  Category,
  CrowdLevel,
  Facility,
  MenuItem,
  Place,
  PlaceStats,
  PlaceUpdateInput,
  Review,
  VerificationStatus,
  VisitPlan,
  VisitPlanStatus,
} from "@/lib/types";
import { SEED_PLACES } from "@/lib/mock-data";
import { budgetLevelFromPrice } from "@/lib/utils";
import { hashPassword } from "@/server/password";

export interface PlaceRow {
  id: string;
  name: string;
  category: Category;
  description: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  price_min: number;
  price_max: number;
  budget_level: number;
  crowd_level: CrowdLevel;
  crowd_updated_at: string;
  rating: number;
  review_count: number;
  open_time: string;
  close_time: string;
  video_url: string | null;
  menu_updated_at: string;
  verification: VerificationStatus;
  rejection_reason: string | null;
  owner_name: string | null;
  submitted_at: string | null;
  verified_at: string | null;
  phone: string | null;
  website: string | null;
  google_maps_url: string | null;
}

export function rowToPlace(
  row: PlaceRow,
  images: string[],
  atmospheres: Atmosphere[],
  facilities: Facility[],
  activities: Activity[],
  menu: MenuItem[]
): Place {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    address: row.address,
    area: row.area,
    coords: {
      lat: row.lat,
      lng: row.lng,
    },
    priceMin: row.price_min,
    priceMax: row.price_max,
    budgetLevel: row.budget_level as 1 | 2 | 3 | 4,
    atmospheres,
    facilities,
    activities,
    crowdLevel: row.crowd_level,
    crowdUpdatedAt: row.crowd_updated_at,
    rating: row.rating,
    reviewCount: row.review_count,
    openHours: {
      open: row.open_time,
      close: row.close_time,
    },
    images,
    videoUrl: row.video_url || undefined,
    menu,
    menuUpdatedAt: row.menu_updated_at,
    verification: row.verification,
    rejectionReason: row.rejection_reason || undefined,
    ownerName: row.owner_name || undefined,
    submittedAt: row.submitted_at || undefined,
    verifiedAt: row.verified_at || undefined,
    phone: row.phone || undefined,
    website: row.website || undefined,
    googleMapsUrl: row.google_maps_url || undefined,
  };
}

export class PlaceRepository {
  /** Check if database is empty and auto-seed if needed */
  static ensureSeeded() {
    const db = getDatabase();
    const countRow = db.prepare("SELECT COUNT(*) as count FROM places").get() as { count: number };
    if (countRow.count === 0) {
      this.seedInitialPlaces();
    }
    UserRepository.ensureSeededUsers();
    ReviewRepository.ensureSeededReviews();
  }

  static seedInitialPlaces() {
    const db = getDatabase();
    db.exec("BEGIN TRANSACTION;");
    try {
      // Clear existing data
      db.exec("DELETE FROM menu_items;");
      db.exec("DELETE FROM place_activities;");
      db.exec("DELETE FROM place_facilities;");
      db.exec("DELETE FROM place_atmospheres;");
      db.exec("DELETE FROM place_images;");
      db.exec("DELETE FROM places;");

      const insertPlace = db.prepare(`
        INSERT INTO places (
          id, name, category, description, address, area,
          lat, lng, price_min, price_max, budget_level,
          crowd_level, crowd_updated_at, rating, review_count,
          open_time, close_time, video_url, menu_updated_at,
          verification, rejection_reason, owner_name, submitted_at, verified_at,
          phone, website, google_maps_url
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?
        )
      `);

      const insertImage = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
      const insertAtmo = db.prepare("INSERT INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
      const insertFac = db.prepare("INSERT INTO place_facilities (place_id, facility) VALUES (?, ?)");
      const insertAct = db.prepare("INSERT INTO place_activities (place_id, activity) VALUES (?, ?)");
      const insertMenu = db.prepare(
        "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
      );

      for (const p of SEED_PLACES) {
        insertPlace.run(
          p.id,
          p.name,
          p.category,
          p.description,
          p.address,
          p.area,
          p.coords.lat,
          p.coords.lng,
          p.priceMin,
          p.priceMax,
          p.budgetLevel,
          p.crowdLevel,
          p.crowdUpdatedAt,
          p.rating,
          p.reviewCount,
          p.openHours.open,
          p.openHours.close,
          p.videoUrl || null,
          p.menuUpdatedAt,
          p.verification,
          p.rejectionReason || null,
          p.ownerName || null,
          p.submittedAt || null,
          p.verifiedAt || null,
          p.phone || null,
          p.website || null,
          p.googleMapsUrl || null
        );

        p.images.forEach((img, idx) => insertImage.run(p.id, img, idx));
        p.atmospheres.forEach((a) => insertAtmo.run(p.id, a));
        p.facilities.forEach((f) => insertFac.run(p.id, f));
        p.activities.forEach((act) => insertAct.run(p.id, act));
        p.menu.forEach((m, idx) => insertMenu.run(p.id, m.name, m.price, m.group || "Menu", idx));
      }

      db.exec("COMMIT;");
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static getAllPlaces(filters?: {
    category?: Category;
    verification?: VerificationStatus;
    search?: string;
  }): Place[] {
    this.ensureSeeded();
    const db = getDatabase();

    let sql = "SELECT * FROM places WHERE 1=1";
    const params: (string | number | null)[] = [];

    if (filters?.verification) {
      sql += " AND verification = ?";
      params.push(filters.verification);
    }
    if (filters?.category) {
      sql += " AND category = ?";
      params.push(filters.category);
    }
    if (filters?.search) {
      sql += " AND (name LIKE ? OR area LIKE ? OR description LIKE ?)";
      const term = `%${filters.search}%`;
      params.push(term, term, term);
    }

    sql += " ORDER BY created_at DESC";

    const rows = db.prepare(sql).all(...params) as unknown as PlaceRow[];
    if (rows.length === 0) return [];

    const imagesMap = new Map<string, string[]>();
    for (const r of db
      .prepare("SELECT place_id, image_url FROM place_images ORDER BY sort_order ASC, id ASC")
      .all() as { place_id: string; image_url: string }[]) {
      const list = imagesMap.get(r.place_id);
      if (list) list.push(r.image_url);
      else imagesMap.set(r.place_id, [r.image_url]);
    }

    const atmosMap = new Map<string, Atmosphere[]>();
    for (const r of db
      .prepare("SELECT place_id, atmosphere FROM place_atmospheres")
      .all() as { place_id: string; atmosphere: Atmosphere }[]) {
      const list = atmosMap.get(r.place_id);
      if (list) list.push(r.atmosphere);
      else atmosMap.set(r.place_id, [r.atmosphere]);
    }

    const facsMap = new Map<string, Facility[]>();
    for (const r of db
      .prepare("SELECT place_id, facility FROM place_facilities")
      .all() as { place_id: string; facility: Facility }[]) {
      const list = facsMap.get(r.place_id);
      if (list) list.push(r.facility);
      else facsMap.set(r.place_id, [r.facility]);
    }

    const actsMap = new Map<string, Activity[]>();
    for (const r of db
      .prepare("SELECT place_id, activity FROM place_activities")
      .all() as { place_id: string; activity: Activity }[]) {
      const list = actsMap.get(r.place_id);
      if (list) list.push(r.activity);
      else actsMap.set(r.place_id, [r.activity]);
    }

    const menuMap = new Map<string, MenuItem[]>();
    for (const r of db
      .prepare("SELECT place_id, name, price, item_group FROM menu_items ORDER BY sort_order ASC, id ASC")
      .all() as { place_id: string; name: string; price: number; item_group: string }[]) {
      const item: MenuItem = { name: r.name, price: r.price, group: r.item_group };
      const list = menuMap.get(r.place_id);
      if (list) list.push(item);
      else menuMap.set(r.place_id, [item]);
    }

    return rows.map((r) =>
      rowToPlace(
        r,
        imagesMap.get(r.id) ?? [],
        atmosMap.get(r.id) ?? [],
        facsMap.get(r.id) ?? [],
        actsMap.get(r.id) ?? [],
        menuMap.get(r.id) ?? []
      )
    );
  }

  static getPlaceById(id: string): Place | null {
    this.ensureSeeded();
    const db = getDatabase();
    const row = db.prepare("SELECT * FROM places WHERE id = ?").get(id) as unknown as PlaceRow | undefined;
    if (!row) return null;
    return this.populatePlaceRelations(db, row);
  }

  private static populatePlaceRelations(db: ReturnType<typeof getDatabase>, row: PlaceRow): Place {
    const images = (
      db
        .prepare("SELECT image_url FROM place_images WHERE place_id = ? ORDER BY sort_order ASC")
        .all(row.id) as { image_url: string }[]
    ).map((i) => i.image_url);

    const atmospheres = (
      db
        .prepare("SELECT atmosphere FROM place_atmospheres WHERE place_id = ?")
        .all(row.id) as { atmosphere: Atmosphere }[]
    ).map((a) => a.atmosphere);

    const facilities = (
      db
        .prepare("SELECT facility FROM place_facilities WHERE place_id = ?")
        .all(row.id) as { facility: Facility }[]
    ).map((f) => f.facility);

    const activities = (
      db
        .prepare("SELECT activity FROM place_activities WHERE place_id = ?")
        .all(row.id) as { activity: Activity }[]
    ).map((a) => a.activity);

    const menu = (
      db
        .prepare(
          "SELECT name, price, item_group FROM menu_items WHERE place_id = ? ORDER BY sort_order ASC, id ASC"
        )
        .all(row.id) as { name: string; price: number; item_group: string }[]
    ).map((m) => ({ name: m.name, price: m.price, group: m.item_group }));

    return rowToPlace(row, images, atmospheres, facilities, activities, menu);
  }

  static createPlace(place: {
    id: string;
    name: string;
    category: Category;
    description: string;
    address: string;
    area: string;
    coords: { lat: number; lng: number };
    priceMin: number;
    priceMax: number;
    atmospheres: Atmosphere[];
    facilities: Facility[];
    activities: Activity[];
    crowdLevel: CrowdLevel;
    openHours: { open: string; close: string };
    images: string[];
    videoUrl?: string;
    menu: MenuItem[];
    ownerName?: string;
  }): Place {
    const db = getDatabase();
    const now = new Date().toISOString();
    const budgetLevel = budgetLevelFromPrice(place.priceMax);

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare(`
        INSERT INTO places (
          id, name, category, description, address, area,
          lat, lng, price_min, price_max, budget_level,
          crowd_level, crowd_updated_at, rating, review_count,
          open_time, close_time, video_url, menu_updated_at,
          verification, owner_name, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, 'pending', ?, ?)
      `).run(
        place.id,
        place.name,
        place.category,
        place.description,
        place.address,
        place.area,
        place.coords.lat,
        place.coords.lng,
        place.priceMin,
        place.priceMax,
        budgetLevel,
        place.crowdLevel,
        now,
        place.openHours.open,
        place.openHours.close,
        place.videoUrl || null,
        now,
        place.ownerName || null,
        now
      );

      const insertImg = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
      place.images.forEach((img, i) => insertImg.run(place.id, img, i));

      const insertAtmo = db.prepare("INSERT INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
      place.atmospheres.forEach((a) => insertAtmo.run(place.id, a));

      const insertFac = db.prepare("INSERT INTO place_facilities (place_id, facility) VALUES (?, ?)");
      place.facilities.forEach((f) => insertFac.run(place.id, f));

      const insertAct = db.prepare("INSERT INTO place_activities (place_id, activity) VALUES (?, ?)");
      place.activities.forEach((act) => insertAct.run(place.id, act));

      const insertMenu = db.prepare(
        "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
      );
      place.menu.forEach((m, idx) => insertMenu.run(place.id, m.name, m.price, m.group || "Menu", idx));

      db.exec("COMMIT;");
      return this.getPlaceById(place.id)!;
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static updateVerification(id: string, status: "verified" | "rejected", reason?: string) {
    const db = getDatabase();
    const now = new Date().toISOString();
    if (status === "verified") {
      db.prepare(
        "UPDATE places SET verification = 'verified', verified_at = ?, rejection_reason = NULL WHERE id = ?"
      ).run(now, id);
    } else {
      db.prepare(
        "UPDATE places SET verification = 'rejected', rejection_reason = ? WHERE id = ?"
      ).run(reason || "Tidak memenuhi standar kurasi CocokIn", id);
    }
    return this.getPlaceById(id);
  }

  static updateCrowd(id: string, level: CrowdLevel) {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare("UPDATE places SET crowd_level = ?, crowd_updated_at = ? WHERE id = ?").run(level, now, id);
    return this.getPlaceById(id);
  }

  static updateMenu(id: string, menu: MenuItem[]) {
    const db = getDatabase();
    const now = new Date().toISOString();

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare("DELETE FROM menu_items WHERE place_id = ?").run(id);
      const insert = db.prepare(
        "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
      );
      menu.forEach((m, idx) => insert.run(id, m.name, m.price, m.group || "Menu", idx));

      if (menu.length > 0) {
        const prices = menu.map((m) => m.price);
        const priceMin = Math.min(...prices);
        const priceMax = Math.max(...prices);
        const budgetLevel = budgetLevelFromPrice(priceMax);
        db.prepare(
          "UPDATE places SET menu_updated_at = ?, price_min = ?, price_max = ?, budget_level = ? WHERE id = ?"
        ).run(now, priceMin, priceMax, budgetLevel, id);
      } else {
        db.prepare("UPDATE places SET menu_updated_at = ? WHERE id = ?").run(now, id);
      }

      db.exec("COMMIT;");
      return this.getPlaceById(id);
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static updatePlace(id: string, patch: PlaceUpdateInput): Place | null {
    const existing = this.getPlaceById(id);
    if (!existing) return null;

    const db = getDatabase();
    const now = new Date().toISOString();
    const nextPriceMin = patch.priceMin ?? existing.priceMin;
    const nextPriceMax = patch.priceMax ?? existing.priceMax;
    const nextBudget = budgetLevelFromPrice(nextPriceMax);

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare(`
        UPDATE places SET
          name = ?,
          category = ?,
          description = ?,
          address = ?,
          area = ?,
          lat = ?,
          lng = ?,
          price_min = ?,
          price_max = ?,
          budget_level = ?,
          open_time = ?,
          close_time = ?,
          video_url = ?,
          verification = ?,
          rejection_reason = ?,
          submitted_at = ?
        WHERE id = ?
      `).run(
        patch.name ?? existing.name,
        patch.category ?? existing.category,
        patch.description ?? existing.description,
        patch.address ?? existing.address,
        patch.area ?? existing.area,
        patch.coords?.lat ?? existing.coords.lat,
        patch.coords?.lng ?? existing.coords.lng,
        nextPriceMin,
        nextPriceMax,
        nextBudget,
        patch.openHours?.open ?? existing.openHours.open,
        patch.openHours?.close ?? existing.openHours.close,
        patch.videoUrl !== undefined ? patch.videoUrl || null : existing.videoUrl || null,
        patch.resubmit ? "pending" : existing.verification,
        patch.resubmit ? null : existing.rejectionReason || null,
        patch.resubmit ? now : existing.submittedAt || null,
        id
      );

      if (patch.images !== undefined) {
        db.prepare("DELETE FROM place_images WHERE place_id = ?").run(id);
        const insertImg = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
        patch.images.forEach((img, i) => insertImg.run(id, img, i));
      }

      if (patch.atmospheres !== undefined) {
        db.prepare("DELETE FROM place_atmospheres WHERE place_id = ?").run(id);
        const insertAtmo = db.prepare("INSERT INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
        patch.atmospheres.forEach((a) => insertAtmo.run(id, a));
      }

      if (patch.facilities !== undefined) {
        db.prepare("DELETE FROM place_facilities WHERE place_id = ?").run(id);
        const insertFac = db.prepare("INSERT INTO place_facilities (place_id, facility) VALUES (?, ?)");
        patch.facilities.forEach((f) => insertFac.run(id, f));
      }

      if (patch.activities !== undefined) {
        db.prepare("DELETE FROM place_activities WHERE place_id = ?").run(id);
        const insertAct = db.prepare("INSERT INTO place_activities (place_id, activity) VALUES (?, ?)");
        patch.activities.forEach((act) => insertAct.run(id, act));
      }

      db.exec("COMMIT;");
      return this.getPlaceById(id);
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static getPlaceStats(id: string): PlaceStats | null {
    const place = this.getPlaceById(id);
    if (!place) return null;
    const db = getDatabase();
    const favRow = db.prepare("SELECT COUNT(*) as c FROM favorites WHERE place_id = ?").get(id) as { c: number };
    const planRow = db.prepare("SELECT COUNT(*) as c FROM visit_plans WHERE place_id = ?").get(id) as { c: number };
    const revRow = db.prepare("SELECT COUNT(*) as c FROM reviews WHERE place_id = ?").get(id) as { c: number };
    return {
      favoritesCount: favRow.c,
      plansCount: planRow.c,
      reviewsCount: Math.max(place.reviewCount, revRow.c),
      averageRating: place.rating,
      menuCount: place.menu.length,
    };
  }

  static deletePlace(id: string) {
    const db = getDatabase();
    db.prepare("DELETE FROM places WHERE id = ?").run(id);
    return true;
  }
}

export class FavoriteRepository {
  static getFavorites(userId = "default_user"): string[] {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const rows = db.prepare("SELECT place_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC").all(userId) as {
      place_id: string;
    }[];
    return rows.map((r) => r.place_id);
  }

  static toggleFavorite(placeId: string, userId = "default_user"): { favorited: boolean } {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const existing = db
      .prepare("SELECT id FROM favorites WHERE user_id = ? AND place_id = ?")
      .get(userId, placeId);

    if (existing) {
      db.prepare("DELETE FROM favorites WHERE user_id = ? AND place_id = ?").run(userId, placeId);
      return { favorited: false };
    } else {
      db.prepare("INSERT INTO favorites (user_id, place_id) VALUES (?, ?)").run(userId, placeId);
      return { favorited: true };
    }
  }
}

export class PlanRepository {
  static getPlans(userId = "default_user"): VisitPlan[] {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const rows = db
      .prepare(
        "SELECT id, place_id, visit_date, visit_time, number_of_people, status, notes, created_at FROM visit_plans WHERE user_id = ? ORDER BY visit_date ASC, visit_time ASC"
      )
      .all(userId) as {
      id: string;
      place_id: string;
      visit_date: string;
      visit_time: string;
      number_of_people: number | null;
      status: string | null;
      notes: string | null;
      created_at: string;
    }[];

    return rows.map((r) => ({
      id: r.id,
      placeId: r.place_id,
      date: r.visit_date,
      time: r.visit_time,
      guests: typeof r.number_of_people === "number" && r.number_of_people > 0 ? r.number_of_people : 2,
      status:
        r.status === "completed" || r.status === "cancelled"
          ? (r.status as VisitPlanStatus)
          : "scheduled",
      notes: r.notes || "",
      createdAt: r.created_at,
    }));
  }

  static createPlan(plan: VisitPlan, userId = "default_user"): VisitPlan {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const guests = Math.max(1, Math.min(20, Math.round(plan.guests ?? 2)));
    const status: VisitPlanStatus = plan.status ?? "scheduled";
    db.prepare(`
      INSERT INTO visit_plans (id, user_id, place_id, visit_date, visit_time, number_of_people, status, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(plan.id, userId, plan.placeId, plan.date, plan.time, guests, status, plan.notes, plan.createdAt);
    return { ...plan, guests, status };
  }

  static updatePlan(id: string, patch: Partial<VisitPlan>): boolean {
    const db = getDatabase();
    const sets: string[] = [];
    const params: Array<string | number> = [];

    if (patch.date !== undefined) {
      sets.push("visit_date = ?");
      params.push(patch.date);
    }
    if (patch.time !== undefined) {
      sets.push("visit_time = ?");
      params.push(patch.time);
    }
    if (patch.guests !== undefined) {
      sets.push("number_of_people = ?");
      params.push(Math.max(1, Math.min(20, Math.round(patch.guests))));
    }
    if (patch.status !== undefined) {
      sets.push("status = ?");
      params.push(patch.status);
    }
    if (patch.notes !== undefined) {
      sets.push("notes = ?");
      params.push(patch.notes);
    }

    if (sets.length === 0) return false;
    params.push(id);

    db.prepare(`UPDATE visit_plans SET ${sets.join(", ")} WHERE id = ?`).run(...params);
    return true;
  }

  static deletePlan(id: string): boolean {
    const db = getDatabase();
    db.prepare("DELETE FROM visit_plans WHERE id = ?").run(id);
    return true;
  }
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: AccountRole;
  phone: string;
  bio: string;
  avatar_url: string;
  badge: string;
  joined_date: string;
}

function rowToAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    badge: row.badge,
    joinedDate: row.joined_date,
  };
}

export const DEMO_AVATARS = {
  explorer: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
  owner: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  admin: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
} as const;

export class UserRepository {
  static ensureSeededUsers() {
    const db = getDatabase();
    const countRow = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
    if (countRow.count > 0) return;

    const demoPass = hashPassword("cocokin123");
    const insert = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, phone, bio, avatar_url, badge, joined_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insert.run(
      "u_explorer",
      "Budi Santoso",
      "budi@cocokin.id",
      demoPass,
      "user",
      "+62 812-9876-5432",
      "Penikmat kopi manual brew & tempat tenang untuk WFC di Jaksel.",
      DEMO_AVATARS.explorer,
      "CocokIn Pro Explorer",
      "Maret 2024"
    );
    insert.run(
      "u_owner",
      "Rina Kartika",
      "owner@cocokin.id",
      demoPass,
      "owner",
      "+62 811-2233-4455",
      "Pengelola coffee shop & creative space di kawasan Jakarta Selatan.",
      DEMO_AVATARS.owner,
      "Verified Partner",
      "Januari 2024"
    );
    insert.run(
      "u_admin",
      "Admin Kurator",
      "admin@cocokin.id",
      demoPass,
      "admin",
      "+62 813-0000-1111",
      "Tim kurator kualitas dan verifikasi tempat CocokIn.",
      DEMO_AVATARS.admin,
      "Admin Kurator",
      "Januari 2024"
    );
  }

  static getById(id: string): AuthUser | null {
    this.ensureSeededUsers();
    const db = getDatabase();
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as unknown as UserRow | undefined;
    return row ? rowToAuthUser(row) : null;
  }

  static getByEmailWithHash(email: string): (AuthUser & { passwordHash: string }) | null {
    this.ensureSeededUsers();
    const db = getDatabase();
    const row = db
      .prepare("SELECT * FROM users WHERE lower(email) = lower(?)")
      .get(email.trim()) as unknown as UserRow | undefined;
    if (!row) return null;
    return { ...rowToAuthUser(row), passwordHash: row.password_hash };
  }

  static getByDemoRole(role: AccountRole): AuthUser | null {
    this.ensureSeededUsers();
    const db = getDatabase();
    const row = db.prepare("SELECT * FROM users WHERE role = ? LIMIT 1").get(role) as unknown as UserRow | undefined;
    return row ? rowToAuthUser(row) : null;
  }

  static createUser(input: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: AccountRole;
    avatarUrl?: string;
  }): AuthUser {
    this.ensureSeededUsers();
    const db = getDatabase();
    const badge = input.role === "owner" ? "Mitra Tempat" : "CocokIn Explorer";
    const joinedDate = new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    const avatarUrl = input.avatarUrl || DEMO_AVATARS.explorer;

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, phone, bio, avatar_url, badge, joined_date)
      VALUES (?, ?, ?, ?, ?, '', 'Pengguna baru CocokIn', ?, ?, ?)
    `).run(input.id, input.name.trim(), input.email.trim().toLowerCase(), input.passwordHash, input.role, avatarUrl, badge, joinedDate);

    return this.getById(input.id)!;
  }

  static updateProfile(
    id: string,
    patch: Partial<Pick<AuthUser, "name" | "phone" | "bio" | "avatarUrl">>
  ): AuthUser | null {
    const existing = this.getById(id);
    if (!existing) return null;
    const db = getDatabase();
    db.prepare(`
      UPDATE users SET name = ?, phone = ?, bio = ?, avatar_url = ? WHERE id = ?
    `).run(
      patch.name ?? existing.name,
      patch.phone ?? existing.phone,
      patch.bio ?? existing.bio,
      patch.avatarUrl ?? existing.avatarUrl,
      id
    );
    return this.getById(id);
  }
}

interface ReviewRow {
  id: string;
  place_id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  rating: number;
  comment: string;
  visit_type: string | null;
  created_at: string;
}

function rowToReview(r: ReviewRow): Review {
  return {
    id: r.id,
    placeId: r.place_id,
    userId: r.user_id,
    userName: r.user_name,
    userAvatar: r.user_avatar || undefined,
    rating: r.rating,
    comment: r.comment,
    visitType: r.visit_type || undefined,
    createdAt: r.created_at,
  };
}

export class ReviewRepository {
  static ensureSeededReviews() {
    const db = getDatabase();
    const countRow = db.prepare("SELECT COUNT(*) as count FROM reviews").get() as { count: number };
    if (countRow.count > 0) return;

    const seeds = [
      {
        id: "rev_1",
        placeId: "p-kopi-senja",
        userId: "u_explorer",
        userName: "Budi Santoso",
        userAvatar: DEMO_AVATARS.explorer,
        rating: 5,
        comment: "WiFi stabil banget buat meeting online, colokan ada di hampir tiap meja dan kopinya konsisten enak.",
        visitType: "Kerja / WFC",
        createdAt: new Date(Date.now() - 86_400_000 * 2).toISOString(),
      },
      {
        id: "rev_2",
        placeId: "p-ruang-temu",
        userId: "u_owner",
        userName: "Rina Kartika",
        userAvatar: DEMO_AVATARS.owner,
        rating: 5,
        comment: "Pencahayaan hangat, tempat duduk nyaman buat kerja seharian maupun ngobrol santai sore hari.",
        visitType: "Belajar",
        createdAt: new Date(Date.now() - 86_400_000 * 4).toISOString(),
      },
      {
        id: "rev_3",
        placeId: "p-taman-literasi",
        userId: "u_explorer",
        userName: "Budi Santoso",
        userAvatar: DEMO_AVATARS.explorer,
        rating: 5,
        comment: "Spot paling adem di Blok M buat baca buku atau healing sore tanpa harus keluar biaya besar.",
        visitType: "Healing",
        createdAt: new Date(Date.now() - 86_400_000 * 5).toISOString(),
      },
    ];

    const insert = db.prepare(`
      INSERT INTO reviews (id, place_id, user_id, user_name, user_avatar, rating, comment, visit_type, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const s of seeds) {
      const exists = db.prepare("SELECT 1 FROM places WHERE id = ?").get(s.placeId);
      if (exists) {
        insert.run(s.id, s.placeId, s.userId, s.userName, s.userAvatar, s.rating, s.comment, s.visitType, s.createdAt);
      }
    }
  }

  static getByPlaceId(placeId: string): Review[] {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const rows = db
      .prepare("SELECT * FROM reviews WHERE place_id = ? ORDER BY created_at DESC")
      .all(placeId) as unknown as ReviewRow[];
    return rows.map(rowToReview);
  }

  static createReview(input: {
    placeId: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    rating: number;
    comment: string;
    visitType?: string;
  }): { review: Review; place: Place } | null {
    const place = PlaceRepository.getPlaceById(input.placeId);
    if (!place) return null;

    const db = getDatabase();
    const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare(`
        INSERT INTO reviews (id, place_id, user_id, user_name, user_avatar, rating, comment, visit_type, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        input.placeId,
        input.userId,
        input.userName,
        input.userAvatar || null,
        input.rating,
        input.comment,
        input.visitType || null,
        now
      );

      const newCount = place.reviewCount + 1;
      const newRating = Number((((place.rating * place.reviewCount) + input.rating) / newCount).toFixed(1));
      db.prepare("UPDATE places SET rating = ?, review_count = ? WHERE id = ?").run(
        newRating,
        newCount,
        input.placeId
      );

      db.exec("COMMIT;");
      const row = db.prepare("SELECT * FROM reviews WHERE id = ?").get(id) as unknown as ReviewRow;
      const updatedPlace = PlaceRepository.getPlaceById(input.placeId)!;
      return { review: rowToReview(row), place: updatedPlace };
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static deleteReview(
    reviewId: string,
    requesterId: string,
    isAdmin: boolean
  ): { deleted: boolean; forbidden?: boolean; place?: Place } {
    const db = getDatabase();
    const row = db.prepare("SELECT * FROM reviews WHERE id = ?").get(reviewId) as unknown as ReviewRow | undefined;
    if (!row) return { deleted: false };

    if (!isAdmin && row.user_id !== requesterId) {
      return { deleted: false, forbidden: true };
    }

    const place = PlaceRepository.getPlaceById(row.place_id);
    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare("DELETE FROM reviews WHERE id = ?").run(reviewId);
      if (place) {
        const nextCount = Math.max(0, place.reviewCount - 1);
        const nextRating =
          nextCount === 0
            ? 0
            : Math.min(5, Math.max(0, Number((((place.rating * place.reviewCount) - row.rating) / nextCount).toFixed(1))));
        db.prepare("UPDATE places SET rating = ?, review_count = ? WHERE id = ?").run(
          nextRating,
          nextCount,
          place.id
        );
      }
      db.exec("COMMIT;");
      return { deleted: true, place: PlaceRepository.getPlaceById(row.place_id) ?? undefined };
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }
}
