import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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
  db.exec("PRAGMA foreign_keys = ON;");
  try {
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    // Ephemeral or constrained filesystems may not support WAL; fall back to default journal mode.
  }

  db.exec(SCHEMA_SQL);

  // Idempotent column migration for existing SQLite files created before guests/status support
  const planColumns = db.prepare("PRAGMA table_info(visit_plans)").all() as { name: string }[];
  const columnNames = new Set(planColumns.map((c) => c.name));
  if (!columnNames.has("number_of_people")) {
    db.exec("ALTER TABLE visit_plans ADD COLUMN number_of_people INTEGER NOT NULL DEFAULT 2;");
  }
  if (!columnNames.has("status")) {
    db.exec("ALTER TABLE visit_plans ADD COLUMN status TEXT NOT NULL DEFAULT 'scheduled';");
  }
  const placeColumns = db.prepare("PRAGMA table_info(places)").all() as { name: string }[];
  const placeColumnNames = new Set(placeColumns.map((c) => c.name));
  if (!placeColumnNames.has("phone")) {
    db.exec("ALTER TABLE places ADD COLUMN phone TEXT;");
  }
  if (!placeColumnNames.has("website")) {
    db.exec("ALTER TABLE places ADD COLUMN website TEXT;");
  }
  if (!placeColumnNames.has("google_maps_url")) {
    db.exec("ALTER TABLE places ADD COLUMN google_maps_url TEXT;");
  }
  // Remove deprecated external video URLs blocked by CORP/ORB
  db.exec("UPDATE places SET video_url = NULL WHERE video_url LIKE '%assets.mixkit.co%';");

  activeDbPath = dbPath;
  dbInstance = db;
  return db;
}
