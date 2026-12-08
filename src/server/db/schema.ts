export const SCHEMA_SQL = `-- CocokIn SQL Schema (SQLite) — Aligned with Kelompok 7 ISAD 3NF ERD & Referential Integrity

-- 1. Account Tables (3NF: UserAccount, OwnerAccount, AdminAccount)

CREATE TABLE IF NOT EXISTS user_accounts (
  user_account_id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone_number TEXT NOT NULL DEFAULT '',
  current_location TEXT NOT NULL DEFAULT 'Simpang Lima, Kota Semarang',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT 'CocokIn Explorer',
  joined_date TEXT NOT NULL DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS owner_accounts (
  owner_account_id TEXT PRIMARY KEY,
  owner_username TEXT NOT NULL,
  owner_email TEXT NOT NULL UNIQUE,
  owner_password TEXT NOT NULL,
  owner_phone_number TEXT NOT NULL DEFAULT '',
  business_name TEXT NOT NULL DEFAULT '',
  owner_ktp_number TEXT NOT NULL DEFAULT '',
  bank_account TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT 'Verified Partner',
  joined_date TEXT NOT NULL DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_accounts (
  admin_account_id TEXT PRIMARY KEY,
  admin_username TEXT NOT NULL,
  admin_email TEXT NOT NULL UNIQUE,
  admin_password TEXT NOT NULL,
  admin_phone_number TEXT NOT NULL DEFAULT '',
  staff_id TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT 'Kurasi & Verifikasi Tempat',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT 'Admin Kurator',
  joined_date TEXT NOT NULL DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- 2. Place & PlaceFacility (OwnerAccount -> Place: ON DELETE RESTRICT, ON UPDATE CASCADE)

CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  owner_account_id TEXT NOT NULL REFERENCES owner_accounts(owner_account_id) ON DELETE RESTRICT ON UPDATE CASCADE,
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
  vibe TEXT NOT NULL DEFAULT '',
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
CREATE INDEX IF NOT EXISTS idx_places_owner ON places(owner_account_id);

CREATE TABLE IF NOT EXISTS place_facilities (
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
  facility TEXT NOT NULL,
  PRIMARY KEY (place_id, facility)
);
CREATE INDEX IF NOT EXISTS idx_facilities_place ON place_facilities(place_id);

-- 3. Verification (Place -> Verification: ON DELETE CASCADE; AdminAccount -> Verification: ON DELETE SET NULL)

CREATE TABLE IF NOT EXISTS verifications (
  verification_id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
  admin_account_id TEXT REFERENCES admin_accounts(admin_account_id) ON DELETE SET NULL ON UPDATE CASCADE,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK(verification_status IN ('pending', 'verified', 'rejected')),
  rejection_reason TEXT,
  verified_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_verifications_place ON verifications(place_id);
CREATE INDEX IF NOT EXISTS idx_verifications_admin ON verifications(admin_account_id);

-- 4. Preference & PreferenceFacility (UserAccount -> Preference: ON DELETE CASCADE; Preference -> PreferenceFacility: ON DELETE CASCADE)

CREATE TABLE IF NOT EXISTS preferences (
  preference_id TEXT PRIMARY KEY,
  user_account_id TEXT NOT NULL REFERENCES user_accounts(user_account_id) ON DELETE CASCADE ON UPDATE CASCADE,
  activity_type TEXT,
  category TEXT,
  budget_limit INTEGER NOT NULL DEFAULT 150000,
  max_distance_km REAL NOT NULL DEFAULT 15,
  preferred_vibe TEXT NOT NULL DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now')),
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_preferences_user ON preferences(user_account_id);

CREATE TABLE IF NOT EXISTS preference_facilities (
  preference_id TEXT NOT NULL REFERENCES preferences(preference_id) ON DELETE CASCADE ON UPDATE CASCADE,
  facility_name TEXT NOT NULL,
  PRIMARY KEY (preference_id, facility_name)
);

-- 5. FavoriteList & FavoriteListItem (1..1 UserAccount -> FavoriteList; ON DELETE CASCADE)

CREATE TABLE IF NOT EXISTS favorite_lists (
  favorite_list_id TEXT PRIMARY KEY,
  user_account_id TEXT NOT NULL UNIQUE REFERENCES user_accounts(user_account_id) ON DELETE CASCADE ON UPDATE CASCADE,
  last_updated TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS favorite_list_items (
  favorite_list_id TEXT NOT NULL REFERENCES favorite_lists(favorite_list_id) ON DELETE CASCADE ON UPDATE CASCADE,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
  created_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (favorite_list_id, place_id)
);
CREATE INDEX IF NOT EXISTS idx_fav_items_place ON favorite_list_items(place_id);

-- 6. VisitPlan (UserAccount -> VisitPlan: ON DELETE CASCADE; Place -> VisitPlan: ON DELETE RESTRICT)

CREATE TABLE IF NOT EXISTS visit_plans (
  id TEXT PRIMARY KEY,
  user_account_id TEXT NOT NULL REFERENCES user_accounts(user_account_id) ON DELETE CASCADE ON UPDATE CASCADE,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  visit_date TEXT NOT NULL,
  visit_time TEXT NOT NULL,
  number_of_people INTEGER NOT NULL DEFAULT 2,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled', 'completed', 'cancelled')),
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_plans_user ON visit_plans(user_account_id);
CREATE INDEX IF NOT EXISTS idx_plans_place ON visit_plans(place_id);
CREATE INDEX IF NOT EXISTS idx_plans_date ON visit_plans(visit_date);

-- 7. Extension Tables for Rich Place Details & Reviews

CREATE TABLE IF NOT EXISTS place_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_images_place ON place_images(place_id);

CREATE TABLE IF NOT EXISTS place_atmospheres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
  atmosphere TEXT NOT NULL,
  UNIQUE(place_id, atmosphere)
);
CREATE INDEX IF NOT EXISTS idx_atmospheres_place ON place_atmospheres(place_id);

CREATE TABLE IF NOT EXISTS place_activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
  activity TEXT NOT NULL,
  UNIQUE(place_id, activity)
);
CREATE INDEX IF NOT EXISTS idx_activities_place ON place_activities(place_id);

CREATE TABLE IF NOT EXISTS menu_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  item_group TEXT NOT NULL DEFAULT 'Menu',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_menu_place ON menu_items(place_id);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE ON UPDATE CASCADE,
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
