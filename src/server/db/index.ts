import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashPassword } from "@/server/password";
import { SCHEMA_SQL } from "./schema";

let dbInstance: DatabaseSync | null = null;
let activeDbPath: string | null = null;

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
}

function resolveDbPath(): string {
  if (process.env.COCOKIN_DB_PATH) {
    return process.env.COCOKIN_DB_PATH;
  }
  if (isVercelRuntime()) {
    return path.join(os.tmpdir(), "cocokin.db");
  }
  return path.join(process.cwd(), "data", "cocokin.db");
}

export function getDbRuntimeInfo(): { dbPath: string; mode: "vercel-ephemeral" | "local-sqlite" } {
  return {
    dbPath: activeDbPath ?? resolveDbPath(),
    mode: isVercelRuntime() ? "vercel-ephemeral" : "local-sqlite",
  };
}

function getTableNames(db: DatabaseSync): Set<string> {
  const rows = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];
  return new Set(rows.map((r) => r.name));
}

function getColumnNames(db: DatabaseSync, table: string): Set<string> {
  const rows = db.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[];
  return new Set(rows.map((r) => r.name));
}

function isLegacySchema(db: DatabaseSync): boolean {
  const tables = getTableNames(db);
  if (!tables.has("places")) return false;
  if (!tables.has("user_accounts") || !tables.has("owner_accounts") || !tables.has("admin_accounts")) {
    return true;
  }
  const placeCols = getColumnNames(db, "places");
  if (!placeCols.has("owner_account_id")) return true;
  if (tables.has("visit_plans")) {
    const planCols = getColumnNames(db, "visit_plans");
    if (!planCols.has("user_account_id")) return true;
  }
  return false;
}

function migrateLegacySchemaTo3NF(db: DatabaseSync) {
  const tables = getTableNames(db);
  const now = new Date().toISOString();

  db.exec("PRAGMA foreign_keys = OFF;");
  db.exec("BEGIN TRANSACTION;");
  try {
    // 1. Rename colliding legacy tables
    const toRename = [
      "places",
      "place_facilities",
      "place_images",
      "place_atmospheres",
      "place_activities",
      "menu_items",
      "visit_plans",
      "reviews",
    ];
    for (const t of toRename) {
      if (tables.has(t)) {
        db.exec(`ALTER TABLE "${t}" RENAME TO "_legacy_${t}";`);
      }
    }

    // Drop old custom indexes so SCHEMA_SQL recreates them on the new 3NF tables
    const oldIndexes = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%'")
      .all() as { name: string }[];
    for (const idx of oldIndexes) {
      db.exec(`DROP INDEX IF EXISTS "${idx.name}";`);
    }

    // 2. Create all new 3NF tables & constraints
    db.exec(SCHEMA_SQL);

    // 3. Migrate legacy users -> user_accounts / owner_accounts / admin_accounts
    const demoPass = hashPassword("cocokin123");
    const legacyUsers = tables.has("users")
      ? (db.prepare("SELECT * FROM users").all() as {
          id: string;
          name: string;
          email: string;
          password_hash: string;
          role: string;
          phone: string;
          bio: string;
          avatar_url: string;
          badge: string;
          joined_date: string;
          created_at?: string;
        }[])
      : [];

    const insUser = db.prepare(`
      INSERT OR IGNORE INTO user_accounts (
        user_account_id, username, email, password_hash, phone_number,
        current_location, bio, avatar_url, badge, joined_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insOwner = db.prepare(`
      INSERT OR IGNORE INTO owner_accounts (
        owner_account_id, owner_username, owner_email, owner_password, owner_phone_number,
        business_name, owner_ktp_number, bank_account, bio, avatar_url, badge, joined_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insAdmin = db.prepare(`
      INSERT OR IGNORE INTO admin_accounts (
        admin_account_id, admin_username, admin_email, admin_password, admin_phone_number,
        staff_id, department, bio, avatar_url, badge, joined_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const u of legacyUsers) {
      if (u.role === "owner") {
        insOwner.run(
          u.id,
          u.name,
          u.email,
          u.password_hash,
          u.phone || "",
          u.id === "u_owner" ? "Kartika Hospitality Group" : `${u.name} Space`,
          u.id === "u_owner" ? "3374015204950001" : "",
          u.id === "u_owner" ? "BCA 0091283746 a.n. Rina Kartika" : "",
          u.bio || "",
          u.avatar_url || "",
          u.badge || "Verified Partner",
          u.joined_date || "",
          u.created_at || now
        );
      } else if (u.role === "admin") {
        insAdmin.run(
          u.id,
          u.name,
          u.email,
          u.password_hash,
          u.phone || "",
          u.id === "u_admin" ? "STF-CCK-001" : `STF-${u.id.slice(-4).toUpperCase()}`,
          "Kurasi & Verifikasi Tempat",
          u.bio || "",
          u.avatar_url || "",
          u.badge || "Admin Kurator",
          u.joined_date || "",
          u.created_at || now
        );
      } else {
        insUser.run(
          u.id,
          u.name,
          u.email,
          u.password_hash,
          u.phone || "",
          "Simpang Lima, Kota Semarang",
          u.bio || "",
          u.avatar_url || "",
          u.badge || "CocokIn Explorer",
          u.joined_date || "",
          u.created_at || now
        );
      }
    }

    // Ensure baseline accounts exist so FKs always resolve cleanly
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
      "2024",
      now
    );
    insUser.run(
      "u_explorer",
      "Budi Santoso",
      "budi@cocokin.id",
      demoPass,
      "+62 812-9876-5432",
      "Simpang Lima, Kota Semarang",
      "Penikmat kopi manual brew & tempat tenang untuk WFC di Jaksel.",
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
      "CocokIn Pro Explorer",
      "Maret 2024",
      now
    );
    insOwner.run(
      "u_owner",
      "Rina Kartika",
      "owner@cocokin.id",
      demoPass,
      "+62 811-2233-4455",
      "Kartika Hospitality Group",
      "3374015204950001",
      "BCA 0091283746 a.n. Rina Kartika",
      "Pengelola coffee shop & creative space di kawasan Jakarta Selatan.",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      "Verified Partner",
      "Januari 2024",
      now
    );
    insAdmin.run(
      "u_admin",
      "Admin Kurator",
      "admin@cocokin.id",
      demoPass,
      "+62 813-0000-1111",
      "STF-CCK-001",
      "Kurasi & Verifikasi Tempat",
      "Tim kurator kualitas dan verifikasi tempat CocokIn.",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      "Admin Kurator",
      "Januari 2024",
      now
    );

    const ownerByName = new Map<string, string>();
    for (const o of db
      .prepare("SELECT owner_account_id, owner_username FROM owner_accounts")
      .all() as { owner_account_id: string; owner_username: string }[]) {
      ownerByName.set(o.owner_username.toLowerCase(), o.owner_account_id);
    }

    // 4. Migrate places + vibe + owner_account_id
    if (tables.has("places")) {
      const oldPlaceCols = getColumnNames(db, "_legacy_places");
      const vibeByPlace = new Map<string, string>();
      if (tables.has("place_atmospheres")) {
        for (const row of db
          .prepare("SELECT place_id, GROUP_CONCAT(atmosphere, ', ') as vibe FROM _legacy_place_atmospheres GROUP BY place_id")
          .all() as { place_id: string; vibe: string }[]) {
          vibeByPlace.set(row.place_id, row.vibe || "");
        }
      }

      const oldPlaces = db.prepare("SELECT * FROM _legacy_places").all() as Record<string, unknown>[];
      const insPlace = db.prepare(`
        INSERT INTO places (
          id, owner_account_id, name, category, description, address, area,
          lat, lng, price_min, price_max, budget_level, vibe,
          crowd_level, crowd_updated_at, rating, review_count,
          open_time, close_time, video_url, menu_updated_at,
          verification, rejection_reason, owner_name, submitted_at, verified_at,
          phone, website, google_maps_url, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insVerification = db.prepare(`
        INSERT INTO verifications (
          verification_id, place_id, admin_account_id, verification_status, rejection_reason, verified_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      for (const p of oldPlaces) {
        const pid = String(p.id);
        const ownerName = typeof p.owner_name === "string" ? p.owner_name : null;
        const ownerId =
          (ownerName && ownerByName.get(ownerName.toLowerCase())) || "u_owner";
        const verificationStatus = String(p.verification || "pending");
        const verifiedAt = p.verified_at ? String(p.verified_at) : null;
        const rejectionReason = p.rejection_reason ? String(p.rejection_reason) : null;
        const submittedAt = p.submitted_at ? String(p.submitted_at) : now;

        insPlace.run(
          pid,
          ownerId,
          String(p.name),
          String(p.category),
          String(p.description),
          String(p.address),
          String(p.area),
          Number(p.lat),
          Number(p.lng),
          Number(p.price_min ?? 0),
          Number(p.price_max ?? 0),
          Number(p.budget_level ?? 1),
          vibeByPlace.get(pid) ?? "",
          String(p.crowd_level ?? "low"),
          String(p.crowd_updated_at ?? now),
          Number(p.rating ?? 0),
          Number(p.review_count ?? 0),
          String(p.open_time ?? "08:00"),
          String(p.close_time ?? "22:00"),
          p.video_url ? String(p.video_url) : null,
          String(p.menu_updated_at ?? now),
          verificationStatus,
          rejectionReason,
          ownerName,
          submittedAt,
          verifiedAt,
          oldPlaceCols.has("phone") && p.phone ? String(p.phone) : null,
          oldPlaceCols.has("website") && p.website ? String(p.website) : null,
          oldPlaceCols.has("google_maps_url") && p.google_maps_url ? String(p.google_maps_url) : null,
          p.created_at ? String(p.created_at) : now
        );

        insVerification.run(
          `ver_${pid}`,
          pid,
          verificationStatus === "verified" || verificationStatus === "rejected" ? "u_admin" : null,
          verificationStatus,
          rejectionReason,
          verifiedAt,
          submittedAt
        );
      }
    }

    // 5. Migrate place child tables
    if (tables.has("place_facilities")) {
      db.exec(`
        INSERT OR IGNORE INTO place_facilities (place_id, facility)
        SELECT f.place_id, f.facility FROM _legacy_place_facilities f
        INNER JOIN places p ON p.id = f.place_id;
      `);
    }
    if (tables.has("place_images")) {
      db.exec(`
        INSERT INTO place_images (id, place_id, image_url, sort_order)
        SELECT i.id, i.place_id, i.image_url, i.sort_order FROM _legacy_place_images i
        INNER JOIN places p ON p.id = i.place_id;
      `);
    }
    if (tables.has("place_atmospheres")) {
      db.exec(`
        INSERT OR IGNORE INTO place_atmospheres (id, place_id, atmosphere)
        SELECT a.id, a.place_id, a.atmosphere FROM _legacy_place_atmospheres a
        INNER JOIN places p ON p.id = a.place_id;
      `);
    }
    if (tables.has("place_activities")) {
      db.exec(`
        INSERT OR IGNORE INTO place_activities (id, place_id, activity)
        SELECT a.id, a.place_id, a.activity FROM _legacy_place_activities a
        INNER JOIN places p ON p.id = a.place_id;
      `);
    }
    if (tables.has("menu_items")) {
      db.exec(`
        INSERT INTO menu_items (id, place_id, name, price, item_group, sort_order)
        SELECT m.id, m.place_id, m.name, m.price, m.item_group, m.sort_order FROM _legacy_menu_items m
        INNER JOIN places p ON p.id = m.place_id;
      `);
    }
    if (tables.has("reviews")) {
      db.exec(`
        INSERT INTO reviews (id, place_id, user_id, user_name, user_avatar, rating, comment, visit_type, created_at)
        SELECT r.id, r.place_id, r.user_id, r.user_name, r.user_avatar, r.rating, r.comment, r.visit_type, r.created_at
        FROM _legacy_reviews r
        INNER JOIN places p ON p.id = r.place_id;
      `);
    }

    const ensureUserAccountExists = (uid: string) => {
      const safeId = uid || "default_user";
      insUser.run(
        safeId,
        safeId,
        `actor+${safeId}@cocokin.local`,
        "companion-no-login",
        "",
        "Simpang Lima, Kota Semarang",
        "",
        "",
        "CocokIn Explorer",
        "",
        now
      );
      return safeId;
    };

    // 6. Migrate favorites -> favorite_lists & favorite_list_items
    if (tables.has("favorites")) {
      const oldFavs = db
        .prepare("SELECT user_id, place_id, created_at FROM favorites")
        .all() as { user_id: string; place_id: string; created_at: string | null }[];
      const listByUser = new Map<string, string>();
      const insList = db.prepare(
        "INSERT OR IGNORE INTO favorite_lists (favorite_list_id, user_account_id, last_updated) VALUES (?, ?, ?)"
      );
      const insItem = db.prepare(
        "INSERT OR IGNORE INTO favorite_list_items (favorite_list_id, place_id, created_at) VALUES (?, ?, ?)"
      );
      const placeExistsStmt = db.prepare("SELECT 1 FROM places WHERE id = ?");

      for (const fav of oldFavs) {
        if (!placeExistsStmt.get(fav.place_id)) continue;
        const uid = ensureUserAccountExists(fav.user_id);
        let listId = listByUser.get(uid);
        if (!listId) {
          listId = `favlist_${uid}`;
          insList.run(listId, uid, now);
          listByUser.set(uid, listId);
        }
        insItem.run(listId, fav.place_id, fav.created_at || now);
      }
    }

    // 7. Migrate visit_plans -> visit_plans (with user_account_id & ON DELETE RESTRICT on place_id)
    if (tables.has("visit_plans")) {
      const oldPlanCols = getColumnNames(db, "_legacy_visit_plans");
      const oldPlans = db.prepare("SELECT * FROM _legacy_visit_plans").all() as Record<string, unknown>[];
      const placeExistsStmt = db.prepare("SELECT 1 FROM places WHERE id = ?");
      const insPlan = db.prepare(`
        INSERT OR IGNORE INTO visit_plans (
          id, user_account_id, place_id, visit_date, visit_time, number_of_people, status, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const pl of oldPlans) {
        const placeId = String(pl.place_id);
        if (!placeExistsStmt.get(placeId)) continue;
        const uid = ensureUserAccountExists(String(pl.user_id || "default_user"));
        const guests = oldPlanCols.has("number_of_people") ? Number(pl.number_of_people ?? 2) : 2;
        const status = oldPlanCols.has("status") && pl.status ? String(pl.status) : "scheduled";
        insPlan.run(
          String(pl.id),
          uid,
          placeId,
          String(pl.visit_date),
          String(pl.visit_time),
          guests > 0 ? guests : 2,
          status,
          pl.notes ? String(pl.notes) : "",
          pl.created_at ? String(pl.created_at) : now
        );
      }
    }

    // 8. Drop legacy tables
    for (const t of toRename) {
      if (tables.has(t)) {
        db.exec(`DROP TABLE IF EXISTS "_legacy_${t}";`);
      }
    }
    if (tables.has("users")) db.exec("DROP TABLE IF EXISTS users;");
    if (tables.has("favorites")) db.exec("DROP TABLE IF EXISTS favorites;");

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  } finally {
    db.exec("PRAGMA foreign_keys = ON;");
  }

  const fkViolations = db.prepare("PRAGMA foreign_key_check;").all();
  if (fkViolations.length > 0) {
    throw new Error(`Foreign key check failed after 3NF migration: ${JSON.stringify(fkViolations)}`);
  }
}

export function getDatabase(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    // Ephemeral or constrained filesystems may not support WAL; fall back to default journal mode.
  }

  if (isLegacySchema(db)) {
    migrateLegacySchemaTo3NF(db);
  } else {
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec(SCHEMA_SQL);
  }

  // Remove deprecated external video URLs blocked by CORP/ORB
  db.exec("UPDATE places SET video_url = NULL WHERE video_url LIKE '%assets.mixkit.co%';");

  activeDbPath = dbPath;
  dbInstance = db;
  return db;
}
