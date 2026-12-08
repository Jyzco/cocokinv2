"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TopHeader } from "@/components/layout/TopHeader";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { apiClient } from "@/lib/api-client";
import { LOCATION_PRESETS } from "@/lib/constants";
import type { AccountRole } from "@/lib/types";
import { cn, formatRupiahShort, haversineKm } from "@/lib/utils";
import { DEFAULT_AVATAR_URL, useAppStore, useToast } from "@/store/app-store";

const AVATAR_PRESETS = [
  { label: "Budi Santoso", url: DEFAULT_AVATAR_URL },
  {
    label: "Rina Kartika",
    url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  },
  {
    label: "Dimas Prasetyo",
    url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
  },
  {
    label: "Sarah Amalia",
    url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
  },
];

export default function ProfilePage() {
  const profile = useAppStore((s) => s.profile);
  const settings = useAppStore((s) => s.settings);
  const authUser = useAppStore((s) => s.authUser);
  const login = useAppStore((s) => s.login);
  const loginDemo = useAppStore((s) => s.loginDemo);
  const register = useAppStore((s) => s.register);
  const logout = useAppStore((s) => s.logout);
  const saveProfile = useAppStore((s) => s.saveProfile);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const toggleLayoutMode = useAppStore((s) => s.toggleLayoutMode);
  const preferences = useAppStore((s) => s.preferences);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const userLocation = useAppStore((s) => s.userLocation);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const favorites = useAppStore((s) => s.favorites);
  const plans = useAppStore((s) => s.plans);
  const places = useAppStore((s) => s.places);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const syncFromBackend = useAppStore((s) => s.syncFromBackend);
  const isSyncing = useAppStore((s) => s.isSyncing);
  const toast = useToast((s) => s.show);

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(profile?.name || "Budi Santoso");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [businessName, setBusinessName] = useState(profile?.businessName || "");
  const [ownerKtpNumber, setOwnerKtpNumber] = useState(profile?.ownerKtpNumber || "");
  const [bankAccount, setBankAccount] = useState(profile?.bankAccount || "");
  const [staffId, setStaffId] = useState(profile?.staffId || "");
  const [department, setDepartment] = useState(profile?.department || "");
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authBusinessName, setAuthBusinessName] = useState("");
  const [authKtpNumber, setAuthKtpNumber] = useState("");
  const [authBankAccount, setAuthBankAccount] = useState("");
  const [authRole, setAuthRole] = useState<"user" | "owner">("user");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [dbMode, setDbMode] = useState<"vercel-ephemeral" | "local-sqlite" | "offline">(
    "local-sqlite"
  );

  useEffect(() => {
    let active = true;
    apiClient
      .getHealth()
      .then((h) => {
        if (active) setDbMode(h.mode);
      })
      .catch(() => {
        if (active) setDbMode("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const layoutMode = settings?.layoutMode ?? "auto";
  const desktopEnabled = layoutMode !== "mobile";
  const currentTheme = settings?.theme ?? "dark";

  const openEditForm = () => {
    setName(profile?.name || "");
    setPhone(profile?.phone || "");
    setBio(profile?.bio || "");
    setBusinessName(profile?.businessName || "");
    setOwnerKtpNumber(profile?.ownerKtpNumber || "");
    setBankAccount(profile?.bankAccount || "");
    setStaffId(profile?.staffId || "");
    setDepartment(profile?.department || "");
    setIsEditing(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await saveProfile({
      name: name.trim(),
      phone: phone.trim(),
      bio: bio.trim(),
      ...(authUser?.role === "owner"
        ? {
            businessName: businessName.trim(),
            ownerKtpNumber: ownerKtpNumber.trim(),
            bankAccount: bankAccount.trim(),
          }
        : authUser?.role === "admin"
        ? {
            staffId: staffId.trim(),
            department: department.trim(),
          }
        : {
            currentLocation: userLocation.label,
          }),
    });
    if (ok) {
      setIsEditing(false);
      toast(authUser ? "Profil disimpan ke SQLite ✓" : "Profil lokal diperbarui ✓", "success");
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      if (authTab === "login") {
        const ok = await login(authEmail, authPassword);
        if (ok) {
          setAuthPassword("");
          toast("Berhasil masuk ke akun ✓", "success");
        }
      } else {
        const ok = await register({
          name: authName,
          email: authEmail,
          password: authPassword,
          role: authRole,
          phone: authPhone.trim() || undefined,
          ...(authRole === "owner"
            ? {
                businessName: authBusinessName.trim() || undefined,
                ownerKtpNumber: authKtpNumber.trim() || undefined,
                bankAccount: authBankAccount.trim() || undefined,
              }
            : {}),
        });
        if (ok) {
          setAuthPassword("");
          toast("Akun berhasil dibuat ✓", "success");
        }
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoRole: AccountRole, label: string) => {
    setAuthSubmitting(true);
    try {
      const ok = await loginDemo(demoRole);
      if (ok) toast(`Masuk sebagai ${label} ✓`, "success");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleToggleAutoLocation = () => {
    const next = !settings.autoLocation;
    updateSettings({ autoLocation: next });
    if (next && typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          let nearest = LOCATION_PRESETS[0];
          let minDist = Infinity;
          for (const p of LOCATION_PRESETS) {
            const d = haversineKm(coords, p);
            if (d < minDist) {
              minDist = d;
              nearest = p;
            }
          }
          setUserLocation({
            lat: coords.lat,
            lng: coords.lng,
            label:
              minDist <= 25
                ? `GPS · Sekitar ${nearest.label.split(",")[0]}`
                : "GPS Lokasi Saya",
          });
          toast("Lokasi GPS diperbarui ✓", "success");
        },
        () => {
          toast("Deteksi GPS aktif (izin browser diperlukan saat digunakan)", "default");
        },
        { timeout: 6000 }
      );
    }
  };

  const handleExportData = () => {
    const exportPayload = {
      profile,
      settings,
      preferences,
      userLocation,
      favorites,
      plans,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cocokin_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Data cadangan diunduh (JSON) ✓", "success");
  };

  const handleSyncNow = async () => {
    try {
      await syncFromBackend();
      toast("Data disinkronkan dengan SQLite ✓", "success");
    } catch {
      toast("Gagal sinkronisasi data", "error");
    }
  };

  const inputCls =
    "w-full rounded-[18px] bg-[#2E2E33] px-4 py-2.5 text-xs font-semibold text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]";

  return (
    <>
      <TopHeader />

      <div
        className="rise mb-5 flex flex-wrap items-end justify-between gap-3"
        style={{ "--n": 1 } as React.CSSProperties}
      >
        <div>
          <h1 className="disp text-[44px]">Akun &amp; Pengaturan</h1>
          <p className="text-xs text-[#9A9AA2] mt-1">
            {authUser
              ? `Masuk sebagai ${authUser.role}`
              : "Kelola akun, preferensi default, dan tata letak layar"}
          </p>
        </div>

        <Link href="/reports" className="chip p no-underline">
          <Icon name="fileText" size={14} />
          <span>Pusat Laporan</span>
        </Link>
      </div>

      <div className="two-col">
        {/* Left Column: Profile, Auth, Stats */}
        <div className="col">
          {/* 1. Profile Card */}
          <section className="card space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-[3px] border-[#FFD154] bg-[#2E2E33]">
                    <SmartImage
                      src={profile?.avatarUrl || DEFAULT_AVATAR_URL}
                      alt={profile?.name || "Profil"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAvatarModalOpen(true)}
                    className="orb p absolute -bottom-1 -right-1"
                    style={{ width: 26, height: 26, background: "#FFD154" }}
                    aria-label="Ganti foto profil"
                  >
                    <Icon name="image" size={13} />
                  </button>
                </div>

                <div className="min-w-0">
                  <h2 className="disp text-[26px] text-white truncate">{profile?.name}</h2>
                  <p className="text-xs text-[#9A9AA2] truncate">{profile?.email}</p>
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <span
                      className="mpill"
                      style={{ background: "var(--ice)", color: "var(--ink)" }}
                    >
                      {profile?.badge || "CocokIn Explorer"}
                    </span>
                    <span className="tag uppercase">
                      {authUser ? authUser.role : "Tamu"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => (isEditing ? setIsEditing(false) : openEditForm())}
                className="chip p text-xs shrink-0"
              >
                {isEditing ? "Batal" : "Edit"}
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-2.5 pt-2 border-t border-[#2E2E33]">
                <div>
                  <label className="micro text-[#9A9AA2] block mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="micro text-[#9A9AA2] block mb-1">Nomor Telepon</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="micro text-[#9A9AA2] block mb-1">Bio Singkat</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={2}
                    className={cn(inputCls, "resize-none")}
                  />
                </div>
                {authUser?.role === "owner" && (
                  <>
                    <div>
                      <label className="micro text-[#9A9AA2] block mb-1">Nama Bisnis</label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="micro text-[#9A9AA2] block mb-1">No. KTP Pemilik</label>
                        <input
                          type="text"
                          value={ownerKtpNumber}
                          onChange={(e) => setOwnerKtpNumber(e.target.value)}
                          className={cn(inputCls, "mono")}
                        />
                      </div>
                      <div>
                        <label className="micro text-[#9A9AA2] block mb-1">Rekening Bank</label>
                        <input
                          type="text"
                          value={bankAccount}
                          onChange={(e) => setBankAccount(e.target.value)}
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </>
                )}
                {authUser?.role === "admin" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="micro text-[#9A9AA2] block mb-1">Staff ID</label>
                      <input
                        type="text"
                        value={staffId}
                        onChange={(e) => setStaffId(e.target.value)}
                        className={cn(inputCls, "mono")}
                      />
                    </div>
                    <div>
                      <label className="micro text-[#9A9AA2] block mb-1">Departemen</label>
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
                <button type="submit" className="btn pri p w-full !h-11 text-xs">
                  <Icon name="check" size={15} />
                  <span>Simpan Perubahan</span>
                </button>
              </form>
            ) : (
              <div className="space-y-2.5">
                <p className="rounded-[18px] bg-[#2E2E33] px-4 py-3 text-xs text-white/90 italic">
                  &ldquo;{profile?.bio}&rdquo;
                </p>
                {authUser?.role === "owner" && (
                  <div className="rounded-[18px] bg-[#2E2E33] px-4 py-3 space-y-1.5 text-xs">
                    <div className="row">
                      <span className="text-[#9A9AA2]">Nama Bisnis</span>
                      <span className="font-bold text-white">{profile?.businessName || "-"}</span>
                    </div>
                    <div className="row">
                      <span className="text-[#9A9AA2]">No. KTP</span>
                      <span className="mono text-white">
                        {profile?.ownerKtpNumber
                          ? `${"•".repeat(Math.max(0, profile.ownerKtpNumber.length - 4))}${profile.ownerKtpNumber.slice(-4)}`
                          : "-"}
                      </span>
                    </div>
                    <div className="row">
                      <span className="text-[#9A9AA2]">Rekening Bank</span>
                      <span className="font-semibold text-[#A8ECFF]">{profile?.bankAccount || "-"}</span>
                    </div>
                  </div>
                )}
                {authUser?.role === "admin" && (
                  <div className="rounded-[18px] bg-[#2E2E33] px-4 py-3 space-y-1.5 text-xs">
                    <div className="row">
                      <span className="text-[#9A9AA2]">Staff ID</span>
                      <span className="mono font-bold text-[#FFD154]">{profile?.staffId || "-"}</span>
                    </div>
                    <div className="row">
                      <span className="text-[#9A9AA2]">Departemen</span>
                      <span className="font-semibold text-white">{profile?.department || "-"}</span>
                    </div>
                  </div>
                )}
                {(!authUser || authUser.role === "user") && (
                  <div className="rounded-[18px] bg-[#2E2E33] px-4 py-2.5 row text-xs">
                    <span className="text-[#9A9AA2]">Lokasi Saat Ini</span>
                    <span className="font-semibold text-[#A8ECFF] truncate max-w-[60%]">
                      {userLocation.label}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. Activity Bento Stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <Link
              href="/saved"
              className="card p lift text-center no-underline"
              style={{ background: "var(--coral)", color: "var(--ink)" }}
            >
              <div className="micro">Favorit</div>
              <div className="disp text-[36px] mono mt-1">{favorites.length}</div>
            </Link>
            <Link
              href="/saved"
              className="card p lift text-center no-underline"
              style={{ background: "var(--yellow)", color: "var(--ink)" }}
            >
              <div className="micro">Rencana</div>
              <div className="disp text-[36px] mono mt-1">{plans.length}</div>
            </Link>
            <Link
              href="/manage"
              className="card p lift text-center no-underline"
              style={{ background: "var(--ice)", color: "var(--ink)" }}
            >
              <div className="micro">Database</div>
              <div className="disp text-[36px] mono mt-1">{places.length}</div>
            </Link>
          </div>

          {/* 3. Auth & Demo Role Switcher */}
          <section className="card space-y-3.5">
            <div className="row border-b border-[#2E2E33] pb-2.5">
              <div className="micro text-[#A8ECFF]">Akun &amp; Sesi Login</div>
              {authUser && (
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    toast("Berhasil keluar dari akun", "default");
                  }}
                  className="text-xs font-bold text-[#FF6B57] hover:underline"
                >
                  Keluar
                </button>
              )}
            </div>

            <div>
              <p className="text-[11px] text-[#9A9AA2] mb-2">
                Ganti cepat akun demo (sandi: <code className="mono text-white">cocokin123</code>):
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { role: "user" as AccountRole, label: "Explorer" },
                  { role: "owner" as AccountRole, label: "Pemilik" },
                  { role: "admin" as AccountRole, label: "Admin" },
                ].map((item) => {
                  const active = authUser?.role === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      disabled={authSubmitting}
                      onClick={() => handleDemoLogin(item.role, item.label)}
                      className={cn("chip p justify-center", active && "on c")}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {!authUser && (
              <div className="space-y-3 pt-2 border-t border-[#2E2E33]">
                <div className="seg" style={{ "--x": authTab === "login" ? "0%" : "100%" } as React.CSSProperties}>
                  <button
                    type="button"
                    onClick={() => setAuthTab("login")}
                    className={cn("p text-xs", authTab === "login" && "on")}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab("register")}
                    className={cn("p text-xs", authTab === "register" && "on")}
                  >
                    Daftar Baru
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className="space-y-2">
                  {authTab === "register" && (
                    <>
                      <input
                        type="text"
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Nama lengkap"
                        required
                        className={inputCls}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setAuthRole("user")}
                          className={cn("chip p justify-center", authRole === "user" && "on c")}
                        >
                          Pengunjung
                        </button>
                        <button
                          type="button"
                          onClick={() => setAuthRole("owner")}
                          className={cn("chip p justify-center", authRole === "owner" && "on c")}
                        >
                          Pemilik Tempat
                        </button>
                      </div>
                      <input
                        type="text"
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        placeholder="Nomor telepon (opsional)"
                        className={inputCls}
                      />
                      {authRole === "owner" && (
                        <>
                          <input
                            type="text"
                            value={authBusinessName}
                            onChange={(e) => setAuthBusinessName(e.target.value)}
                            placeholder="Nama bisnis / usaha"
                            className={inputCls}
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={authKtpNumber}
                              onChange={(e) => setAuthKtpNumber(e.target.value)}
                              placeholder="No. KTP (opsional)"
                              className={cn(inputCls, "mono")}
                            />
                            <input
                              type="text"
                              value={authBankAccount}
                              onChange={(e) => setAuthBankAccount(e.target.value)}
                              placeholder="Rekening bank (opsional)"
                              className={inputCls}
                            />
                          </div>
                        </>
                      )}
                    </>
                  )}
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Email (misal: budi@cocokin.id)"
                    required
                    className={inputCls}
                  />
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Kata sandi (minimal 6 karakter)"
                    required
                    className={inputCls}
                  />
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="btn pri p w-full !h-11 text-xs disabled:opacity-50"
                  >
                    {authSubmitting
                      ? "Memproses..."
                      : authTab === "login"
                      ? "Masuk"
                      : "Buat Akun"}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Default Preferences, Settings, Storage */}
        <div className="col">
          {/* Default Preferences */}
          <section className="card space-y-4">
            <div className="row border-b border-[#2E2E33] pb-2.5">
              <h2 className="disp text-[26px]">Preferensi Default</h2>
              <span className="text-[11px] text-[#9A9AA2]">Tersimpan otomatis</span>
            </div>

            <div className="space-y-2">
              <div className="row">
                <span className="micro text-[#9A9AA2]">Maksimal Budget Default</span>
                <span className="mpill mono">{formatRupiahShort(preferences.maxBudget)}</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[50_000, 100_000, 150_000, 300_000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setPreferences({ maxBudget: val });
                      toast(`Budget default: ${formatRupiahShort(val)}`, "success");
                    }}
                    className={cn(
                      "chip p justify-center mono text-xs",
                      preferences.maxBudget === val && "on c"
                    )}
                  >
                    {formatRupiahShort(val)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="row">
                <span className="micro text-[#9A9AA2]">Radius Jarak Default</span>
                <span className="mpill mono">{preferences.maxDistanceKm} km</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 15, 25].map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => {
                      setPreferences({ maxDistanceKm: km });
                      toast(`Radius default: ${km} km`, "success");
                    }}
                    className={cn(
                      "chip p justify-center mono text-xs",
                      preferences.maxDistanceKm === km && "on c"
                    )}
                  >
                    {km} km
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="micro text-[#9A9AA2]">Titik Lokasi Utama</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LOCATION_PRESETS.slice(0, 6).map((loc) => {
                  const isSelected = loc.lat === userLocation.lat && loc.lng === userLocation.lng;
                  return (
                    <button
                      key={loc.label}
                      type="button"
                      onClick={() => {
                        setUserLocation({ lat: loc.lat, lng: loc.lng, label: loc.label });
                        toast(`Lokasi utama: ${loc.label.split(",")[0]}`, "success");
                      }}
                      className={cn("chip p justify-center truncate text-xs", isSelected && "on")}
                    >
                      {loc.label.split(",")[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* System Settings */}
          <section className="card space-y-4">
            <h2 className="disp text-[26px] border-b border-[#2E2E33] pb-2.5">
              Pengaturan Sistem &amp; Layar
            </h2>

            {/* Theme Switcher */}
            <div className="row">
              <div>
                <div className="font-bold text-sm text-white">Tema Tampilan</div>
                <div className="text-xs text-[#9A9AA2]">
                  {currentTheme === "dark"
                    ? "Mode Gelap (Tactile Dark Bento)"
                    : "Mode Terang (Tactile Light Bento)"}
                </div>
              </div>
              <div className="flex gap-1.5 rounded-full bg-[#2E2E33] p-1">
                <button
                  type="button"
                  onClick={() => {
                    if (currentTheme !== "dark") {
                      updateSettings({ theme: "dark" });
                      toast("Tema Gelap diaktifkan", "default");
                    }
                  }}
                  className={cn(
                    "p inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold",
                    currentTheme === "dark" ? "bg-[#A8ECFF] text-[#141416]" : "text-[#9A9AA2]"
                  )}
                >
                  <Icon name="moon" size={14} />
                  <span>Gelap</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentTheme !== "light") {
                      updateSettings({ theme: "light" });
                      toast("Tema Terang diaktifkan", "success");
                    }
                  }}
                  className={cn(
                    "p inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold",
                    currentTheme === "light" ? "bg-[#FFD154] text-[#141416]" : "text-[#9A9AA2]"
                  )}
                >
                  <Icon name="sun" size={14} />
                  <span>Terang</span>
                </button>
              </div>
            </div>

            {/* Layout Mode Switcher */}
            <div className="row pt-3 border-t border-[#2E2E33]">
              <div>
                <div className="font-bold text-sm text-white">Mode Tata Letak Layar</div>
                <div className="text-xs text-[#9A9AA2]">
                  {desktopEnabled
                    ? "Otomatis sesuai perangkat (Mobile / Tablet / Desktop)"
                    : "Pratinjau Bingkai Mobile 430px"}
                </div>
              </div>
              <div className="flex gap-1.5 rounded-full bg-[#2E2E33] p-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!desktopEnabled) {
                      toggleLayoutMode();
                      toast("Mode responsif otomatis (Mobile / Tablet / Desktop) diaktifkan", "success");
                    }
                  }}
                  className={cn(
                    "p rounded-full px-3 py-1.5 text-xs font-bold",
                    desktopEnabled ? "bg-[#A8ECFF] text-[#141416]" : "text-[#9A9AA2]"
                  )}
                >
                  Otomatis
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (desktopEnabled) {
                      toggleLayoutMode();
                      toast("Pratinjau Mobile 430px diaktifkan", "default");
                    }
                  }}
                  className={cn(
                    "p rounded-full px-3 py-1.5 text-xs font-bold",
                    !desktopEnabled ? "bg-[#A8ECFF] text-[#141416]" : "text-[#9A9AA2]"
                  )}
                >
                  Mobile 430px
                </button>
              </div>
            </div>

            {/* Auto Location */}
            <div className="row pt-3 border-t border-[#2E2E33]">
              <div>
                <div className="font-bold text-sm text-white">Deteksi Lokasi Otomatis</div>
                <div className="text-xs text-[#9A9AA2]">Sesuaikan jarak dengan GPS perangkat</div>
              </div>
              <button
                type="button"
                onClick={handleToggleAutoLocation}
                className={cn(
                  "p h-7 w-12 rounded-full relative transition-colors",
                  settings.autoLocation ? "bg-[#FF6B57]" : "bg-[#2E2E33]"
                )}
                aria-label="Toggle GPS otomatis"
              >
                <span
                  className={cn(
                    "block h-5 w-5 rounded-full bg-white transition-transform",
                    settings.autoLocation ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Visit Reminders */}
            <div className="row pt-3 border-t border-[#2E2E33]">
              <div>
                <div className="font-bold text-sm text-white">Pengingat Jadwal Kunjungan</div>
                <div className="text-xs text-[#9A9AA2]">Banner pengingat jadwal hari ini</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    notifications: {
                      ...settings.notifications,
                      visitReminders: !settings.notifications?.visitReminders,
                    },
                  })
                }
                className={cn(
                  "p h-7 w-12 rounded-full relative transition-colors",
                  settings.notifications?.visitReminders ? "bg-[#FF6B57]" : "bg-[#2E2E33]"
                )}
                aria-label="Toggle pengingat jadwal"
              >
                <span
                  className={cn(
                    "block h-5 w-5 rounded-full bg-white transition-transform",
                    settings.notifications?.visitReminders ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Crowd Alerts */}
            <div className="row pt-3 border-t border-[#2E2E33]">
              <div>
                <div className="font-bold text-sm text-white">Peringatan Keramaian Live</div>
                <div className="text-xs text-[#9A9AA2]">Info saat tempat favorit sedang sepi</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    notifications: {
                      ...settings.notifications,
                      crowdAlerts: !settings.notifications?.crowdAlerts,
                    },
                  })
                }
                className={cn(
                  "p h-7 w-12 rounded-full relative transition-colors",
                  settings.notifications?.crowdAlerts ? "bg-[#FF6B57]" : "bg-[#2E2E33]"
                )}
                aria-label="Toggle peringatan keramaian"
              >
                <span
                  className={cn(
                    "block h-5 w-5 rounded-full bg-white transition-transform",
                    settings.notifications?.crowdAlerts ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Distance Unit */}
            <div className="row pt-3 border-t border-[#2E2E33]">
              <div>
                <div className="font-bold text-sm text-white">Satuan Jarak</div>
                <div className="text-xs text-[#9A9AA2]">Format display pada kartu</div>
              </div>
              <div className="flex gap-1.5 rounded-full bg-[#2E2E33] p-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ distanceUnit: "km" })}
                  className={cn(
                    "p rounded-full px-3 py-1 text-xs font-bold mono",
                    settings.distanceUnit === "km"
                      ? "bg-[#FFD154] text-[#141416]"
                      : "text-[#9A9AA2]"
                  )}
                >
                  km
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ distanceUnit: "m" })}
                  className={cn(
                    "p rounded-full px-3 py-1 text-xs font-bold mono",
                    settings.distanceUnit === "m"
                      ? "bg-[#FFD154] text-[#141416]"
                      : "text-[#9A9AA2]"
                  )}
                >
                  meter
                </button>
              </div>
            </div>
          </section>

          {/* Storage & Sync */}
          <section className="card space-y-3">
            <div className="row border-b border-[#2E2E33] pb-2.5">
              <h2 className="disp text-[26px]">Database &amp; Cadangan</h2>
              <span
                className="mpill"
                style={{
                  background: dbMode === "offline" ? "var(--coral)" : "var(--ice)",
                  color: "var(--ink)",
                }}
              >
                {dbMode === "vercel-ephemeral"
                  ? "Vercel Ephemeral"
                  : dbMode === "offline"
                  ? "Offline"
                  : "SQLite Online"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="btn p w-full !h-11 text-xs"
              style={{ background: "var(--ice)", color: "var(--ink)" }}
            >
              <Icon name="refresh" size={15} className={isSyncing ? "animate-spin" : ""} />
              <span>{isSyncing ? "Menyinkronkan..." : "Sinkronkan dengan Database SQL"}</span>
            </button>

            <button
              type="button"
              onClick={handleExportData}
              className="btn sec p w-full !h-11 text-xs"
            >
              <Icon name="download" size={15} />
              <span>Ekspor Data Cadangan (JSON)</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (
                  confirm("Reset seluruh data demo ke kondisi awal database? (Membutuhkan akun Admin)")
                ) {
                  const ok = await resetDemo();
                  if (ok) toast("Data demo berhasil direset ✓", "success");
                }
              }}
              className="btn p w-full !h-11 text-xs"
              style={{ background: "var(--coral)", color: "var(--ink)" }}
            >
              <Icon name="reset" size={15} />
              <span>Reset Seluruh Data Demo (Admin)</span>
            </button>
          </section>
        </div>
      </div>

      {/* Avatar Picker Sheet */}
      <BottomSheet
        open={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        title="Pilih Avatar Profil"
        subtitle="Pilih tampilan foto untuk profil CocokIn"
      >
        <div className="grid grid-cols-2 gap-3 pt-3 pb-4">
          {AVATAR_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={async () => {
                const ok = await saveProfile({ avatarUrl: preset.url });
                setAvatarModalOpen(false);
                if (ok) toast(`Avatar diubah: ${preset.label} ✓`, "success");
              }}
              className="card p flex flex-col items-center gap-2.5 text-center"
            >
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#FFD154]">
                <SmartImage
                  src={preset.url}
                  alt={preset.label}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs font-bold text-white truncate max-w-full">
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}
