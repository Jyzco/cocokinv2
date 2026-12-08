export const SCHEMA_SQL = `-- CocokIn SQL Schema (SQLite)

CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('cafe', 'nongkrong', 'makan', 'wisata', 'rekreasi')),
  description TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  price_min INTEGER NOT NULL DEFAULT 0,
  price_max INTEGER NOT NULL DEFAULT 0,
  budget_level INTEGER NOT NULL DEFAULT 1 CHECK(budget_level BETWEEN 1 AND 4),
  crowd_level TEXT NOT NULL DEFAULT 'low' CHECK(crowd_level IN ('low', 'medium', 'high')),
  crowd_updated_at TEXT NOT NULL,
  rating REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  open_time TEXT NOT NULL DEFAULT '08:00',
  close_time TEXT NOT NULL DEFAULT '22:00',
  video_url TEXT,
  menu_updated_at TEXT NOT NULL,
  verification TEXT NOT NULL DEFAULT 'pending' CHECK(verification IN ('pending', 'verified', 'rejected')),
  rejection_reason TEXT,
  owner_name TEXT,
  submitted_at TEXT,
  verified_at TEXT,
  phone TEXT,
  website TEXT,
  google_maps_url TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_places_category ON places(category);
CREATE INDEX IF NOT EXISTS idx_places_verification ON places(verification);
CREATE INDEX IF NOT EXISTS idx_places_area ON places(area);

CREATE TABLE IF NOT EXISTS place_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_images_place ON place_images(place_id);

CREATE TABLE IF NOT EXISTS place_atmospheres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  atmosphere TEXT NOT NULL,
  UNIQUE(place_id, atmosphere)
);
CREATE INDEX IF NOT EXISTS idx_atmospheres_place ON place_atmospheres(place_id);

CREATE TABLE IF NOT EXISTS place_facilities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  facility TEXT NOT NULL,
  UNIQUE(place_id, facility)
);
CREATE INDEX IF NOT EXISTS idx_facilities_place ON place_facilities(place_id);

CREATE TABLE IF NOT EXISTS place_activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  activity TEXT NOT NULL,
  UNIQUE(place_id, activity)
);
CREATE INDEX IF NOT EXISTS idx_activities_place ON place_activities(place_id);

CREATE TABLE IF NOT EXISTS menu_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  item_group TEXT NOT NULL DEFAULT 'Menu',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_menu_place ON menu_items(place_id);

CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL DEFAULT 'default_user',
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, place_id)
);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);

CREATE TABLE IF NOT EXISTS visit_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT 'default_user',
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  visit_date TEXT NOT NULL,
  visit_time TEXT NOT NULL,
  number_of_people INTEGER NOT NULL DEFAULT 2,
  status TEXT NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_plans_user ON visit_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_plans_date ON visit_plans(visit_date);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'owner', 'admin')),
  phone TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT 'CocokIn Explorer',
  joined_date TEXT NOT NULL DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  visit_type TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_reviews_place ON reviews(place_id);
`;
