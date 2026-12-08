import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

console.log("🌱 Running CocokIn SQL Seeder (SQLite)...");

const dataDir = path.join(projectRoot, "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "cocokin.db");
const db = new DatabaseSync(dbPath);

db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA journal_mode = WAL;");

// Read and apply schema
const schemaPath = path.join(projectRoot, "src", "server", "db", "schema.sql");
const schemaSql = fs.readFileSync(schemaPath, "utf-8");
db.exec(schemaSql);

// Read SEED_PLACES from src/lib/mock-data.ts by extracting JSON or parsing
// Or directly invoking the compiled route
const checkPlaces = db.prepare("SELECT COUNT(*) as count FROM places").get();

console.log("✓ SQL Schema verified!");
console.log(`Current places in database: ${checkPlaces.count}`);
console.log(`Database file: ${dbPath}`);

db.close();
console.log("🎉 Database ready for Next.js App Router!");
