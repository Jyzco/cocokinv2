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
  UserPreference,
  VerificationStatus,
  VisitPlan,
  VisitPlanStatus,
} from "@/lib/types";
import { SEED_PLACES } from "@/lib/mock-data";
import { budgetLevelFromPrice } from "@/lib/utils";
import { hashPassword } from "@/server/password";

export interface PlaceRow {
  id: string;
  owner_account_id: string;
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
  vibe: string;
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
  menu: MenuItem[],
  verMeta?: { adminId?: string; adminName?: string }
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
    ownerAccountId: row.owner_account_id,
    ownerName: row.owner_name || undefined,
    vibe: row.vibe || atmospheres.join(", "),
    verifiedByAdminId: verMeta?.adminId,
    verifiedByAdminName: verMeta?.adminName,
    submittedAt: row.submitted_at || undefined,
    verifiedAt: row.verified_at || undefined,
    phone: row.phone || undefined,
    website: row.website || undefined,
    googleMapsUrl: row.google_maps_url || undefined,
  };
}

export const DEMO_AVATARS = {
  explorer: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
  owner: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  admin: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
} as const;

interface UserAccountRow {
  user_account_id: string;
  username: string;
  email: string;
  password_hash: string;
  phone_number: string;
  current_location: string;
  bio: string;
  avatar_url: string;
  badge: string;
  joined_date: string;
}

interface OwnerAccountRow {
  owner_account_id: string;
  owner_username: string;
  owner_email: string;
  owner_password: string;
  owner_phone_number: string;
  business_name: string;
  owner_ktp_number: string;
  bank_account: string;
  bio: string;
  avatar_url: string;
  badge: string;
  joined_date: string;
}

interface AdminAccountRow {
  admin_account_id: string;
  admin_username: string;
  admin_email: string;
  admin_password: string;
  admin_phone_number: string;
  staff_id: string;
  department: string;
  bio: string;
  avatar_url: string;
  badge: string;
  joined_date: string;
}

function userRowToAuth(row: UserAccountRow): AuthUser {
  return {
    id: row.user_account_id,
    name: row.username,
    email: row.email,
    role: "user",
    phone: row.phone_number,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    badge: row.badge,
    joinedDate: row.joined_date,
    currentLocation: row.current_location,
  };
}

function ownerRowToAuth(row: OwnerAccountRow): AuthUser {
  return {
    id: row.owner_account_id,
    name: row.owner_username,
    email: row.owner_email,
    role: "owner",
    phone: row.owner_phone_number,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    badge: row.badge,
    joinedDate: row.joined_date,
    businessName: row.business_name,
    ownerKtpNumber: row.owner_ktp_number,
    bankAccount: row.bank_account,
  };
}

function adminRowToAuth(row: AdminAccountRow): AuthUser {
  return {
    id: row.admin_account_id,
    name: row.admin_username,
    email: row.admin_email,
    role: "admin",
    phone: row.admin_phone_number,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    badge: row.badge,
    joinedDate: row.joined_date,
    staffId: row.staff_id,
    department: row.department,
  };
}

export class UserRepository {
  static ensureSeededUsers() {
    const db = getDatabase();
    const demoPass = hashPassword("cocokin123");

    const insUser = db.prepare(`
      INSERT OR IGNORE INTO user_accounts (
        user_account_id, username, email, password_hash, phone_number,
        current_location, bio, avatar_url, badge, joined_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insUser.run(
      "default_user",
      "Pengunjung Tamu",
      "guest@cocokin.id",
      "guest-disabled",
      "",
      "Simpang Lima, Kota Semarang",
      "Akun pengunjung tamu CocokIn.",
      "",
      "Tamu",
      "2024"
    );

    const realUserCount = (
      db
        .prepare(
          "SELECT COUNT(*) as count FROM user_accounts WHERE password_hash NOT IN ('guest-disabled', 'companion-no-login')"
        )
        .get() as { count: number }
    ).count;

    if (realUserCount === 0) {
      insUser.run(
        "u_explorer",
        "Budi Santoso",
        "budi@cocokin.id",
        demoPass,
        "+62 812-9876-5432",
        "Simpang Lima, Kota Semarang",
        "Penikmat kopi manual brew & tempat tenang untuk WFC di Jaksel.",
        DEMO_AVATARS.explorer,
        "CocokIn Pro Explorer",
        "Maret 2024"
      );
    }

    const ownerCount = (db.prepare("SELECT COUNT(*) as count FROM owner_accounts").get() as { count: number }).count;
    if (ownerCount === 0) {
      db.prepare(`
        INSERT OR IGNORE INTO owner_accounts (
          owner_account_id, owner_username, owner_email, owner_password, owner_phone_number,
          business_name, owner_ktp_number, bank_account, bio, avatar_url, badge, joined_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        "u_owner",
        "Rina Kartika",
        "owner@cocokin.id",
        demoPass,
        "+62 811-2233-4455",
        "Kartika Hospitality Group",
        "3374015204950001",
        "BCA 0091283746 a.n. Rina Kartika",
        "Pengelola coffee shop & creative space di kawasan Jakarta Selatan.",
        DEMO_AVATARS.owner,
        "Verified Partner",
        "Januari 2024"
      );
    }

    const adminCount = (db.prepare("SELECT COUNT(*) as count FROM admin_accounts").get() as { count: number }).count;
    if (adminCount === 0) {
      db.prepare(`
        INSERT OR IGNORE INTO admin_accounts (
          admin_account_id, admin_username, admin_email, admin_password, admin_phone_number,
          staff_id, department, bio, avatar_url, badge, joined_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        "u_admin",
        "Admin Kurator",
        "admin@cocokin.id",
        demoPass,
        "+62 813-0000-1111",
        "STF-CCK-001",
        "Kurasi & Verifikasi Tempat",
        "Tim kurator kualitas dan verifikasi tempat CocokIn.",
        DEMO_AVATARS.admin,
        "Admin Kurator",
        "Januari 2024"
      );
    }
  }

  static getDefaultOwnerId(): string {
    this.ensureSeededUsers();
    const db = getDatabase();
    const row = db
      .prepare("SELECT owner_account_id FROM owner_accounts ORDER BY CASE WHEN owner_account_id = 'u_owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1")
      .get() as { owner_account_id: string } | undefined;
    return row?.owner_account_id ?? "u_owner";
  }

  /**
   * Ensures an actor (User, PlaceOwner, or Admin) has a row in `user_accounts`
   * so Favorites, VisitPlans, and Preferences obey strict SQLite FK constraints.
   */
  static ensureExplorerProfileForActor(actorId: string): string {
    this.ensureSeededUsers();
    const safeId = actorId && actorId.trim() ? actorId.trim() : "default_user";
    const db = getDatabase();

    const existingUser = db
      .prepare("SELECT user_account_id FROM user_accounts WHERE user_account_id = ?")
      .get(safeId) as { user_account_id: string } | undefined;
    if (existingUser) return existingUser.user_account_id;

    const ownerRow = db
      .prepare("SELECT owner_username, owner_phone_number, avatar_url FROM owner_accounts WHERE owner_account_id = ?")
      .get(safeId) as { owner_username: string; owner_phone_number: string; avatar_url: string } | undefined;

    if (ownerRow) {
      db.prepare(`
        INSERT OR IGNORE INTO user_accounts (
          user_account_id, username, email, password_hash, phone_number,
          current_location, bio, avatar_url, badge, joined_date
        ) VALUES (?, ?, ?, 'companion-no-login', ?, 'Simpang Lima, Kota Semarang', '', ?, 'Mitra Tempat', '')
      `).run(safeId, ownerRow.owner_username, `actor+${safeId}@cocokin.local`, ownerRow.owner_phone_number, ownerRow.avatar_url);
      return safeId;
    }

    const adminRow = db
      .prepare("SELECT admin_username, admin_phone_number, avatar_url FROM admin_accounts WHERE admin_account_id = ?")
      .get(safeId) as { admin_username: string; admin_phone_number: string; avatar_url: string } | undefined;

    if (adminRow) {
      db.prepare(`
        INSERT OR IGNORE INTO user_accounts (
          user_account_id, username, email, password_hash, phone_number,
          current_location, bio, avatar_url, badge, joined_date
        ) VALUES (?, ?, ?, 'companion-no-login', ?, 'Simpang Lima, Kota Semarang', '', ?, 'Admin Kurator', '')
      `).run(safeId, adminRow.admin_username, `actor+${safeId}@cocokin.local`, adminRow.admin_phone_number, adminRow.avatar_url);
      return safeId;
    }

    return "default_user";
  }

  static getById(id: string): AuthUser | null {
    this.ensureSeededUsers();
    const db = getDatabase();

    const adminRow = db
      .prepare("SELECT * FROM admin_accounts WHERE admin_account_id = ?")
      .get(id) as unknown as AdminAccountRow | undefined;
    if (adminRow) return adminRowToAuth(adminRow);

    const ownerRow = db
      .prepare("SELECT * FROM owner_accounts WHERE owner_account_id = ?")
      .get(id) as unknown as OwnerAccountRow | undefined;
    if (ownerRow) return ownerRowToAuth(ownerRow);

    const userRow = db
      .prepare(
        "SELECT * FROM user_accounts WHERE user_account_id = ? AND password_hash NOT IN ('guest-disabled', 'companion-no-login')"
      )
      .get(id) as unknown as UserAccountRow | undefined;
    return userRow ? userRowToAuth(userRow) : null;
  }

  static getByEmailWithHash(email: string): (AuthUser & { passwordHash: string }) | null {
    this.ensureSeededUsers();
    const db = getDatabase();
    const normalized = email.trim().toLowerCase();

    const adminRow = db
      .prepare("SELECT * FROM admin_accounts WHERE lower(admin_email) = ?")
      .get(normalized) as unknown as AdminAccountRow | undefined;
    if (adminRow) return { ...adminRowToAuth(adminRow), passwordHash: adminRow.admin_password };

    const ownerRow = db
      .prepare("SELECT * FROM owner_accounts WHERE lower(owner_email) = ?")
      .get(normalized) as unknown as OwnerAccountRow | undefined;
    if (ownerRow) return { ...ownerRowToAuth(ownerRow), passwordHash: ownerRow.owner_password };

    const userRow = db
      .prepare(
        "SELECT * FROM user_accounts WHERE lower(email) = ? AND password_hash NOT IN ('guest-disabled', 'companion-no-login')"
      )
      .get(normalized) as unknown as UserAccountRow | undefined;
    if (userRow) return { ...userRowToAuth(userRow), passwordHash: userRow.password_hash };

    return null;
  }

  static getByDemoRole(role: AccountRole): AuthUser | null {
    this.ensureSeededUsers();
    const db = getDatabase();

    if (role === "admin") {
      const row = db
        .prepare("SELECT * FROM admin_accounts ORDER BY CASE WHEN admin_account_id = 'u_admin' THEN 0 ELSE 1 END, created_at ASC LIMIT 1")
        .get() as unknown as AdminAccountRow | undefined;
      return row ? adminRowToAuth(row) : null;
    }

    if (role === "owner") {
      const row = db
        .prepare("SELECT * FROM owner_accounts ORDER BY CASE WHEN owner_account_id = 'u_owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1")
        .get() as unknown as OwnerAccountRow | undefined;
      return row ? ownerRowToAuth(row) : null;
    }

    const row = db
      .prepare(
        "SELECT * FROM user_accounts WHERE password_hash NOT IN ('guest-disabled', 'companion-no-login') ORDER BY CASE WHEN user_account_id = 'u_explorer' THEN 0 ELSE 1 END, created_at ASC LIMIT 1"
      )
      .get() as unknown as UserAccountRow | undefined;
    return row ? userRowToAuth(row) : null;
  }

  static createUser(input: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: AccountRole;
    phone?: string;
    avatarUrl?: string;
    businessName?: string;
    ownerKtpNumber?: string;
    bankAccount?: string;
  }): AuthUser {
    this.ensureSeededUsers();
    const db = getDatabase();
    const joinedDate = new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    const email = input.email.trim().toLowerCase();
    const name = input.name.trim();
    const phone = (input.phone || "").trim();

    if (input.role === "owner") {
      const avatarUrl = input.avatarUrl || DEMO_AVATARS.owner;
      db.prepare(`
        INSERT INTO owner_accounts (
          owner_account_id, owner_username, owner_email, owner_password, owner_phone_number,
          business_name, owner_ktp_number, bank_account, bio, avatar_url, badge, joined_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Mitra pemilik tempat CocokIn', ?, 'Mitra Tempat', ?)
      `).run(
        input.id,
        name,
        email,
        input.passwordHash,
        phone,
        (input.businessName || `${name} Space`).trim(),
        (input.ownerKtpNumber || "").trim(),
        (input.bankAccount || "").trim(),
        avatarUrl,
        joinedDate
      );
      return this.getById(input.id)!;
    }

    const avatarUrl = input.avatarUrl || DEMO_AVATARS.explorer;
    db.prepare(`
      INSERT INTO user_accounts (
        user_account_id, username, email, password_hash, phone_number,
        current_location, bio, avatar_url, badge, joined_date
      ) VALUES (?, ?, ?, ?, ?, 'Simpang Lima, Kota Semarang', 'Pengguna baru CocokIn', ?, 'CocokIn Explorer', ?)
    `).run(input.id, name, email, input.passwordHash, phone, avatarUrl, joinedDate);

    return this.getById(input.id)!;
  }

  static updateProfile(
    id: string,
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
  ): AuthUser | null {
    const existing = this.getById(id);
    if (!existing) return null;
    const db = getDatabase();

    if (existing.role === "admin") {
      db.prepare(`
        UPDATE admin_accounts
        SET admin_username = ?, admin_phone_number = ?, bio = ?, avatar_url = ?, staff_id = ?, department = ?
        WHERE admin_account_id = ?
      `).run(
        patch.name ?? existing.name,
        patch.phone ?? existing.phone,
        patch.bio ?? existing.bio,
        patch.avatarUrl ?? existing.avatarUrl,
        patch.staffId ?? existing.staffId ?? "",
        patch.department ?? existing.department ?? "",
        id
      );
      return this.getById(id);
    }

    if (existing.role === "owner") {
      db.prepare(`
        UPDATE owner_accounts
        SET owner_username = ?, owner_phone_number = ?, bio = ?, avatar_url = ?,
            business_name = ?, owner_ktp_number = ?, bank_account = ?
        WHERE owner_account_id = ?
      `).run(
        patch.name ?? existing.name,
        patch.phone ?? existing.phone,
        patch.bio ?? existing.bio,
        patch.avatarUrl ?? existing.avatarUrl,
        patch.businessName ?? existing.businessName ?? "",
        patch.ownerKtpNumber ?? existing.ownerKtpNumber ?? "",
        patch.bankAccount ?? existing.bankAccount ?? "",
        id
      );
      return this.getById(id);
    }

    db.prepare(`
      UPDATE user_accounts
      SET username = ?, phone_number = ?, bio = ?, avatar_url = ?, current_location = ?
      WHERE user_account_id = ?
    `).run(
      patch.name ?? existing.name,
      patch.phone ?? existing.phone,
      patch.bio ?? existing.bio,
      patch.avatarUrl ?? existing.avatarUrl,
      patch.currentLocation ?? existing.currentLocation ?? "Simpang Lima, Kota Semarang",
      id
    );
    return this.getById(id);
  }
}

export class PlaceRepository {
  /** Check if database is empty and auto-seed if needed */
  static ensureSeeded() {
    UserRepository.ensureSeededUsers();
    const db = getDatabase();
    const countRow = db.prepare("SELECT COUNT(*) as count FROM places").get() as { count: number };
    if (countRow.count === 0) {
      this.seedInitialPlaces();
    }
    ReviewRepository.ensureSeededReviews();
  }

  static seedInitialPlaces() {
    UserRepository.ensureSeededUsers();
    const defaultOwnerId = UserRepository.getDefaultOwnerId();
    const db = getDatabase();
    db.exec("BEGIN TRANSACTION;");
    try {
      // Clear dependent tables first to satisfy ON DELETE RESTRICT on visit_plans.place_id
      db.exec("DELETE FROM visit_plans;");
      db.exec("DELETE FROM favorite_list_items;");
      db.exec("DELETE FROM verifications;");
      db.exec("DELETE FROM reviews;");
      db.exec("DELETE FROM menu_items;");
      db.exec("DELETE FROM place_activities;");
      db.exec("DELETE FROM place_facilities;");
      db.exec("DELETE FROM place_atmospheres;");
      db.exec("DELETE FROM place_images;");
      db.exec("DELETE FROM places;");

      const insertPlace = db.prepare(`
        INSERT INTO places (
          id, owner_account_id, name, category, description, address, area,
          lat, lng, price_min, price_max, budget_level, vibe,
          crowd_level, crowd_updated_at, rating, review_count,
          open_time, close_time, video_url, menu_updated_at,
          verification, rejection_reason, owner_name, submitted_at, verified_at,
          phone, website, google_maps_url
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?
        )
      `);

      const insertVerification = db.prepare(`
        INSERT INTO verifications (
          verification_id, place_id, admin_account_id, verification_status, rejection_reason, verified_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      const insertImage = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
      const insertAtmo = db.prepare("INSERT OR IGNORE INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
      const insertFac = db.prepare("INSERT OR IGNORE INTO place_facilities (place_id, facility) VALUES (?, ?)");
      const insertAct = db.prepare("INSERT OR IGNORE INTO place_activities (place_id, activity) VALUES (?, ?)");
      const insertMenu = db.prepare(
        "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
      );

      for (const p of SEED_PLACES) {
        const vibe = p.atmospheres.join(", ");
        insertPlace.run(
          p.id,
          defaultOwnerId,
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
          vibe,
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

        insertVerification.run(
          `ver_${p.id}`,
          p.id,
          p.verification === "verified" || p.verification === "rejected" ? "u_admin" : null,
          p.verification,
          p.rejectionReason || null,
          p.verifiedAt || null,
          p.submittedAt || p.crowdUpdatedAt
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

    const verMap = new Map<string, { adminId?: string; adminName?: string }>();
    for (const r of db
      .prepare(`
        SELECT v.place_id, v.admin_account_id, a.admin_username
        FROM verifications v
        LEFT JOIN admin_accounts a ON a.admin_account_id = v.admin_account_id
        ORDER BY v.created_at ASC, v.rowid ASC
      `)
      .all() as { place_id: string; admin_account_id: string | null; admin_username: string | null }[]) {
      verMap.set(r.place_id, {
        adminId: r.admin_account_id || undefined,
        adminName: r.admin_username || undefined,
      });
    }

    return rows.map((r) =>
      rowToPlace(
        r,
        imagesMap.get(r.id) ?? [],
        atmosMap.get(r.id) ?? [],
        facsMap.get(r.id) ?? [],
        actsMap.get(r.id) ?? [],
        menuMap.get(r.id) ?? [],
        verMap.get(r.id)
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

    const verRow = db
      .prepare(`
        SELECT v.admin_account_id, a.admin_username
        FROM verifications v
        LEFT JOIN admin_accounts a ON a.admin_account_id = v.admin_account_id
        WHERE v.place_id = ?
        ORDER BY v.created_at DESC, v.rowid DESC
        LIMIT 1
      `)
      .get(row.id) as { admin_account_id: string | null; admin_username: string | null } | undefined;

    return rowToPlace(row, images, atmospheres, facilities, activities, menu, {
      adminId: verRow?.admin_account_id || undefined,
      adminName: verRow?.admin_username || undefined,
    });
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
    ownerAccountId?: string;
    ownerName?: string;
  }): Place {
    UserRepository.ensureSeededUsers();
    const db = getDatabase();
    const now = new Date().toISOString();
    const budgetLevel = budgetLevelFromPrice(place.priceMax);
    const ownerAccountId = place.ownerAccountId || UserRepository.getDefaultOwnerId();
    const vibe = place.atmospheres.join(", ");

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare(`
        INSERT INTO places (
          id, owner_account_id, name, category, description, address, area,
          lat, lng, price_min, price_max, budget_level, vibe,
          crowd_level, crowd_updated_at, rating, review_count,
          open_time, close_time, video_url, menu_updated_at,
          verification, owner_name, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, 'pending', ?, ?)
      `).run(
        place.id,
        ownerAccountId,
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
        vibe,
        place.crowdLevel,
        now,
        place.openHours.open,
        place.openHours.close,
        place.videoUrl || null,
        now,
        place.ownerName || null,
        now
      );

      db.prepare(`
        INSERT INTO verifications (
          verification_id, place_id, admin_account_id, verification_status, rejection_reason, verified_at, created_at
        ) VALUES (?, ?, NULL, 'pending', NULL, NULL, ?)
      `).run(`ver_${place.id}_${Date.now()}`, place.id, now);

      const insertImg = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
      place.images.forEach((img, i) => insertImg.run(place.id, img, i));

      const insertAtmo = db.prepare("INSERT OR IGNORE INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
      place.atmospheres.forEach((a) => insertAtmo.run(place.id, a));

      const insertFac = db.prepare("INSERT OR IGNORE INTO place_facilities (place_id, facility) VALUES (?, ?)");
      place.facilities.forEach((f) => insertFac.run(place.id, f));

      const insertAct = db.prepare("INSERT OR IGNORE INTO place_activities (place_id, activity) VALUES (?, ?)");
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

  static updateVerification(
    id: string,
    status: "verified" | "rejected",
    reason?: string,
    adminAccountId?: string
  ) {
    const existing = this.getPlaceById(id);
    if (!existing) return null;

    const db = getDatabase();
    const now = new Date().toISOString();
    const rejectionReason = status === "rejected" ? reason || "Tidak memenuhi standar kurasi CocokIn" : null;

    db.exec("BEGIN TRANSACTION;");
    try {
      if (status === "verified") {
        db.prepare(
          "UPDATE places SET verification = 'verified', verified_at = ?, rejection_reason = NULL WHERE id = ?"
        ).run(now, id);
      } else {
        db.prepare(
          "UPDATE places SET verification = 'rejected', rejection_reason = ? WHERE id = ?"
        ).run(rejectionReason, id);
      }

      db.prepare(`
        INSERT INTO verifications (
          verification_id, place_id, admin_account_id, verification_status, rejection_reason, verified_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        `ver_${id}_${Date.now()}`,
        id,
        adminAccountId || null,
        status,
        rejectionReason,
        status === "verified" ? now : null,
        now
      );

      db.exec("COMMIT;");
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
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
    const nextVibe =
      patch.atmospheres !== undefined
        ? patch.atmospheres.join(", ")
        : existing.vibe ?? existing.atmospheres.join(", ");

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
          vibe = ?,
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
        nextVibe,
        patch.openHours?.open ?? existing.openHours.open,
        patch.openHours?.close ?? existing.openHours.close,
        patch.videoUrl !== undefined ? patch.videoUrl || null : existing.videoUrl || null,
        patch.resubmit ? "pending" : existing.verification,
        patch.resubmit ? null : existing.rejectionReason || null,
        patch.resubmit ? now : existing.submittedAt || null,
        id
      );

      if (patch.resubmit) {
        db.prepare(`
          INSERT INTO verifications (
            verification_id, place_id, admin_account_id, verification_status, rejection_reason, verified_at, created_at
          ) VALUES (?, ?, NULL, 'pending', NULL, NULL, ?)
        `).run(`ver_${id}_${Date.now()}`, id, now);
      }

      if (patch.images !== undefined) {
        db.prepare("DELETE FROM place_images WHERE place_id = ?").run(id);
        const insertImg = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
        patch.images.forEach((img, i) => insertImg.run(id, img, i));
      }

      if (patch.atmospheres !== undefined) {
        db.prepare("DELETE FROM place_atmospheres WHERE place_id = ?").run(id);
        const insertAtmo = db.prepare("INSERT OR IGNORE INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
        patch.atmospheres.forEach((a) => insertAtmo.run(id, a));
      }

      if (patch.facilities !== undefined) {
        db.prepare("DELETE FROM place_facilities WHERE place_id = ?").run(id);
        const insertFac = db.prepare("INSERT OR IGNORE INTO place_facilities (place_id, facility) VALUES (?, ?)");
        patch.facilities.forEach((f) => insertFac.run(id, f));
      }

      if (patch.activities !== undefined) {
        db.prepare("DELETE FROM place_activities WHERE place_id = ?").run(id);
        const insertAct = db.prepare("INSERT OR IGNORE INTO place_activities (place_id, activity) VALUES (?, ?)");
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
    const favRow = db.prepare("SELECT COUNT(*) as c FROM favorite_list_items WHERE place_id = ?").get(id) as {
      c: number;
    };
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

  static deletePlace(id: string): { deleted: boolean; restricted?: boolean } {
    const db = getDatabase();
    try {
      db.prepare("DELETE FROM places WHERE id = ?").run(id);
      return { deleted: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/foreign key/i.test(msg)) {
        return { deleted: false, restricted: true };
      }
      throw err;
    }
  }
}

export class FavoriteRepository {
  private static getOrCreateFavoriteListId(rawUserId: string): string {
    const userAccountId = UserRepository.ensureExplorerProfileForActor(rawUserId);
    const db = getDatabase();
    const existing = db
      .prepare("SELECT favorite_list_id FROM favorite_lists WHERE user_account_id = ?")
      .get(userAccountId) as { favorite_list_id: string } | undefined;
    if (existing) return existing.favorite_list_id;

    const listId = `favlist_${userAccountId}`;
    db.prepare(
      "INSERT INTO favorite_lists (favorite_list_id, user_account_id, last_updated) VALUES (?, ?, ?)"
    ).run(listId, userAccountId, new Date().toISOString());
    return listId;
  }

  static getFavorites(userId = "default_user"): string[] {
    PlaceRepository.ensureSeeded();
    const userAccountId = UserRepository.ensureExplorerProfileForActor(userId);
    const db = getDatabase();
    const rows = db
      .prepare(`
        SELECT fli.place_id
        FROM favorite_list_items fli
        INNER JOIN favorite_lists fl ON fl.favorite_list_id = fli.favorite_list_id
        WHERE fl.user_account_id = ?
        ORDER BY fli.created_at DESC
      `)
      .all(userAccountId) as { place_id: string }[];
    return rows.map((r) => r.place_id);
  }

  static toggleFavorite(placeId: string, userId = "default_user"): { favorited: boolean } {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const listId = this.getOrCreateFavoriteListId(userId);
    const now = new Date().toISOString();

    const existing = db
      .prepare("SELECT 1 FROM favorite_list_items WHERE favorite_list_id = ? AND place_id = ?")
      .get(listId, placeId);

    if (existing) {
      db.prepare("DELETE FROM favorite_list_items WHERE favorite_list_id = ? AND place_id = ?").run(
        listId,
        placeId
      );
      db.prepare("UPDATE favorite_lists SET last_updated = ? WHERE favorite_list_id = ?").run(now, listId);
      return { favorited: false };
    } else {
      db.prepare("INSERT INTO favorite_list_items (favorite_list_id, place_id, created_at) VALUES (?, ?, ?)").run(
        listId,
        placeId,
        now
      );
      db.prepare("UPDATE favorite_lists SET last_updated = ? WHERE favorite_list_id = ?").run(now, listId);
      return { favorited: true };
    }
  }
}

export class PlanRepository {
  static getPlans(userId = "default_user"): VisitPlan[] {
    PlaceRepository.ensureSeeded();
    const userAccountId = UserRepository.ensureExplorerProfileForActor(userId);
    const db = getDatabase();
    const rows = db
      .prepare(
        "SELECT id, place_id, visit_date, visit_time, number_of_people, status, notes, created_at FROM visit_plans WHERE user_account_id = ? ORDER BY visit_date ASC, visit_time ASC"
      )
      .all(userAccountId) as {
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
    const userAccountId = UserRepository.ensureExplorerProfileForActor(userId);
    const db = getDatabase();
    const guests = Math.max(1, Math.min(20, Math.round(plan.guests ?? 2)));
    const status: VisitPlanStatus = plan.status ?? "scheduled";
    db.prepare(`
      INSERT INTO visit_plans (id, user_account_id, place_id, visit_date, visit_time, number_of_people, status, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(plan.id, userAccountId, plan.placeId, plan.date, plan.time, guests, status, plan.notes, plan.createdAt);
    return { ...plan, guests, status };
  }

  static updatePlan(
    id: string,
    patch: Partial<VisitPlan>,
    requesterId?: string,
    isAdmin = false
  ): { updated: boolean; forbidden?: boolean } {
    const db = getDatabase();
    if (requesterId && !isAdmin) {
      const ownerRow = db
        .prepare("SELECT user_account_id FROM visit_plans WHERE id = ?")
        .get(id) as { user_account_id: string } | undefined;
      if (!ownerRow) return { updated: false };
      const resolvedRequester = UserRepository.ensureExplorerProfileForActor(requesterId);
      if (ownerRow.user_account_id !== resolvedRequester) {
        return { updated: false, forbidden: true };
      }
    }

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

    if (sets.length === 0) return { updated: false };
    params.push(id);

    db.prepare(`UPDATE visit_plans SET ${sets.join(", ")} WHERE id = ?`).run(...params);
    return { updated: true };
  }

  static deletePlan(
    id: string,
    requesterId?: string,
    isAdmin = false
  ): { deleted: boolean; forbidden?: boolean } {
    const db = getDatabase();
    if (requesterId && !isAdmin) {
      const ownerRow = db
        .prepare("SELECT user_account_id FROM visit_plans WHERE id = ?")
        .get(id) as { user_account_id: string } | undefined;
      if (!ownerRow) return { deleted: false };
      const resolvedRequester = UserRepository.ensureExplorerProfileForActor(requesterId);
      if (ownerRow.user_account_id !== resolvedRequester) {
        return { deleted: false, forbidden: true };
      }
    }

    db.prepare("DELETE FROM visit_plans WHERE id = ?").run(id);
    return { deleted: true };
  }
}

export class PreferenceRepository {
  static getPreference(userId = "default_user"): UserPreference | null {
    PlaceRepository.ensureSeeded();
    const userAccountId = UserRepository.ensureExplorerProfileForActor(userId);
    const db = getDatabase();
    const row = db
      .prepare("SELECT * FROM preferences WHERE user_account_id = ? ORDER BY updated_at DESC LIMIT 1")
      .get(userAccountId) as
      | {
          preference_id: string;
          activity_type: Activity | null;
          category: Category | null;
          budget_limit: number;
          max_distance_km: number;
          preferred_vibe: string;
        }
      | undefined;

    if (!row) return null;

    const facilities = (
      db
        .prepare("SELECT facility_name FROM preference_facilities WHERE preference_id = ?")
        .all(row.preference_id) as { facility_name: Facility }[]
    ).map((r) => r.facility_name);

    let atmospheres: Atmosphere[] = [];
    if (row.preferred_vibe) {
      try {
        const parsed = JSON.parse(row.preferred_vibe);
        if (Array.isArray(parsed)) atmospheres = parsed as Atmosphere[];
      } catch {
        atmospheres = row.preferred_vibe
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean) as Atmosphere[];
      }
    }

    return {
      activity: row.activity_type || null,
      category: row.category || null,
      maxBudget: Number(row.budget_limit),
      maxDistanceKm: Number(row.max_distance_km),
      atmospheres,
      facilities,
    };
  }

  static savePreference(
    userId: string,
    pref: UserPreference
  ): { preferenceId: string; preference: UserPreference } {
    PlaceRepository.ensureSeeded();
    const userAccountId = UserRepository.ensureExplorerProfileForActor(userId);
    const db = getDatabase();
    const preferenceId = `pref_${userAccountId}`;
    const now = new Date().toISOString();

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare(`
        INSERT INTO preferences (
          preference_id, user_account_id, activity_type, category,
          budget_limit, max_distance_km, preferred_vibe, updated_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(preference_id) DO UPDATE SET
          activity_type = excluded.activity_type,
          category = excluded.category,
          budget_limit = excluded.budget_limit,
          max_distance_km = excluded.max_distance_km,
          preferred_vibe = excluded.preferred_vibe,
          updated_at = excluded.updated_at
      `).run(
        preferenceId,
        userAccountId,
        pref.activity || null,
        pref.category || null,
        Math.max(0, Math.round(pref.maxBudget)),
        Math.max(1, Number(pref.maxDistanceKm)),
        JSON.stringify(pref.atmospheres || []),
        now,
        now
      );

      db.prepare("DELETE FROM preference_facilities WHERE preference_id = ?").run(preferenceId);
      const insFac = db.prepare(
        "INSERT OR IGNORE INTO preference_facilities (preference_id, facility_name) VALUES (?, ?)"
      );
      for (const f of pref.facilities || []) {
        insFac.run(preferenceId, f);
      }

      db.exec("COMMIT;");
      return { preferenceId, preference: pref };
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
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
