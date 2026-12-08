"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { TopHeader } from "@/components/layout/TopHeader";
import { CoverPhotoSheet } from "@/components/manage/CoverPhotoSheet";
import { MenuEditorSheet } from "@/components/manage/MenuEditorSheet";
import { NewPlaceSheet } from "@/components/manage/NewPlaceSheet";
import { PlaceStatsSheet } from "@/components/manage/PlaceStatsSheet";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL } from "@/lib/bento-theme";
import { CROWD_META, labelOf } from "@/lib/constants";
import type { CrowdLevel, Place } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

export default function ManagePage() {
  const places = useAppStore((s) => s.places);
  const role = useAppStore((s) => s.role);
  const setRole = useAppStore((s) => s.setRole);
  const ownerName = useAppStore((s) => s.ownerName);
  const authUser = useAppStore((s) => s.authUser);
  const loginDemo = useAppStore((s) => s.loginDemo);

  const verifyPlace = useAppStore((s) => s.verifyPlace);
  const rejectPlace = useAppStore((s) => s.rejectPlace);
  const updateCrowd = useAppStore((s) => s.updateCrowd);
  const deletePlace = useAppStore((s) => s.deletePlace);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const toast = useToast((s) => s.show);

  const [newPlaceOpen, setNewPlaceOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [menuEditorPlace, setMenuEditorPlace] = useState<Place | null>(null);
  const [statsPlace, setStatsPlace] = useState<Place | null>(null);
  const [coverPhotoPlace, setCoverPhotoPlace] = useState<Place | null>(null);
  const [adminSearch, setAdminSearch] = useState("");

  const [showAllPlacesInDemo, setShowAllPlacesInDemo] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const canManagePlaces = Boolean(
    authUser && (authUser.role === "owner" || authUser.role === "admin")
  );
  const canModerate = Boolean(authUser && authUser.role === "admin");

  const pendingPlaces = useMemo(
    () => places.filter((p) => p.verification === "pending"),
    [places]
  );
  const verifiedPlaces = useMemo(
    () => places.filter((p) => p.verification === "verified"),
    [places]
  );
  const rejectedPlaces = useMemo(
    () => places.filter((p) => p.verification === "rejected"),
    [places]
  );

  const myPlaces = useMemo(() => {
    if (showAllPlacesInDemo) return places;
    const activeName = authUser?.name || ownerName;
    if (authUser?.role === "owner") {
      return places.filter(
        (p) =>
          p.ownerAccountId === authUser.id ||
          p.ownerName === activeName ||
          p.verification === "pending"
      );
    }
    return places.filter(
      (p) =>
        p.ownerName === activeName ||
        p.ownerName === "Budi Santoso" ||
        p.ownerName === "Rina Kartika" ||
        p.ownerName === "Dimas Prasetyo" ||
        p.verification === "pending"
    );
  }, [places, ownerName, authUser, showAllPlacesInDemo]);

  const handleCrowdChange = async (placeId: string, level: CrowdLevel) => {
    const ok = await updateCrowd(placeId, level);
    if (ok) {
      toast(`Status keramaian: ${CROWD_META[level].label}`, "success");
    }
  };

  const handleVerify = async (id: string, name: string) => {
    const ok = await verifyPlace(id);
    if (ok) toast(`${name} disetujui & terbit ✓`, "success");
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) {
      toast("Harap masukkan alasan penolakan", "error");
      return;
    }
    const ok = await rejectPlace(id, rejectReason.trim());
    if (ok) {
      setRejectingId(null);
      setRejectReason("");
      toast("Tempat ditolak dengan catatan", "default");
    }
  };

  const handleQuickDemoRole = async (demoRole: "owner" | "admin") => {
    const ok = await loginDemo(demoRole);
    if (ok) {
      setRole(demoRole);
      toast(
        `Masuk sebagai ${demoRole === "admin" ? "Admin Kurator" : "Pemilik Demo"} ✓`,
        "success"
      );
    }
  };

  const displayOwnerName = authUser?.name || ownerName;

  return (
    <>
      <TopHeader />

      {/* Title & Actions */}
      <div
        className="rise mb-4 flex flex-wrap items-end justify-between gap-3"
        style={{ "--n": 1 } as React.CSSProperties}
      >
        <div>
          <h1 className="disp text-[44px]">Kelola Tempat</h1>
          <p className="text-xs text-[#9A9AA2] mt-1">
            {authUser
              ? `${authUser.name} (${authUser.role})`
              : "Portal Pemilik Tempat & Admin Kurator"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/reports" className="chip p no-underline">
            <Icon name="fileText" size={14} />
            <span>Laporan</span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              if (!canModerate) {
                toast("Reset database membutuhkan sesi Admin Kurator", "error");
                return;
              }
              if (confirm("Reset seluruh data demo ke kondisi awal?")) {
                const ok = await resetDemo();
                if (ok) toast("Data demo berhasil direset ✓", "success");
              }
            }}
            className="orb dark p"
            title="Reset Data Demo (Admin)"
            aria-label="Reset Data Demo"
          >
            <Icon name="reset" />
          </button>
        </div>
      </div>

      {/* 4 Colored Bento KPI Cards */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4 rise"
        style={{ "--n": 2 } as React.CSSProperties}
      >
        <div className="card" style={{ background: "var(--coral)", color: "var(--ink)" }}>
          <div className="micro">Total Tempat</div>
          <div className="disp text-[40px] mono mt-1">{places.length}</div>
        </div>
        <div className="card" style={{ background: "var(--ice)", color: "var(--ink)" }}>
          <div className="micro">Terverifikasi</div>
          <div className="disp text-[40px] mono mt-1">{verifiedPlaces.length}</div>
        </div>
        <div className="card" style={{ background: "var(--yellow)", color: "var(--ink)" }}>
          <div className="micro">Menunggu</div>
          <div className="disp text-[40px] mono mt-1">{pendingPlaces.length}</div>
        </div>
        <div className="card" style={{ background: "var(--peri)", color: "var(--white)" }}>
          <div className="micro">Perlu Perbaikan</div>
          <div className="disp text-[40px] mono mt-1">{rejectedPlaces.length}</div>
        </div>
      </div>

      {/* Auth Guard Banner */}
      {((role === "owner" && !canManagePlaces) || (role === "admin" && !canModerate)) && (
        <section
          className="card mb-4 space-y-3 rise"
          style={{
            "--n": 3,
            background: "var(--yellow)",
            color: "var(--ink)",
          } as React.CSSProperties}
        >
          <div className="flex items-start gap-3">
            <span className="orb" style={{ background: "#141416", color: "#FFD154" }}>
              <Icon name="lock" />
            </span>
            <div>
              <h2 className="disp text-[22px]">
                {role === "admin"
                  ? "Akses Khusus Admin Kurator"
                  : "Masuk sebagai Pemilik atau Admin"}
              </h2>
              <p className="text-xs font-semibold opacity-85 mt-0.5">
                {authUser
                  ? `Kamu sedang masuk sebagai "${authUser.role}". Beralih cepat ke akun demo untuk mencoba aksi ini:`
                  : "API pengelolaan tempat dilindungi sesi. Gunakan login cepat demo di bawah atau masuk lewat menu Akun:"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {role === "owner" && (
              <button
                type="button"
                onClick={() => handleQuickDemoRole("owner")}
                className="chip p !bg-[#141416] !text-[#FFFFFF]"
              >
                Masuk Pemilik Demo
              </button>
            )}
            <button
              type="button"
              onClick={() => handleQuickDemoRole("admin")}
              className="chip p !bg-[#FFFFFF] !text-[#141416]"
            >
              Masuk Admin Kurator
            </button>
            <Link href="/profile" className="chip p !bg-[#2E2E33] !text-white no-underline">
              Buka Halaman Akun
            </Link>
          </div>
        </section>
      )}

      {/* Segmented Role Switcher */}
      <div
        className="seg rise mb-5 max-w-[520px]"
        style={{
          "--n": 3,
          "--x": role === "owner" ? "0%" : "100%",
        } as React.CSSProperties}
      >
        <button
          type="button"
          onClick={() => setRole("owner")}
          className={cn("p flex items-center justify-center gap-2", role === "owner" && "on")}
        >
          <Icon name="store" size={16} />
          <span>Pemilik Tempat</span>
        </button>
        <button
          type="button"
          onClick={() => setRole("admin")}
          className={cn("p flex items-center justify-center gap-2", role === "admin" && "on")}
        >
          <Icon name="shield" size={16} />
          <span>Admin Kurator ({pendingPlaces.length})</span>
        </button>
      </div>

      {/* SECTION 1: OWNER VIEW */}
      {role === "owner" && (
        <div className="space-y-4">
          <section className="card row flex-wrap gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="orb" style={{ background: "var(--yellow)", color: "var(--ink)" }}>
                <Icon name="store" />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-white text-sm truncate">{displayOwnerName}</div>
                <div className="text-xs text-[#9A9AA2]">{myPlaces.length} Tempat Terdaftar</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllPlacesInDemo((v) => !v)}
                className="chip p text-xs"
              >
                {showAllPlacesInDemo ? "Milikku Saja" : "Semua Demo"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingPlace(null);
                  setNewPlaceOpen(true);
                }}
                className="btn pri p !h-11 !px-5 text-xs"
              >
                <Icon name="plus" size={16} />
                <span>Tambah Tempat</span>
              </button>
            </div>
          </section>

          <div className="stack cols">
            {myPlaces.map((p, idx) => {
              const vis = CAT_VISUAL[p.category];
              const isPending = p.verification === "pending";
              const isRejected = p.verification === "rejected";
              return (
                <article
                  key={p.id}
                  className="card lift rise space-y-3"
                  style={{ "--n": Math.min(idx, 10) } as React.CSSProperties}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="av photo" style={{ border: `2px solid ${vis.bg}` }}>
                        <SmartImage
                          src={p.images[0]}
                          alt={p.name}
                          category={p.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="micro text-[#9A9AA2]">
                            {labelOf.category(p.category)} · {p.area}
                          </span>
                          {isPending && (
                            <span
                              className="mpill"
                              style={{ background: "var(--yellow)", color: "var(--ink)" }}
                            >
                              Menunggu
                            </span>
                          )}
                          {isRejected && (
                            <span className="mpill">Ditolak</span>
                          )}
                        </div>
                        <h3 className="disp text-[24px] text-white truncate">{p.name}</h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlace(p);
                          setNewPlaceOpen(true);
                        }}
                        className="orb dark p"
                        style={{ width: 34, height: 34 }}
                        aria-label="Edit tempat"
                      >
                        <Icon name="edit" size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (confirm(`Hapus listing ${p.name}?`)) {
                            const ok = await deletePlace(p.id);
                            if (ok) toast(`Listing ${p.name} dihapus`, "default");
                          }
                        }}
                        className="orb dark p"
                        style={{ width: 34, height: 34 }}
                        aria-label="Hapus tempat"
                      >
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  </div>

                  {isRejected && (
                    <div
                      className="rounded-[18px] p-3 row"
                      style={{ background: "var(--coral)", color: "var(--ink)" }}
                    >
                      <div className="min-w-0">
                        <div className="micro">Catatan Kurator</div>
                        <div className="text-xs font-bold truncate">
                          {p.rejectionReason || "Perlu pembaruan data."}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlace(p);
                          setNewPlaceOpen(true);
                        }}
                        className="chip p !bg-[#141416] !text-white text-xs shrink-0"
                      >
                        Perbaiki
                      </button>
                    </div>
                  )}

                  {/* Live Crowd Selector */}
                  <div className="rounded-[20px] bg-[#2E2E33] p-3 space-y-2">
                    <div className="row">
                      <span className="micro text-white">Status Kepadatan Live</span>
                      <span className="text-[11px] text-[#9A9AA2] mono">
                        {timeAgo(p.crowdUpdatedAt)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(["low", "medium", "high"] as CrowdLevel[]).map((lvl) => {
                        const active = p.crowdLevel === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => handleCrowdChange(p.id, lvl)}
                            className={cn(
                              "p rounded-full py-2 text-xs font-bold",
                              active
                                ? "bg-[#A8ECFF] text-[#141416]"
                                : "bg-[#212124] text-[#9A9AA2] hover:text-white"
                            )}
                          >
                            {CROWD_META[lvl].label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="grid grid-cols-5 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCoverPhotoPlace(p)}
                      className="p rounded-[16px] bg-[#FFD154] text-[#141416] py-2.5 text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <Icon name="image" size={13} />
                      <span>Foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlace(p);
                        setNewPlaceOpen(true);
                      }}
                      className="p rounded-[16px] bg-[#2E2E33] py-2.5 text-[11px] font-bold text-white flex items-center justify-center gap-1"
                    >
                      <Icon name="edit" size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMenuEditorPlace(p)}
                      className="p rounded-[16px] bg-[#2E2E33] py-2.5 text-[11px] font-bold text-white flex items-center justify-center gap-1"
                    >
                      <Icon name="utensils" size={13} />
                      <span>Menu</span>
                    </button>
                    <Link
                      href={`/place/${p.id}`}
                      className="p rounded-[16px] bg-[#2E2E33] py-2.5 text-[11px] font-bold text-white flex items-center justify-center gap-1 no-underline"
                    >
                      <Icon name="eye" size={13} />
                      <span>Lihat</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setStatsPlace(p)}
                      className="p rounded-[16px] bg-[#2E2E33] py-2.5 text-[11px] font-bold text-white flex items-center justify-center gap-1"
                    >
                      <Icon name="chart" size={13} />
                      <span>Stat</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: ADMIN CURATOR VIEW */}
      {role === "admin" && (
        <div className="space-y-4">
          <div className="sec" style={{ marginTop: 0 }}>
            <h2 className="disp">Antrean Kurasi</h2>
            <span>{pendingPlaces.length} Menunggu Verifikasi</span>
          </div>

          {pendingPlaces.length > 0 ? (
            <div className="stack cols">
              {pendingPlaces.map((p) => {
                const vis = CAT_VISUAL[p.category];
                return (
                  <article key={p.id} className="card space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="av photo" style={{ border: `2px solid ${vis.bg}` }}>
                        <SmartImage
                          src={p.images[0]}
                          alt={p.name}
                          category={p.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="row">
                          <span className="micro text-[#FFD154]">
                            {labelOf.category(p.category)} · {p.area}
                          </span>
                          <span className="text-[11px] text-[#9A9AA2] mono">
                            {timeAgo(p.submittedAt || new Date().toISOString())}
                          </span>
                        </div>
                        <h3 className="disp text-[24px] text-white truncate mt-0.5">
                          {p.name}
                        </h3>
                        <p className="text-xs text-[#9A9AA2]">
                          Diajukan oleh <strong className="text-white">{p.ownerName || "Mitra"}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="rounded-[18px] bg-[#2E2E33] px-3.5 py-2.5 row text-xs">
                      <span className="truncate text-[#9A9AA2]">{p.address}</span>
                      <Link
                        href={`/place/${p.id}`}
                        className="text-[#A8ECFF] font-bold shrink-0 no-underline hover:underline"
                      >
                        Pratinjau
                      </Link>
                    </div>

                    {rejectingId === p.id ? (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Alasan penolakan (misal: Foto kurang jelas)..."
                          className="w-full rounded-full bg-[#2E2E33] px-4 py-2.5 text-xs text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#FF6B57]"
                        />
                        <div className="cta !mt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason("");
                            }}
                            className="btn sec p !h-10 text-xs"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(p.id)}
                            className="btn pri p !h-10 text-xs"
                          >
                            Kirim Penolakan
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="cta !mt-1">
                        <button
                          type="button"
                          onClick={() => setRejectingId(p.id)}
                          className="btn sec p !h-11 text-xs flex-1"
                        >
                          <Icon name="x" size={15} />
                          <span>Tolak</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerify(p.id, p.name)}
                          className="btn p !h-11 text-xs flex-1"
                          style={{ background: "var(--ice)", color: "var(--ink)" }}
                        >
                          <Icon name="check" size={15} />
                          <span>Setujui</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/logo.webp" alt="" />
              <p className="font-bold text-white text-base">Semua pengajuan telah diproses!</p>
              <p className="text-xs text-[#9A9AA2] mt-1">
                Saat ini tidak ada tempat baru dalam antrean verifikasi.
              </p>
            </div>
          )}

          {/* Admin All-Places Custom Foto Depan Manager */}
          <div className="sec">
            <h2 className="disp">Kustomisasi Foto &amp; Semua Tempat</h2>
            <span>{places.length} terdaftar</span>
          </div>

          <div className="search">
            <Icon name="search" className="text-[#9A9AA2]" />
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Cari nama tempat atau area untuk ubah foto depan..."
              aria-label="Cari tempat untuk admin"
            />
          </div>

          <div className="stack cols">
            {places
              .filter((p) => {
                const q = adminSearch.trim().toLowerCase();
                return !q || `${p.name} ${p.area} ${p.category}`.toLowerCase().includes(q);
              })
              .map((p) => {
                const vis = CAT_VISUAL[p.category];
                return (
                  <article key={`adm-${p.id}`} className="card space-y-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="av photo" style={{ border: `2px solid ${vis.bg}` }}>
                        <SmartImage
                          src={p.images[0]}
                          alt={p.name}
                          category={p.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="micro text-[#9A9AA2] truncate">
                          {labelOf.category(p.category)} · {p.area} · {p.verification}
                        </div>
                        <h3 className="disp text-[22px] text-white truncate">{p.name}</h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCoverPhotoPlace(p)}
                        className="p rounded-[16px] bg-[#FFD154] text-[#141416] py-2.5 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Icon name="image" size={13} />
                        <span>Foto Depan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlace(p);
                          setNewPlaceOpen(true);
                        }}
                        className="p rounded-[16px] bg-[#2E2E33] py-2.5 text-[11px] font-bold text-white flex items-center justify-center gap-1"
                      >
                        <Icon name="edit" size={13} />
                        <span>Edit Data</span>
                      </button>
                      <Link
                        href={`/place/${p.id}`}
                        className="p rounded-[16px] bg-[#2E2E33] py-2.5 text-[11px] font-bold text-white flex items-center justify-center gap-1 no-underline"
                      >
                        <Icon name="eye" size={13} />
                        <span>Detail</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
          </div>
        </div>
      )}

      <NewPlaceSheet
        key={editingPlace?.id ?? "new"}
        open={newPlaceOpen}
        editingPlace={editingPlace}
        onClose={() => {
          setNewPlaceOpen(false);
          setEditingPlace(null);
        }}
      />

      {menuEditorPlace && (
        <MenuEditorSheet
          key={menuEditorPlace.id}
          place={menuEditorPlace}
          open={Boolean(menuEditorPlace)}
          onClose={() => setMenuEditorPlace(null)}
        />
      )}

      {statsPlace && (
        <PlaceStatsSheet
          key={statsPlace.id}
          place={statsPlace}
          open={Boolean(statsPlace)}
          onClose={() => setStatsPlace(null)}
        />
      )}

      {coverPhotoPlace && (
        <CoverPhotoSheet
          key={coverPhotoPlace.id}
          place={coverPhotoPlace}
          open={Boolean(coverPhotoPlace)}
          onClose={() => setCoverPhotoPlace(null)}
        />
      )}
    </>
  );
}
