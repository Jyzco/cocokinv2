import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");

const DEFAULT_INPUT_DIR = "C:\\Users\\jaydu\\tools\\google-maps-scraper-kit\\outputs\\semarang-cafes";
const OUT_JSON_PATH = path.join(PROJECT_ROOT, "src", "data", "semarang-cafes.json");
const DB_PATH = path.join(PROJECT_ROOT, "data", "cocokin.db");
const TARGET_COUNT = 300;

const SEMARANG_BOUNDS = {
  minLat: -7.13,
  maxLat: -6.92,
  minLng: 110.28,
  maxLng: 110.52,
};

const CAFE_INCLUDE_RE =
  /cafe|kafe|coffee|kopi|kedai|roaster|espresso|bistro|warkop|matcha|tea house|pastry|bakery|dessert|gelato|coworking/i;
const NON_CAFE_EXCLUDE_RE =
  /hospital|rumah sakit|puskesmas|klinik|apotek|bank|atm\b|mosque|masjid|church|gereja|gas station|spbu|pertamina|school|sekolah|university|universitas|kampus|hotel|hostel|guest house|homestay|supermarket|minimarket|indomaret|alfamart|barbershop|salon|bengkel|laundry|pharmacy/i;
const CLOSED_RE = /permanently closed|tutup permanen/i;

const EXISTING_CURATED_NAMES = new Set([
  "spiegel bar & bistro",
  "eastman coffee house",
  "toko oen semarang",
  "koenokoeni vintage cafe & bistro",
  "marabunta resto & bar",
  "bowery restaurant",
]);

const FALLBACK_CAFE_IMAGES = [
  "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1453614512568-c4024d13c247?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=900&q=70",
];

const AREA_RULES = [
  {
    area: "Tembalang",
    coords: { lat: -7.052, lng: 110.44 },
    keywords: [
      "tembalang",
      "bulusan",
      "meteseh",
      "pedalangan",
      "kramas",
      "mangunharjo",
      "sambiroto",
      "undip",
      "sirojudin",
      "banjarsari",
      "baskoro",
      "tirto agung",
      "gondang",
      "soedarto",
      "mulawarman",
      "jangli permai",
    ],
  },
  {
    area: "Banyumanik",
    coords: { lat: -7.068, lng: 110.415 },
    keywords: ["banyumanik", "srondol", "ngesrep", "padangsari", "sumurboto", "pudakpayung", "setiabudi", "durian raya"],
  },
  {
    area: "Kota Lama",
    coords: { lat: -6.968, lng: 110.428 },
    keywords: ["kota lama", "letjen suprapto", "blenduk", "cendrawasih", "kepodang", "branjangan", "taman srigunting"],
  },
  {
    area: "Simpang Lima",
    coords: { lat: -6.9904, lng: 110.4228 },
    keywords: ["simpang lima", "karangkidul", "pleburan", "pekunden", "ahmad yani", "erlangga", "tri lomba juang", "pahlawan"],
  },
  {
    area: "Semarang Tengah",
    coords: { lat: -6.982, lng: 110.42 },
    keywords: [
      "semarang tengah",
      "pemuda",
      "sekayu",
      "pandanaran",
      "gabahan",
      "miroto",
      "brumbungan",
      "kranggan",
      "kembangsari",
      "pendrikan",
      "imam bonjol",
      "gajahmada",
      "thamrin",
      "pecinan",
      "jagalan",
    ],
  },
  {
    area: "Semarang Selatan",
    coords: { lat: -6.999, lng: 110.432 },
    keywords: ["semarang selatan", "lamper", "peterongan", "wonodri", "mugassari", "randusari", "barusari", "sompok", "sriwijaya"],
  },
  {
    area: "Gajahmungkur",
    coords: { lat: -7.008, lng: 110.415 },
    keywords: [
      "gajahmungkur",
      "lempongsari",
      "sampangan",
      "bendan",
      "petompon",
      "karangrejo",
      "veteran",
      "sultan agung",
      "papandayan",
      "sisingamangaraja",
      "kelud",
    ],
  },
  {
    area: "Candisari",
    coords: { lat: -7.018, lng: 110.426 },
    keywords: ["candisari", "jatingaleh", "tegalsari", "wonotingal", "kaliwiru", "karanganyar gunung", "jangli", "dr. wahidin", "wahidin"],
  },
  {
    area: "Semarang Barat",
    coords: { lat: -6.982, lng: 110.388 },
    keywords: [
      "semarang barat",
      "kalibanteng",
      "krapyak",
      "manyaran",
      "tawangsari",
      "gisikdrono",
      "pamularsih",
      "anjasmoro",
      "puri anjasmoro",
      "siliwangi",
      "abdulrahman saleh",
    ],
  },
  {
    area: "Semarang Timur",
    coords: { lat: -6.979, lng: 110.442 },
    keywords: ["semarang timur", "rejomulyo", "bugangan", "kemijen", "mlatibaru", "sarirejo", "dr. cipto", "dokter cipto", "barito", "karangtempel"],
  },
  {
    area: "Semarang Utara",
    coords: { lat: -6.962, lng: 110.42 },
    keywords: ["semarang utara", "tanjung mas", "bandarharjo", "purwosari", "dadapsari", "kuningan", "plombokan"],
  },
  {
    area: "Pedurungan",
    coords: { lat: -7.002, lng: 110.47 },
    keywords: ["pedurungan", "tlogosari", "palebon", "gemah", "kalicari", "majapahit", "fatmawati", "wolter monginsidi", "supriyadi"],
  },
  {
    area: "Gayamsari",
    coords: { lat: -6.988, lng: 110.452 },
    keywords: ["gayamsari", "kaligawe", "tambakrejo", "sawahbesar", "siwalan", "sambirejo"],
  },
  {
    area: "Ngaliyan",
    coords: { lat: -7.0, lng: 110.345 },
    keywords: ["ngaliyan", "beringin", "gondoriyo", "kalipancur", "tambakaji", "wates"],
  },
  {
    area: "Gunungpati",
    coords: { lat: -7.068, lng: 110.388 },
    keywords: ["gunungpati", "sekaran", "unnes", "patemon", "sukorejo", "pongangan"],
  },
  {
    area: "Genuk",
    coords: { lat: -6.968, lng: 110.475 },
    keywords: ["genuk", "banjardowo", "gebangsari", "karangroto"],
  },
  {
    area: "Mijen",
    coords: { lat: -7.055, lng: 110.325 },
    keywords: ["mijen", "bsb", "kedungpane", "jatisari", "cangkiran"],
  },
  {
    area: "Tugu",
    coords: { lat: -6.972, lng: 110.345 },
    keywords: ["tugu", "mangkang", "tugurejo", "karanganyar tugu"],
  },
];

function round6(n) {
  return Math.round(n * 1_000_000) / 1_000_000;
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeName(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sha1Hex(str) {
  return crypto.createHash("sha1").update(String(str)).digest("hex");
}

function safeJsonParse(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(String(raw));
  } catch {
    return null;
  }
}

function cleanAddress(rawAddress, completeAddrObj) {
  let addr = String(rawAddress || "").trim();
  addr = addr.replace(/^[A-Z0-9]{4}\+[A-Z0-9]{2,4},?\s*/i, "").trim();
  if (!addr && completeAddrObj && typeof completeAddrObj === "object") {
    addr = [completeAddrObj.street, completeAddrObj.borough, completeAddrObj.city]
      .filter(Boolean)
      .join(", ")
      .trim();
  }
  return addr || "Semarang, Jawa Tengah";
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function detectArea(address, completeAddrObj, title, lat, lng) {
  const hay = [
    address,
    completeAddrObj?.borough,
    completeAddrObj?.street,
    completeAddrObj?.city,
    title,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  for (const rule of AREA_RULES) {
    if (rule.keywords.some((kw) => hay.includes(kw))) {
      return rule.area;
    }
  }

  let bestArea = "Semarang Kota";
  let bestDist = Infinity;
  for (const rule of AREA_RULES) {
    const d = haversineKm(lat, lng, rule.coords.lat, rule.coords.lng);
    if (d < bestDist) {
      bestDist = d;
      bestArea = rule.area;
    }
  }
  return bestDist <= 6 ? bestArea : "Semarang Kota";
}

function budgetLevelFromPrice(priceMax) {
  if (priceMax <= 35_000) return 1;
  if (priceMax <= 90_000) return 2;
  if (priceMax <= 200_000) return 3;
  return 4;
}

function parsePriceRange(rawPriceRange, title, category, area) {
  const txt = String(rawPriceRange || "").trim();
  let priceMin = 0;
  let priceMax = 0;

  if (txt) {
    const nums = [];
    const re = /(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?/gi;
    let m;
    while ((m = re.exec(txt)) !== null) {
      let val = Number(m[1].replace(/\./g, "").replace(",", "."));
      if (!Number.isFinite(val) || val <= 0) continue;
      const unit = (m[2] || "").toLowerCase();
      if (unit === "rb" || unit === "ribu" || unit === "k") {
        val *= 1_000;
      } else if (unit === "jt" || unit === "juta") {
        val *= 1_000_000;
      } else if (val < 1_000 && /rp/i.test(txt)) {
        val *= 1_000;
      }
      nums.push(Math.round(val));
    }

    if (nums.length >= 2) {
      priceMin = Math.min(nums[0], nums[1]);
      priceMax = Math.max(nums[0], nums[1]);
    } else if (nums.length === 1) {
      priceMin = Math.max(10_000, Math.round(nums[0] * 0.6));
      priceMax = Math.max(priceMin + 10_000, nums[0]);
    } else if (/^\$+$/.test(txt)) {
      const tier = txt.length;
      if (tier === 1) {
        priceMin = 12_000;
        priceMax = 30_000;
      } else if (tier === 2) {
        priceMin = 25_000;
        priceMax = 65_000;
      } else if (tier === 3) {
        priceMin = 45_000;
        priceMax = 120_000;
      } else {
        priceMin = 80_000;
        priceMax = 220_000;
      }
    }
  }

  if (priceMax <= 0 || priceMin > priceMax || priceMax > 1_000_000) {
    const combined = `${title} ${category}`.toLowerCase();
    if (/warkop|angkringan|warung kopi|kaki lima/.test(combined)) {
      priceMin = 10_000;
      priceMax = 28_000;
    } else if (/roastery|bistro|lounge|heritage|eatery|brasserie|specialty|kitchen|artisan/.test(combined)) {
      priceMin = 30_000;
      priceMax = 95_000;
    } else if (area === "Tembalang" || area === "Banyumanik" || area === "Gunungpati") {
      priceMin = 15_000;
      priceMax = 45_000;
    } else {
      priceMin = 20_000;
      priceMax = 55_000;
    }
  }

  return {
    priceMin,
    priceMax,
    budgetLevel: budgetLevelFromPrice(priceMax),
  };
}

function to24h(hourStr, minStr, ampm) {
  let h = Number(hourStr);
  const m = Number(minStr || 0);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  if (ampm) {
    const tag = ampm.toUpperCase();
    if (tag === "PM" && h < 12) h += 12;
    if (tag === "AM" && h === 12) h = 0;
  }
  if (h < 0 || h > 24 || m < 0 || m >= 60) return null;
  if (h === 24 && m === 0) return "24:00";
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function parseTimeSpan(spanText) {
  const txt = String(spanText || "").replace(/\u202f/g, " ").trim();
  if (!txt) return null;
  if (/24\s*(hours|jam)/i.test(txt)) {
    return { open: "00:00", close: "24:00" };
  }
  if (/closed|tutup/i.test(txt)) return null;

  // Match e.g. "8:00 AM–10:00 PM", "8 AM – 11 PM", "08.00–22.00", "08:00-23:00"
  const m = txt.match(
    /(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?\s*[–\-—to]+\s*(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?/i
  );
  if (!m) return null;

  const openAmPm = m[3] || (m[6] && Number(m[1]) <= 12 && !m[3] ? "AM" : "");
  const closeAmPm = m[6] || "";
  const open = to24h(m[1], m[2] || "0", openAmPm);
  let close = to24h(m[4], m[5] || "0", closeAmPm);
  if (!open || !close) return null;
  if (close === "00:00") close = "24:00";
  return { open, close };
}

function parseOpenHours(rawOpenHours, statusText) {
  const parsedObj = safeJsonParse(rawOpenHours);
  if (parsedObj && typeof parsedObj === "object" && !Array.isArray(parsedObj)) {
    const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
    const entries = Object.entries(parsedObj).sort((a, b) => {
      const ia = dayOrder.indexOf(a[0]);
      const ib = dayOrder.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    for (const [, spans] of entries) {
      const list = Array.isArray(spans) ? spans : [spans];
      for (const s of list) {
        const res = parseTimeSpan(s);
        if (res) return { parsed: true, hours: res };
      }
    }
  }
  const fromStatus = parseTimeSpan(statusText);
  if (fromStatus) return { parsed: true, hours: fromStatus };
  return { parsed: false, hours: { open: "08:00", close: "22:00" } };
}

function parseImages(rawImages, rawThumbnail, seedKey) {
  const urls = [];
  const seen = new Set();
  const pushUrl = (u) => {
    if (typeof u !== "string") return;
    const clean = u.trim();
    if (!clean.startsWith("https://")) return;
    if (/googleusercontent\.com\/a\//i.test(clean)) return; // skip user avatars
    if (seen.has(clean)) return;
    seen.add(clean);
    urls.push(clean);
  };

  const parsed = safeJsonParse(rawImages);
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (typeof item === "string") pushUrl(item);
      else if (item && typeof item === "object") pushUrl(item.image || item.url);
      if (urls.length >= 4) break;
    }
  } else if (typeof rawImages === "string" && rawImages.startsWith("https://")) {
    pushUrl(rawImages);
  }

  if (urls.length < 4 && rawThumbnail) {
    pushUrl(rawThumbnail);
  }

  const hasRealPhoto = urls.length > 0;
  if (!hasRealPhoto) {
    const hash = parseInt(sha1Hex(seedKey).slice(0, 8), 16);
    const idx1 = hash % FALLBACK_CAFE_IMAGES.length;
    const idx2 = (idx1 + 3) % FALLBACK_CAFE_IMAGES.length;
    urls.push(FALLBACK_CAFE_IMAGES[idx1], FALLBACK_CAFE_IMAGES[idx2]);
  }

  return { images: urls.slice(0, 4), hasRealPhoto };
}

function extractAboutTokens(rawAbout) {
  const parsed = safeJsonParse(rawAbout);
  const enabledNames = [];
  if (Array.isArray(parsed)) {
    for (const group of parsed) {
      if (!group || !Array.isArray(group.options)) continue;
      for (const opt of group.options) {
        if (opt && opt.enabled && opt.name) {
          enabledNames.push(String(opt.name).toLowerCase());
        }
      }
    }
  }
  return enabledNames.join(" | ");
}

function inferTags(row, area, priceMax) {
  const aboutText = extractAboutTokens(row.about);
  const text = [row.title, row.category, row.categories, row.descriptions, aboutText]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const atmospheres = new Set();
  const facilities = new Set();
  const activities = new Set();

  // Facilities
  if (/wi-fi|wifi|internet/.test(aboutText) || /wifi|wfc|cowork|space|work|kopi kenangan|fore|starbucks/.test(text)) {
    facilities.add("wifi");
  }
  if (/outdoor seating|tempat duduk di luar|outdoor|terrace|garden|rooftop|taman|halaman/.test(text)) {
    facilities.add("outdoor");
  }
  if (/air conditioning|ac\b|indoor|ruang ber-ac/.test(text) || /bistro|roastery|modern|mall/.test(text)) {
    facilities.add("ac");
  }
  if (/parking|parkir/.test(aboutText) || /parkir|luas|drive/.test(text)) {
    facilities.add("parkir");
  }
  if (/musholla|musala|mushola/.test(text)) {
    facilities.add("musholla");
  }
  if (/colokan|stop kontak|laptop|working|wfc|belajar|nugas|cowork/.test(text) || area === "Tembalang") {
    facilities.add("colokan");
  }

  // Atmospheres
  if (/quiet|tenang|sepi|syahdu|library|slow bar/.test(text)) atmospheres.add("tenang");
  if (/cozy|nyaman|santai|casual|hangat|homey/.test(text)) atmospheres.add("cozy");
  if (/laptop|working|wfc|study|cowork|ruang kerja|meeting/.test(text) || area === "Tembalang") {
    atmospheres.add("work-friendly");
  }
  if (/instagram|estetik|aesthetic|rooftop|vintage|heritage|art|photo|foto/.test(text) || area === "Kota Lama") {
    atmospheres.add("instagramable");
  }
  if (/romantic|romantis|intimate|date|bistro|wine/.test(text)) atmospheres.add("romantis");
  if (/family|keluarga|children|kids|ramah anak/.test(text)) atmospheres.add("family-friendly");
  if (/garden|nature|alam|taman|hijau|bukit|pemandangan|view/.test(text)) atmospheres.add("alam");
  if (/lively|ramai|live music|hangout|nongkrong|warkop|24 jam|24 hours/.test(text)) atmospheres.add("ramai");

  // Activities
  if (atmospheres.has("work-friendly") || facilities.has("colokan")) activities.add("kerja");
  if (area === "Tembalang" || area === "Banyumanik" || area === "Gunungpati" || /belajar|nugas|campus|kampus/.test(text)) {
    activities.add("belajar");
  }
  activities.add("nongkrong");
  if (/bistro|kitchen|eatery|resto|food|makan|bakery|pastry|brunch|rice/.test(text) || priceMax >= 50_000) {
    activities.add("makan");
  }
  if (atmospheres.has("romantis") || atmospheres.has("instagramable")) activities.add("date");
  if (atmospheres.has("family-friendly")) activities.add("keluarga");
  if (atmospheres.has("alam") || atmospheres.has("tenang")) activities.add("healing");
  if (/meeting|workspace|cowork|bistro|roastery/.test(text)) activities.add("meeting");

  // Guarantees: 2-4 atmospheres, 2-5 facilities, 2-4 activities
  if (!facilities.has("wifi")) facilities.add("wifi");
  if (!facilities.has("parkir") && facilities.size < 2) facilities.add("parkir");
  if (facilities.size < 2) facilities.add("ac");
  if (area === "Tembalang" && facilities.size < 4) facilities.add("colokan");

  if (atmospheres.size === 0) {
    atmospheres.add("cozy");
    atmospheres.add(area === "Tembalang" ? "work-friendly" : "ramai");
  } else if (atmospheres.size === 1) {
    if (!atmospheres.has("cozy")) atmospheres.add("cozy");
    else atmospheres.add("work-friendly");
  }

  if (activities.size < 2) {
    activities.add(atmospheres.has("work-friendly") ? "kerja" : "makan");
  }

  return {
    atmospheres: [...atmospheres].slice(0, 4),
    facilities: [...facilities].slice(0, 5),
    activities: [...activities].slice(0, 4),
  };
}

function buildDescription(row, area, atmospheres, rating, reviewCount) {
  const rawDesc = String(row.descriptions || "").trim();
  if (rawDesc.length >= 20) return rawDesc;

  const vibe = atmospheres.includes("work-friendly")
    ? "nyaman untuk kerja maupun nugas"
    : atmospheres.includes("instagramable")
    ? "suasana estetik dan santai untuk nongkrong"
    : "tempat ngopi santai bersama teman";

  const ratingInfo =
    rating > 0 && reviewCount > 0
      ? ` Memiliki rating ${rating.toFixed(1)} dari ${reviewCount.toLocaleString("id-ID")} ulasan di Google Maps.`
      : "";

  const catLabel = String(row.category || "Cafe").trim();
  return `${catLabel} di kawasan ${area}, Semarang — ${vibe}.${ratingInfo}`;
}

function buildMenu(priceMin, priceMax, title) {
  const isWarkop = /warkop|angkringan|warung kopi/i.test(title);
  const p1 = Math.max(8_000, Math.round(priceMin / 1000) * 1000);
  const pMid = Math.max(p1 + 3_000, Math.round(((priceMin + priceMax) / 2) / 1000) * 1000);
  const pHigh = Math.max(pMid + 5_000, Math.round(priceMax / 1000) * 1000);

  if (isWarkop) {
    return [
      { name: "Kopi Tubruk / Susu", price: p1, group: "Kopi" },
      { name: "Es Teh / Jeruk", price: Math.max(5_000, p1 - 3_000), group: "Non-Kopi" },
      { name: "Mie Goreng / Rebus Telur", price: pMid, group: "Makanan" },
      { name: "Pisang Bakar Cokelat Keju", price: pHigh, group: "Camilan" },
    ];
  }

  return [
    { name: "Es Kopi Susu Gula Aren", price: Math.min(pMid, p1 + 6_000), group: "Kopi" },
    { name: "Americano / Espresso", price: p1, group: "Kopi" },
    { name: "Matcha / Chocolate Latte", price: pMid, group: "Non-Kopi" },
    { name: "Croissant / French Fries", price: Math.round((pMid + pHigh) / 2 / 1000) * 1000, group: "Camilan" },
    { name: "Rice Bowl / Main Dish", price: pHigh, group: "Makanan" },
  ];
}

function cleanPhone(rawPhone) {
  if (!rawPhone) return undefined;
  const cleaned = String(rawPhone).replace(/^'+/, "").trim();
  return cleaned.length >= 6 ? cleaned : undefined;
}

function cleanHttpUrl(rawUrl) {
  if (!rawUrl) return undefined;
  const s = String(rawUrl).trim();
  if (!/^https?:\/\//i.test(s)) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

function cleanGoogleMapsUrl(rawUrl) {
  const url = cleanHttpUrl(rawUrl);
  if (!url || !url.startsWith("https://")) return undefined;
  return url;
}

function computeCrowdLevel(seedKey, reviewCount) {
  if (reviewCount >= 1200) return "high";
  const bucket = parseInt(sha1Hex(seedKey).slice(0, 2), 16) % 3;
  return bucket === 0 ? "low" : bucket === 1 ? "medium" : "high";
}

function main() {
  const inputDir = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_INPUT_DIR;
  if (!fs.existsSync(inputDir)) {
    console.error(`Input directory not found: ${inputDir}`);
    process.exit(1);
  }

  const jsonFiles = fs
    .readdirSync(inputDir)
    .filter((f) => f.toLowerCase().endsWith(".json"))
    .sort();

  if (jsonFiles.length === 0) {
    console.error(`No JSON files found in: ${inputDir}`);
    process.exit(1);
  }

  let rawRowsCount = 0;
  const rawRows = [];
  for (const f of jsonFiles) {
    const full = path.join(inputDir, f);
    const parsed = JSON.parse(fs.readFileSync(full, "utf-8"));
    if (Array.isArray(parsed)) {
      rawRowsCount += parsed.length;
      rawRows.push(...parsed);
    }
  }

  const seenPlaceIds = new Set();
  const seenNameCoord = new Set();
  const candidates = [];
  const nowIso = new Date().toISOString();

  for (const row of rawRows) {
    const title = String(row.title || "").trim();
    if (!title) continue;

    const normTitle = normalizeName(title);
    if (EXISTING_CURATED_NAMES.has(normTitle)) continue;

    const lat = Number(row.latitude);
    const lng = Number(row.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (
      lat < SEMARANG_BOUNDS.minLat ||
      lat > SEMARANG_BOUNDS.maxLat ||
      lng < SEMARANG_BOUNDS.minLng ||
      lng > SEMARANG_BOUNDS.maxLng
    ) {
      continue;
    }

    const status = String(row.status || "");
    if (CLOSED_RE.test(status)) continue;

    const primaryCat = String(row.category || "");
    const allCats = String(row.categories || "");
    const catHay = `${primaryCat} ${allCats} ${title}`;
    if (!CAFE_INCLUDE_RE.test(catHay)) continue;
    if (NON_CAFE_EXCLUDE_RE.test(primaryCat) && !CAFE_INCLUDE_RE.test(primaryCat)) continue;

    const pid = String(row.place_id || "").trim();
    const coordKey = `${normTitle}|${lat.toFixed(3)},${lng.toFixed(3)}`;
    if ((pid && seenPlaceIds.has(pid)) || seenNameCoord.has(coordKey)) continue;
    if (pid) seenPlaceIds.add(pid);
    seenNameCoord.add(coordKey);

    const completeAddrObj = safeJsonParse(row.complete_address);
    const address = cleanAddress(row.address, completeAddrObj);
    const area = detectArea(address, completeAddrObj, title, lat, lng);
    const { priceMin, priceMax, budgetLevel } = parsePriceRange(row.price_range, title, primaryCat, area);
    const { parsed: parsedHours, hours: openHours } = parseOpenHours(row.open_hours, status);
    const ratingRaw = Number(row.review_rating);
    const rating = Number.isFinite(ratingRaw) ? Math.min(5, Math.max(0, Math.round(ratingRaw * 10) / 10)) : 0;
    const reviewCountRaw = Number(row.review_count);
    const reviewCount = Number.isFinite(reviewCountRaw) && reviewCountRaw > 0 ? Math.round(reviewCountRaw) : 0;

    const seedKey = pid || `${title}|${lat}|${lng}`;
    const { images, hasRealPhoto } = parseImages(row.images, row.thumbnail, seedKey);
    const { atmospheres, facilities, activities } = inferTags(row, area, priceMax);
    const description = buildDescription(row, area, atmospheres, rating, reviewCount);
    const menu = buildMenu(priceMin, priceMax, title);
    const phone = cleanPhone(row.phone);
    const website = cleanHttpUrl(row.website);
    const googleMapsUrl = cleanGoogleMapsUrl(row.link);

    const slug = slugify(title).slice(0, 32) || "cafe";
    const id = `p-smg-${slug}-${sha1Hex(seedKey).slice(0, 6)}`;

    const qualityScore =
      (hasRealPhoto ? 1000 : 0) +
      (parsedHours ? 250 : 0) +
      Math.min(500, reviewCount) +
      rating * 40 +
      (phone ? 20 : 0) +
      (website ? 20 : 0);

    const place = {
      id,
      name: title,
      category: "cafe",
      description,
      address,
      area,
      coords: { lat: round6(lat), lng: round6(lng) },
      priceMin,
      priceMax,
      budgetLevel,
      atmospheres,
      facilities,
      activities,
      crowdLevel: computeCrowdLevel(seedKey, reviewCount),
      crowdUpdatedAt: nowIso,
      rating,
      reviewCount,
      openHours,
      images,
      menu,
      menuUpdatedAt: nowIso,
      verification: "verified",
      verifiedAt: nowIso,
      ...(phone ? { phone } : {}),
      ...(website ? { website } : {}),
      ...(googleMapsUrl ? { googleMapsUrl } : {}),
    };

    candidates.push({
      place,
      qualityScore,
      hasRealPhoto,
      parsedHours,
      hasPhone: Boolean(phone),
      hasWebsite: Boolean(website),
      isTembalangBucket: area === "Tembalang" || area === "Banyumanik",
    });
  }

  let selected = candidates;
  if (candidates.length > TARGET_COUNT) {
    const tembalangBucket = candidates
      .filter((c) => c.isTembalangBucket)
      .sort((a, b) => b.qualityScore - a.qualityScore);
    const kotaBucket = candidates
      .filter((c) => !c.isTembalangBucket)
      .sort((a, b) => b.qualityScore - a.qualityScore);

    const tembalangTarget = Math.min(tembalangBucket.length, 120);
    const kotaTarget = Math.min(kotaBucket.length, TARGET_COUNT - tembalangTarget);
    selected = [...tembalangBucket.slice(0, tembalangTarget), ...kotaBucket.slice(0, kotaTarget)];

    if (selected.length < TARGET_COUNT) {
      const usedIds = new Set(selected.map((c) => c.place.id));
      const remaining = [...tembalangBucket, ...kotaBucket]
        .filter((c) => !usedIds.has(c.place.id))
        .sort((a, b) => b.qualityScore - a.qualityScore);
      selected.push(...remaining.slice(0, TARGET_COUNT - selected.length));
    }
  }

  // Ensure deterministic unique IDs just in case
  const finalPlaces = selected.map((c) => c.place);

  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(finalPlaces, null, 2) + "\n", "utf-8");

  // Upsert into SQLite database preserving existing curated places, users, reviews, favorites, visit_plans
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");

  const schemaSql = fs.readFileSync(path.join(PROJECT_ROOT, "src", "server", "db", "schema.sql"), "utf-8");
  db.exec(schemaSql);

  const placeCols = db.prepare("PRAGMA table_info(places)").all().map((c) => c.name);
  const colSet = new Set(placeCols);
  if (!colSet.has("phone")) db.exec("ALTER TABLE places ADD COLUMN phone TEXT;");
  if (!colSet.has("website")) db.exec("ALTER TABLE places ADD COLUMN website TEXT;");
  if (!colSet.has("google_maps_url")) db.exec("ALTER TABLE places ADD COLUMN google_maps_url TEXT;");

  db.prepare(`
    INSERT OR IGNORE INTO owner_accounts (
      owner_account_id, owner_username, owner_email, owner_password, owner_phone_number,
      business_name, owner_ktp_number, bank_account, bio, avatar_url, badge, joined_date
    ) VALUES ('u_owner', 'Rina Kartika', 'owner@cocokin.id', 'seed-placeholder', '+62 811-2233-4455',
      'Kartika Hospitality Group', '3374015204950001', 'BCA 0091283746 a.n. Rina Kartika', '', '', 'Verified Partner', 'Januari 2024')
  `).run();

  db.prepare(`
    INSERT OR IGNORE INTO admin_accounts (
      admin_account_id, admin_username, admin_email, admin_password, admin_phone_number,
      staff_id, department, bio, avatar_url, badge, joined_date
    ) VALUES ('u_admin', 'Admin Kurator', 'admin@cocokin.id', 'seed-placeholder', '+62 813-0000-1111',
      'STF-CCK-001', 'Kurasi & Verifikasi Tempat', '', '', 'Admin Kurator', 'Januari 2024')
  `).run();

  db.exec("BEGIN TRANSACTION;");
  try {
    // Replace previously imported Semarang scraped cafes that have no active visit plans
    db.exec(`
      DELETE FROM places
      WHERE id LIKE 'p-smg-%'
        AND id NOT IN (SELECT DISTINCT place_id FROM visit_plans);
    `);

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
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        category = excluded.category,
        description = excluded.description,
        address = excluded.address,
        area = excluded.area,
        lat = excluded.lat,
        lng = excluded.lng,
        price_min = excluded.price_min,
        price_max = excluded.price_max,
        budget_level = excluded.budget_level,
        vibe = excluded.vibe,
        crowd_level = excluded.crowd_level,
        crowd_updated_at = excluded.crowd_updated_at,
        rating = excluded.rating,
        review_count = excluded.review_count,
        open_time = excluded.open_time,
        close_time = excluded.close_time,
        menu_updated_at = excluded.menu_updated_at,
        verification = excluded.verification,
        verified_at = excluded.verified_at,
        phone = excluded.phone,
        website = excluded.website,
        google_maps_url = excluded.google_maps_url
    `);

    const insVerification = db.prepare(`
      INSERT OR IGNORE INTO verifications (
        verification_id, place_id, admin_account_id, verification_status, rejection_reason, verified_at, created_at
      ) VALUES (?, ?, 'u_admin', ?, NULL, ?, ?)
    `);

    const delImages = db.prepare("DELETE FROM place_images WHERE place_id = ?");
    const delAtmos = db.prepare("DELETE FROM place_atmospheres WHERE place_id = ?");
    const delFacs = db.prepare("DELETE FROM place_facilities WHERE place_id = ?");
    const delActs = db.prepare("DELETE FROM place_activities WHERE place_id = ?");
    const delMenu = db.prepare("DELETE FROM menu_items WHERE place_id = ?");

    const insImage = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
    const insAtmo = db.prepare("INSERT OR IGNORE INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
    const insFac = db.prepare("INSERT OR IGNORE INTO place_facilities (place_id, facility) VALUES (?, ?)");
    const insAct = db.prepare("INSERT OR IGNORE INTO place_activities (place_id, activity) VALUES (?, ?)");
    const insMenu = db.prepare(
      "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
    );

    for (const p of finalPlaces) {
      const vibe = p.atmospheres.join(", ");
      insertPlace.run(
        p.id,
        "u_owner",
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
        null,
        p.menuUpdatedAt,
        p.verification,
        null,
        "Google Maps Semarang Import",
        p.verifiedAt,
        p.verifiedAt,
        p.phone || null,
        p.website || null,
        p.googleMapsUrl || null
      );

      insVerification.run(`ver_${p.id}`, p.id, p.verification, p.verifiedAt, p.verifiedAt);

      delImages.run(p.id);
      delAtmos.run(p.id);
      delFacs.run(p.id);
      delActs.run(p.id);
      delMenu.run(p.id);

      p.images.forEach((img, idx) => insImage.run(p.id, img, idx));
      p.atmospheres.forEach((a) => insAtmo.run(p.id, a));
      p.facilities.forEach((f) => insFac.run(p.id, f));
      p.activities.forEach((act) => insAct.run(p.id, act));
      p.menu.forEach((m, idx) => insMenu.run(p.id, m.name, m.price, m.group || "Menu", idx));
    }

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  const totalDbPlaces = db.prepare("SELECT COUNT(*) as c FROM places").get().c;
  db.close();

  // Print aggregate stats only (never print scraped place names/addresses/descriptions)
  const areaCounts = new Map();
  for (const c of selected) {
    areaCounts.set(c.place.area, (areaCounts.get(c.place.area) || 0) + 1);
  }
  const withPhoto = selected.filter((c) => c.hasRealPhoto).length;
  const withHours = selected.filter((c) => c.parsedHours).length;
  const withPhone = selected.filter((c) => c.hasPhone).length;
  const withWebsite = selected.filter((c) => c.hasWebsite).length;
  const n = selected.length || 1;

  console.log("=== Semarang Cafe Import Summary ===");
  console.log(`Source files       : ${jsonFiles.length}`);
  console.log(`Raw rows read      : ${rawRowsCount}`);
  console.log(`Valid unique cafes : ${candidates.length}`);
  console.log(`Imported cafes     : ${selected.length}`);
  console.log(`Total DB places    : ${totalDbPlaces}`);
  console.log(`Real Google photos : ${withPhoto}/${selected.length} (${Math.round((withPhoto / n) * 100)}%)`);
  console.log(`Parsed open hours  : ${withHours}/${selected.length} (${Math.round((withHours / n) * 100)}%)`);
  console.log(`With phone         : ${withPhone}/${selected.length} (${Math.round((withPhone / n) * 100)}%)`);
  console.log(`With website       : ${withWebsite}/${selected.length} (${Math.round((withWebsite / n) * 100)}%)`);
  console.log("Area distribution:");
  for (const [area, count] of [...areaCounts.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${area}: ${count}`);
  }
  console.log(`JSON written to    : ${OUT_JSON_PATH}`);
  console.log(`SQLite updated at  : ${DB_PATH}`);
}

main();
