# CocokIn — Smart Place Match & Visit Planner

Aplikasi web mobile-first untuk menemukan cafe, tempat nongkrong, makan, dan wisata yang paling cocok dengan preferensi budget, jarak, aktivitas, suasana, fasilitas, dan kepadatan live.

## Fitur Utama

- **Smart Matching Engine** (`src/lib/matching.ts`): Menghitung skor kecocokan 0–100% secara real-time lengkap dengan saran relaksasi filter saat hasil kosong.
- **Deteksi Lokasi GPS & Preset Area** (`LocationModal`): Mendukung Geolocation browser maupun titik area Jakarta Selatan, Tangerang Selatan, Bogor, dan Semarang.
- **Detail Tempat Interaktif**: Peta interaktif OpenStreetMap, pelaporan kepadatan live, breakdown skor kecocokan, daftar menu per kategori, galeri foto + video ambient, serta **Ulasan & Rating Pengunjung**.
- **Rencana Kunjungan & Favorit**: Jadwalkan kunjungan, ekspor ke Google Calendar, pengingat kunjungan hari ini, dan daftar tempat favorit per akun.
- **Portal Pemilik & Admin Kurator** (`/manage`): Tambah/edit tempat, kelola menu (otomatis memperbarui rentang harga & level budget), update kepadatan live, statistik tempat real-time, serta antrean verifikasi/penolakan admin.
- **Autentikasi Sesi & Multi-Peran**: Cookie `HttpOnly` bertanda tangan HMAC dengan hash sandi `scrypt` (`user`, `owner`, `admin`).

## Akun Demo

Semua akun demo memakai kata sandi **`cocokin123`** (atau gunakan tombol login 1-klik di halaman `/profile` & `/manage`):

| Peran | Email | Hak Akses |
| :--- | :--- | :--- |
| Explorer (`user`) | `budi@cocokin.id` | Jelajah, favorit, rencana kunjungan, ulasan |
| Pemilik (`owner`) | `owner@cocokin.id` | Semua fitur Explorer + tambah/edit tempat & menu |
| Admin (`admin`) | `admin@cocokin.id` | Semua fitur + verifikasi/tolak tempat & reset demo |

## Menjalankan Secara Lokal

Prasyarat: **Node.js `>= 22.13.0`** (untuk modul bawaan `node:sqlite`).

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Deploy ke Vercel

1. Pastikan project Vercel menggunakan **Node.js 22.x** (sesuai `engines.node`).
2. Secara opsional set environment variable `COCOKIN_AUTH_SECRET` untuk secret penandatangan cookie sesi.
3. Di lingkungan serverless Vercel (`VERCEL=1`), SQLite otomatis dijalankan di `/tmp/cocokin.db` dengan inisialisasi skema inline & auto-seed (catatan: storage `/tmp` bersifat *ephemeral* saat cold start).
