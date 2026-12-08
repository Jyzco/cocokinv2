"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ReviewsSection } from "@/components/place/ReviewsSection";
import { VibeVideoModal } from "@/components/place/VibeVideoModal";
import { VisitPlanSheet } from "@/components/place/VisitPlanSheet";
import { DragScroll } from "@/components/ui/DragScroll";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL, CROWD_BENTO, getPlaceClayIcon } from "@/lib/bento-theme";
import { ATMOSPHERES, CROWD_META, FACILITIES, labelOf } from "@/lib/constants";
import { evaluatePlace } from "@/lib/matching";
import type { CrowdLevel } from "@/lib/types";
import { useWeather } from "@/lib/use-weather";
import {
  calculateNavigationRoute,
  cn,
  estimateCrowdSlots,
  formatDistance,
  formatPriceRange,
  formatRupiah,
  isOpenNow,
  openStreetMapEmbedUrl,
  relativeDayLabel,
  timeAgo,
  toDateKey,
} from "@/lib/utils";
import { useAppStore, usePlace, useToast } from "@/store/app-store";

type DetailTab = "plan" | "info" | "reviews";
const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default function PlaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const place = usePlace(id);
  const prefs = useAppStore((s) => s.preferences);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const isFav = useAppStore((s) => s.favorites.includes(id));
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const updateCrowd = useAppStore((s) => s.updateCrowd);
  const addPlan = useAppStore((s) => s.addPlan);
  const allPlans = useAppStore((s) => s.plans);
  const toast = useToast((s) => s.show);

  const { weather } = useWeather(
    place?.coords.lat ?? userLocation.lat,
    place?.coords.lng ?? userLocation.lng
  );

  const [activeTab, setActiveTab] = useState<DetailTab>("plan");
  const [planOpen, setPlanOpen] = useState(false);
  const [planKey, setPlanKey] = useState(0);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [heartPulse, setHeartPulse] = useState(false);

  const days = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      return {
        key: toDateKey(d),
        dayName: DAY_NAMES[d.getDay()],
        dayNum: d.getDate(),
      };
    });
  }, []);

  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [selectedSlot, setSelectedSlot] = useState("14:00");
  const [guests, setGuests] = useState(2);
  const [quickNotes, setQuickNotes] = useState("");

  const evaluation = useMemo(
    () => (place ? evaluatePlace(place, prefs, userLocation) : null),
    [place, prefs, userLocation]
  );

  const crowdForecasts = useMemo(
    () => (place ? estimateCrowdSlots(place) : []),
    [place]
  );

  const nextPlan = useMemo(() => {
    const today = toDateKey(new Date());
    return allPlans
      .filter((p) => p.placeId === id && p.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  }, [allPlans, id]);

  const menuGroups = useMemo(() => {
    const groups = new Map<string, NonNullable<typeof place>["menu"]>();
    place?.menu.forEach((m) => {
      const g = m.group ?? "Menu";
      groups.set(g, [...(groups.get(g) ?? []), m]);
    });
    return [...groups.entries()];
  }, [place]);

  if (!place || !evaluation) {
    return (
      <div className="empty card mt-10 max-w-md mx-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/maps.webp" alt="" />
        <h1 className="disp text-[32px] text-white">Tempat tidak ditemukan</h1>
        <p className="text-xs text-[#9A9AA2] mt-1">
          Mungkin sudah dihapus atau belum terdaftar.
        </p>
        <Link href="/" className="btn pri p mt-4 no-underline">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const { result: match, excludedReason } = evaluation;
  const navRoute = calculateNavigationRoute(userLocation, place.coords, place.name);
  const vis = CAT_VISUAL[place.category];
  const crowdBento = CROWD_BENTO[place.crowdLevel];
  const open = isOpenNow(place.openHours);
  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

  const share = async () => {
    const data = {
      title: place.name,
      text: `${place.name}, cek di CocokIn`,
      url: window.location.href,
    };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        toast("Tautan tempat disalin ✓", "success");
      }
    } catch {
      // cancelled
    }
  };

  const onFav = () => {
    const added = toggleFavorite(place.id);
    setHeartPulse(true);
    setTimeout(() => setHeartPulse(false), 450);
    toast(added ? "Disimpan ke Favorit ♥" : "Dihapus dari Favorit", added ? "success" : "default");
  };

  const handleReportCrowd = async (level: CrowdLevel) => {
    const ok = await updateCrowd(place.id, level);
    if (ok) toast(`Status keramaian diperbarui: ${CROWD_META[level].label}`, "success");
  };

  const handleQuickSavePlan = () => {
    addPlan({
      placeId: place.id,
      date: selectedDate,
      time: selectedSlot,
      guests,
      status: "scheduled",
      notes: quickNotes.trim(),
    });
    setQuickNotes("");
    toast(
      `Rencana disimpan: ${relativeDayLabel(selectedDate)} ${selectedSlot} (${guests} org) ✓`,
      "success"
    );
  };

  const planBuilderCard = (
    <section aria-label="Jadwalkan Kunjungan" className="card space-y-4">
      {nextPlan && (
        <Link
          href="/saved"
          className="flex items-center gap-3 rounded-[22px] bg-[#A8ECFF] text-[#141416] p-3.5 no-underline p"
        >
          <span className="orb" style={{ background: "#141416", color: "#A8ECFF" }}>
            <Icon name="cal" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold truncate">
              Terjadwal {relativeDayLabel(nextPlan.date)},{" "}
              <span className="mono">{nextPlan.time}</span> WIB ({nextPlan.guests ?? 2} org)
            </p>
            <p className="text-[11px] opacity-80 truncate">
              {nextPlan.notes || "Ketuk untuk kelola di halaman Tersimpan"}
            </p>
          </div>
          <span className="go" style={{ width: 28, height: 28, background: "#141416", color: "#FFFFFF" }}>
            <Icon name="chev" size={14} />
          </span>
        </Link>
      )}

      <div>
        <div className="row mb-2">
          <span className="micro text-[#9A9AA2]">Pilih tanggal kunjungan</span>
          <button
            type="button"
            onClick={() => {
              setPlanKey((k) => k + 1);
              setPlanOpen(true);
            }}
            className="text-xs font-bold text-[#A8ECFF] hover:underline"
          >
            14 Hari Lengkap
          </button>
        </div>

        <DragScroll className="days">
          {days.map((d) => {
            const active = d.key === selectedDate;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => setSelectedDate(d.key)}
                className={cn("dy p", active && "on")}
              >
                <small>{d.dayName}</small>
                <b>{d.dayNum}</b>
              </button>
            );
          })}
        </DragScroll>
      </div>

      <div>
        <div className="row mb-2">
          <span className="micro text-[#9A9AA2]">Pilih jam</span>
          <span className="text-[11px] text-[#9A9AA2]">Estimasi keramaian</span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {crowdForecasts.map((slot) => {
            const active = selectedSlot === slot.time;
            return (
              <button
                key={slot.time}
                type="button"
                onClick={() => setSelectedSlot(slot.time)}
                className={cn("tm p flex flex-col items-center !py-2.5", active && "on")}
              >
                <span>{slot.time}</span>
                <span className="text-[9.5px] font-sans font-semibold opacity-80 mt-0.5">
                  {slot.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="row">
        <span className="micro text-[#9A9AA2]">Jumlah orang</span>
        <div className="stp">
          <button
            type="button"
            className="p"
            onClick={() => setGuests((g) => Math.max(1, g - 1))}
            aria-label="Kurangi jumlah orang"
          >
            <Icon name="minus" size={16} />
          </button>
          <b className="mono min-w-[26px] text-center">{guests}</b>
          <button
            type="button"
            className="p"
            onClick={() => setGuests((g) => Math.min(20, g + 1))}
            aria-label="Tambah jumlah orang"
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>

      <input
        type="text"
        value={quickNotes}
        onChange={(e) => setQuickNotes(e.target.value)}
        placeholder="Catatan kunjungan (opsional)..."
        aria-label="Catatan kunjungan"
        className="w-full rounded-full bg-[#2E2E33] px-4 py-3 text-xs text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]"
      />

      <div className="cta">
        <a
          href={navRoute.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn sec p no-underline"
        >
          <Icon name="nav" />
          <span>Navigasi</span>
        </a>
        <button type="button" onClick={handleQuickSavePlan} className="btn pri p">
          <Icon name="cal" />
          <span>Simpan ({selectedSlot})</span>
        </button>
      </div>
    </section>
  );

  const crowdStatusCard = (
    <section aria-label="Status Kepadatan" className="card space-y-3">
      <div className="row">
        <div className="flex items-center gap-3 min-w-0">
          <span className="orb" style={{ background: crowdBento.bg, color: crowdBento.fg }}>
            <Icon name="users" />
          </span>
          <div className="min-w-0">
            <div className="micro text-[#9A9AA2]">Kondisi saat ini</div>
            <div className="font-bold text-white text-base">{crowdBento.label}</div>
          </div>
        </div>
        <span className="mpill mono" style={{ background: "var(--elev)", color: "var(--white)" }}>
          {timeAgo(place.crowdUpdatedAt)}
        </span>
      </div>

      <p className="text-xs text-[#9A9AA2] leading-relaxed">
        {place.crowdLevel === "low"
          ? "Suasana relatif tenang dan kondusif untuk fokus kerja atau belajar dengan banyak meja kosong."
          : place.crowdLevel === "medium"
          ? "Kepadatan sedang dengan beberapa area duduk terisi, cocok untuk diskusi atau nongkrong."
          : "Suasana sedang ramai. Disarankan datang lebih awal atau reservasi tempat."}
      </p>

      <div className="pt-2 border-t border-[#2E2E33] flex flex-wrap items-center justify-between gap-2">
        <span className="micro text-[#9A9AA2]">Bantu lapor kondisi:</span>
        <div className="flex items-center gap-1.5">
          {(["low", "medium", "high"] as CrowdLevel[]).map((lvl) => {
            const meta = CROWD_META[lvl];
            const active = place.crowdLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => handleReportCrowd(lvl)}
                className={cn(
                  "chip p !py-1.5 !px-3 text-xs",
                  active && "on c"
                )}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );

  const infoSections = (
    <div className="space-y-4">
      {/* Match Breakdown */}
      <section aria-label="Analisis Kecocokan" className="card space-y-3.5">
        <div className="row border-b border-[#2E2E33] pb-3">
          <div>
            <div className="micro text-[#FF6B57]">CocokIn Match</div>
            <h2 className="disp text-[28px]">Kenapa Cocok Untukmu</h2>
          </div>
          <span className="mpill mono">{match.score}% cocok</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {match.components.map((comp) => {
            const pct = Math.round(comp.value * 100);
            return (
              <div key={comp.key} className="space-y-1.5">
                <div className="row text-xs">
                  <span className="font-bold text-white">{comp.label}</span>
                  <span className="mono text-[#A8ECFF]">{pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#2E2E33] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FF6B57] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#9A9AA2]">{comp.detail}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Atmospheres & Facilities */}
      <section aria-label="Suasana dan Fasilitas" className="card space-y-4">
        <div>
          <div className="micro text-[#9A9AA2] mb-2">Suasana Tempat</div>
          <div className="flex flex-wrap gap-2">
            {place.atmospheres.map((a) => {
              const meta = ATMOSPHERES.find((item) => item.value === a);
              const matched = match.matchedAtmospheres.includes(a);
              return (
                <span
                  key={a}
                  className={cn(
                    "chip !py-1.5 !px-3 text-xs",
                    matched ? "on c" : "!bg-[#2E2E33] !text-[#9A9AA2]"
                  )}
                >
                  {meta?.label ?? a}
                </span>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[#2E2E33]">
          <div className="micro text-[#9A9AA2] mb-2">Fasilitas Tersedia</div>
          <div className="flex flex-wrap gap-2">
            {place.facilities.map((f) => {
              const meta = FACILITIES.find((item) => item.value === f);
              return (
                <span key={f} className="chip !bg-[#2E2E33] !py-1.5 !px-3 text-xs">
                  <Icon name="check" size={13} className="text-[#A8ECFF]" />
                  <span>{meta?.label ?? f}</span>
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Menu */}
      <section aria-label="Menu Populer" className="card space-y-3">
        <div className="row border-b border-[#2E2E33] pb-3">
          <h2 className="disp text-[28px]">Menu &amp; Harga</h2>
          <span className="text-[11px] text-[#9A9AA2]">
            Update {timeAgo(place.menuUpdatedAt)}
          </span>
        </div>

        {menuGroups.length === 0 ? (
          <p className="text-xs text-[#9A9AA2]">Belum ada daftar menu tercatat.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {menuGroups.map(([groupName, items]) => (
              <div key={groupName} className="space-y-2">
                <div className="micro text-[#FFD154]">{groupName}</div>
                {items.map((item, idx) => (
                  <div
                    key={`${groupName}-${idx}`}
                    className="row text-xs py-1.5 border-b border-[#2E2E33] last:border-none"
                  >
                    <span className="font-semibold text-white">{item.name}</span>
                    <span className="mono text-[#A8ECFF]">
                      {item.price === 0 ? "Gratis" : formatRupiah(item.price)}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Map & Links */}
      <section aria-label="Lokasi dan Peta" className="card space-y-3">
        <div className="row">
          <h2 className="disp text-[28px]">Lokasi Tempat</h2>
          <span className="chip !bg-[#2E2E33] !py-1 !px-3 text-xs">{place.area}</span>
        </div>

        <div className="relative w-full h-56 rounded-[22px] overflow-hidden bg-[#2E2E33]">
          <iframe
            title={`Peta lokasi ${place.name}`}
            src={openStreetMapEmbedUrl(place.coords)}
            width="640"
            height="240"
            className="w-full h-full border-0"
            loading="lazy"
          />
          <div className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full bg-[#141416]/90 px-3 py-1 text-xs font-bold text-white mono">
            {formatDistance(match.distanceKm, distanceUnit)} dari kamu
          </div>
        </div>

        <p className="text-xs text-[#9A9AA2] leading-relaxed">{place.address}</p>

        <div className="flex flex-wrap gap-2">
          {place.phone && (
            <a
              href={`tel:${place.phone.replace(/[^\d+]/g, "")}`}
              className="chip p !bg-[#2E2E33] no-underline text-xs"
            >
              <Icon name="phone" size={14} />
              <span>Telepon</span>
            </a>
          )}
          {place.website && /^https?:\/\//i.test(place.website) && (
            <a
              href={place.website}
              target="_blank"
              rel="noopener noreferrer"
              className="chip p !bg-[#2E2E33] no-underline text-xs"
            >
              <Icon name="globe" size={14} />
              <span>Website</span>
            </a>
          )}
          {place.googleMapsUrl && /^https:\/\//i.test(place.googleMapsUrl) && (
            <a
              href={place.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="chip p !bg-[#2E2E33] no-underline text-xs"
            >
              <Icon name="map" size={14} />
              <span>Google Maps</span>
            </a>
          )}
        </div>
      </section>
    </div>
  );

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Top Bar */}
      <div className="row rise" style={{ "--n": 0 } as React.CSSProperties}>
        <button type="button" onClick={goBack} className="orb p" aria-label="Kembali">
          <Icon name="back" />
        </button>

        <div className="flex items-center gap-2">
          <button type="button" onClick={share} className="orb dark p" aria-label="Bagikan">
            <Icon name="share" />
          </button>
          <button
            type="button"
            onClick={onFav}
            aria-label={isFav ? "Hapus dari favorit" : "Tambah ke favorit"}
            className={cn("orb heart p", isFav && "on", heartPulse && "pulse")}
            style={{ position: "static" }}
          >
            <Icon name="heart" filled={isFav} />
          </button>
        </div>
      </div>

      {/* Hero Banner */}
      <section
        className="dh rise"
        style={{ background: vis.bg, color: vis.fg, "--n": 1 } as React.CSSProperties}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={getPlaceClayIcon(place)} alt={place.name} className="clay" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="mpill mono" style={{ background: "var(--ink)", color: "#FFFFFF" }}>
            {match.score}% cocok
          </span>
          <span className="tag">{labelOf.category(place.category)}</span>
          {place.verification === "verified" && (
            <span className="tag" style={{ background: "var(--ice)", color: "var(--ink)" }}>
              Terverifikasi
            </span>
          )}
        </div>
        <h1 className="disp text-[42px] sm:text-[52px] mt-6 mb-2 max-w-[70%]">{place.name}</h1>
        <p className="text-xs font-bold opacity-85 mb-3">
          ★ {place.rating > 0 ? place.rating.toFixed(1) : "Baru"} ({place.reviewCount} ulasan) ·{" "}
          {place.area}
        </p>
        <div className="tags">
          {place.facilities.map((f) => (
            <span key={f} className="tag">
              {labelOf.facility(f)}
            </span>
          ))}
        </div>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setVideoOpen(true)}
            className="chip p !bg-[#141416] !text-white text-xs"
          >
            <Icon name="play" size={14} filled />
            <span>Putar Video Suasana (0:20)</span>
          </button>
        </div>
      </section>

      {/* Warning if unverified or excluded */}
      {(place.verification !== "verified" || excludedReason) && (
        <div className="rounded-[22px] bg-[#FFD154] text-[#141416] px-4 py-3 text-xs font-bold flex items-center gap-2.5">
          <Icon name="info" size={16} />
          <span>
            {place.verification !== "verified"
              ? `Status tempat: ${place.verification === "pending" ? "Menunggu verifikasi kurator" : `Ditolak (${place.rejectionReason || "perlu perbaikan"})`}`
              : `Catatan filter aktif: ${excludedReason}`}
          </span>
        </div>
      )}

      {/* Photo Strip */}
      {place.images.length > 0 && (
        <DragScroll className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {place.images.map((imgUrl, idx) => (
            <button
              key={`${imgUrl}-${idx}`}
              type="button"
              onClick={() => setSelectedImage(imgUrl)}
              className="p relative flex-none w-56 sm:w-64 h-36 rounded-[24px] overflow-hidden bg-[#212124]"
            >
              <SmartImage
                src={imgUrl}
                alt={`${place.name} foto ${idx + 1}`}
                category={place.category}
                fetchPriority={idx === 0 ? "high" : "auto"}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </DragScroll>
      )}

      {/* 4-Card Quick Facts Bento */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <div className="card !p-4">
          <div className="micro text-[#9A9AA2]">Jarak &amp; Estimasi</div>
          <div className="mono text-base mt-1 text-white">
            {formatDistance(match.distanceKm, distanceUnit)} · ~{navRoute.estimatedTimeMinutes} mnt
          </div>
        </div>
        <div className="card !p-4">
          <div className="micro text-[#9A9AA2]">Harga / Orang</div>
          <div className="mono text-sm mt-1 text-[#FFD154]">
            {formatPriceRange(place.priceMin, place.priceMax)}
          </div>
        </div>
        <div className="card !p-4">
          <div className="micro" style={{ color: open ? "var(--ice)" : "var(--coral)" }}>
            {open ? "Sedang Buka" : "Tutup"}
          </div>
          <div className="mono text-base mt-1 text-white">
            {place.openHours.open} – {place.openHours.close}
          </div>
        </div>
        <div className="card !p-4">
          <div className="micro text-[#9A9AA2]">Cuaca Sekitar</div>
          <div className="mono text-sm mt-1 text-white">
            {weather ? `${weather.temperatureC}°C · ${weather.label}` : "Memuat..."}
          </div>
        </div>
      </section>

      {/* Desktop 12-Col Split / Mobile Tabs */}
      <div className="hidden lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
        <div className="col-span-7 space-y-4">
          {place.description && (
            <div className="card">
              <div className="micro text-[#9A9AA2] mb-1.5">Tentang tempat</div>
              <p className="text-sm text-white/90 leading-relaxed">{place.description}</p>
            </div>
          )}
          {crowdStatusCard}
          {infoSections}
          <ReviewsSection place={place} />
        </div>
        <div className="col-span-5 sticky top-6">{planBuilderCard}</div>
      </div>

      {/* Mobile Tabbed View */}
      <div className="lg:hidden space-y-4">
        <div className="grid grid-cols-3 gap-1.5 rounded-full bg-[#212124] p-1.5">
          {[
            { id: "plan" as const, label: "Rencana" },
            { id: "info" as const, label: "Info & Menu" },
            { id: "reviews" as const, label: `Ulasan (${place.reviewCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "p rounded-full py-2.5 text-xs font-bold",
                activeTab === tab.id ? "bg-[#FFFFFF] text-[#141416]" : "text-[#9A9AA2]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "plan" && (
          <div className="space-y-4">
            {place.description && (
              <div className="card text-xs text-white/90 leading-relaxed">{place.description}</div>
            )}
            {crowdStatusCard}
            {planBuilderCard}
          </div>
        )}
        {activeTab === "info" && infoSections}
        {activeTab === "reviews" && <ReviewsSection place={place} />}
      </div>

      {/* Mobile Sticky Bottom CTA */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#121214]/95 backdrop-blur-md border-t border-[#2E2E33] px-4 py-3 pb-safe">
        <div className="cta !mt-0 max-w-[430px] mx-auto">
          <a
            href={navRoute.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn sec p no-underline !h-12"
          >
            <Icon name="nav" size={16} />
            <span>Navigasi</span>
          </a>
          <button
            type="button"
            onClick={handleQuickSavePlan}
            className="btn pri p !h-12"
          >
            <Icon name="cal" size={16} />
            <span>Simpan ({selectedSlot})</span>
          </button>
        </div>
      </div>

      {/* Photo Lightbox */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 gap-3"
        >
          <div className="max-w-2xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedImage}
              alt={place.name}
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded-[28px] max-h-[72vh] object-contain mx-auto"
            />
            {place.images.length > 1 && (
              <div className="flex justify-center gap-2 overflow-x-auto no-scrollbar">
                {place.images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(imgUrl)}
                    className={cn(
                      "w-16 h-16 rounded-[18px] overflow-hidden border-2 shrink-0",
                      selectedImage === imgUrl ? "border-[#FF6B57]" : "border-[#2E2E33]"
                    )}
                  >
                    <SmartImage src={imgUrl} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="btn sec p w-full"
            >
              Tutup Galeri
            </button>
          </div>
        </div>
      )}

      <VisitPlanSheet
        key={planKey}
        place={place}
        open={planOpen}
        onClose={() => setPlanOpen(false)}
      />

      <VibeVideoModal
        place={place}
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
      />
    </div>
  );
}
