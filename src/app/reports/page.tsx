"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import { BUDGET_RANGE, CATEGORIES, DISTANCE_RANGE, labelOf } from "@/lib/constants";
import { rankPlaces } from "@/lib/matching";
import { useWeather } from "@/lib/use-weather";
import {
  cn,
  estimateCrowdSlots,
  formatDateLong,
  formatDistance,
  formatPriceRange,
  formatRupiahShort,
  haversineKm,
  toDateKey,
} from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

type ReportType = "visit-plan" | "recommendations" | "favorites" | "preferences";

const REPORT_TABS: { id: ReportType; title: string; docCode: string }[] = [
  { id: "visit-plan", title: "Laporan Rencana Kunjungan", docCode: "CCK/RPT/VP-01" },
  { id: "recommendations", title: "Laporan Rekomendasi Tempat", docCode: "CCK/RPT/RC-02" },
  { id: "favorites", title: "Laporan Tempat Favorit", docCode: "CCK/RPT/FV-03" },
  { id: "preferences", title: "Laporan Preferensi & Filter", docCode: "CCK/RPT/PF-04" },
];

function csvEscape(v: string | number): string {
  const s = String(v).replace(/"/g, '""');
  return `"${s}"`;
}

export default function ReportsPage() {
  const places = useAppStore((s) => s.places);
  const plans = useAppStore((s) => s.plans);
  const favorites = useAppStore((s) => s.favorites);
  const prefs = useAppStore((s) => s.preferences);
  const query = useAppStore((s) => s.searchQuery);
  const sort = useAppStore((s) => s.sort);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const profile = useAppStore((s) => s.profile);
  const toast = useToast((s) => s.show);

  const { weather } = useWeather(userLocation.lat, userLocation.lng);
  const [activeReport, setActiveReport] = useState<ReportType>("visit-plan");
  const [todayKey] = useState(() => toDateKey(new Date()));

  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const ranked = useMemo(
    () => rankPlaces(places, prefs, { query, sort, origin: userLocation }),
    [places, prefs, query, sort, userLocation]
  );

  const rankedByPlaceId = useMemo(
    () => new Map(ranked.map((r) => [r.place.id, r])),
    [ranked]
  );

  const favoritePlaces = useMemo(
    () =>
      favorites
        .map((id) => placeMap.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [favorites, placeMap]
  );

  const sortedPlans = useMemo(
    () => [...plans].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [plans]
  );

  const nextPlan = useMemo(
    () => sortedPlans.find((p) => p.date >= todayKey) ?? sortedPlans[0],
    [sortedPlans, todayKey]
  );
  const nextPlanPlace = nextPlan ? placeMap.get(nextPlan.placeId) : ranked[0]?.place;
  const hourlyForecast = useMemo(
    () => (nextPlanPlace ? estimateCrowdSlots(nextPlanPlace) : []),
    [nextPlanPlace]
  );

  const categoryDistribution = useMemo(() => {
    return CATEGORIES.map((c) => ({
      category: c.label,
      count: ranked.filter((r) => r.place.category === c.value).length,
    }));
  }, [ranked]);

  const scoreSpread = useMemo(() => {
    const high = ranked.filter((r) => r.score >= 90).length;
    const mid = ranked.filter((r) => r.score >= 70 && r.score < 90).length;
    const low = ranked.filter((r) => r.score < 70).length;
    return [
      { label: "Sangat cocok (90-100%)", count: high },
      { label: "Cocok (70-89%)", count: mid },
      { label: "Cukup (<70%)", count: low },
    ];
  }, [ranked]);

  const activeMeta = REPORT_TABS.find((t) => t.id === activeReport)!;
  const budgetPct = Math.round(
    ((prefs.maxBudget - BUDGET_RANGE.min) / (BUDGET_RANGE.max - BUDGET_RANGE.min)) * 100
  );
  const distancePct = Math.round(
    ((prefs.maxDistanceKm - DISTANCE_RANGE.min) / (DISTANCE_RANGE.max - DISTANCE_RANGE.min)) * 100
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    const rows: string[][] = [];
    let filename = "cocokin-report.csv";

    if (activeReport === "visit-plan") {
      filename = "laporan-rencana-kunjungan.csv";
      rows.push(["No", "Nama Tempat", "Area", "Jarak", "Tanggal", "Jam", "Jumlah Orang", "Status", "Catatan"]);
      sortedPlans.forEach((plan, idx) => {
        const p = placeMap.get(plan.placeId);
        const dist = p ? formatDistance(haversineKm(userLocation, p.coords), distanceUnit) : "-";
        rows.push([
          String(idx + 1),
          p?.name ?? plan.placeId,
          p?.area ?? "-",
          dist,
          plan.date,
          plan.time,
          `${plan.guests ?? 2} Orang`,
          plan.status ?? "scheduled",
          plan.notes || "-",
        ]);
      });
    } else if (activeReport === "recommendations") {
      filename = "laporan-rekomendasi-tempat.csv";
      rows.push(["Peringkat", "Nama Tempat", "Kategori", "Area", "Jarak", "Kisaran Harga", "Rating", "Kecocokan"]);
      ranked.forEach((r, idx) => {
        rows.push([
          `#${idx + 1}`,
          r.place.name,
          labelOf.category(r.place.category),
          r.place.area,
          formatDistance(r.distanceKm, distanceUnit),
          formatPriceRange(r.place.priceMin, r.place.priceMax),
          r.place.rating.toFixed(1),
          `${r.score}%`,
        ]);
      });
    } else if (activeReport === "favorites") {
      filename = "laporan-tempat-favorit.csv";
      rows.push(["No", "Nama Tempat", "Kategori", "Area", "Jarak", "Kisaran Harga", "Rating", "Jadwal Terdekat"]);
      favoritePlaces.forEach((p, idx) => {
        const dist = formatDistance(haversineKm(userLocation, p.coords), distanceUnit);
        const pPlan = sortedPlans.find((pl) => pl.placeId === p.id && pl.date >= todayKey);
        rows.push([
          String(idx + 1),
          p.name,
          labelOf.category(p.category),
          p.area,
          dist,
          formatPriceRange(p.priceMin, p.priceMax),
          p.rating.toFixed(1),
          pPlan ? `${pPlan.date} ${pPlan.time}` : "Belum dijadwalkan",
        ]);
      });
    } else {
      filename = "laporan-preferensi-pengguna.csv";
      rows.push(["Kriteria", "Nilai Aktif"]);
      rows.push(["Pengguna", profile.name]);
      rows.push(["Lokasi Pencarian", userLocation.label]);
      rows.push(["Budget Maksimal / Orang", formatRupiahShort(prefs.maxBudget)]);
      rows.push(["Jarak Maksimum", `${prefs.maxDistanceKm} km`]);
      rows.push(["Aktivitas", prefs.activity ? labelOf.activity(prefs.activity) : "Semua"]);
      rows.push(["Kategori", prefs.category ? labelOf.category(prefs.category) : "Semua"]);
      rows.push([
        "Suasana",
        prefs.atmospheres.length ? prefs.atmospheres.map(labelOf.atmosphere).join(", ") : "Bebas",
      ]);
      rows.push([
        "Fasilitas Wajib",
        prefs.facilities.length ? prefs.facilities.map(labelOf.facility).join(", ") : "Tidak dibatasi",
      ]);
    }

    const csvContent = "\uFEFF" + rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast(`File ${filename} diunduh ✓`, "success");
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="no-print row flex-wrap gap-3 pb-3 border-b border-[#2E2E33]">
        <div className="flex items-center gap-3">
          <Link href="/saved" className="orb p" aria-label="Kembali ke Tersimpan">
            <Icon name="back" />
          </Link>
          <div>
            <h1 className="disp text-[34px]">Pusat Laporan Output</h1>
            <p className="text-xs text-[#9A9AA2]">
              Siap cetak PDF atau ekspor CSV dari data CocokIn aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="btn sec p !h-11 !px-4 text-xs"
          >
            <Icon name="download" size={15} className="text-[#A8ECFF]" />
            <span>Unduh CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="btn pri p !h-11 !px-5 text-xs"
          >
            <Icon name="printer" size={15} />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Report Selector Tabs */}
      <div
        role="tablist"
        aria-label="Jenis Laporan"
        className="no-print grid grid-cols-2 lg:grid-cols-4 gap-2.5"
      >
        {REPORT_TABS.map((tab) => {
          const active = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveReport(tab.id)}
              className={cn(
                "card p text-left !p-3.5 transition-colors",
                active ? "!bg-[#FFD154] !text-[#141416]" : "text-white"
              )}
            >
              <span className="block mono text-[10px] opacity-75">{tab.docCode}</span>
              <span className="block text-xs font-bold mt-1 leading-snug">{tab.title}</span>
            </button>
          );
        })}
      </div>

      {/* Report Article */}
      <article className="card space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#2E2E33]">
          <div>
            <div className="micro text-[#FF6B57]">CocokIn · Laporan Sistem</div>
            <h2 className="disp text-[34px] mt-1">{activeMeta.title}</h2>
            <p className="text-xs text-[#9A9AA2] mt-1">
              Pengguna: {profile.name} · Lokasi: {userLocation.label}
              {weather ? ` · Cuaca: ${weather.temperatureC}°C ${weather.label}` : ""}
            </p>
          </div>
          <div className="text-left sm:text-right text-xs text-[#9A9AA2] mono">
            <p className="font-bold text-white">Dok: {activeMeta.docCode}</p>
            <p>Cetak: {formatDateLong(todayKey)}</p>
          </div>
        </header>

        {/* Report 1: Visit Plan */}
        {activeReport === "visit-plan" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-[20px] bg-[#FF6B57] text-[#141416] p-3.5">
                <div className="micro">Total Agenda</div>
                <div className="disp text-[30px] mono mt-1">{sortedPlans.length}</div>
              </div>
              <div className="rounded-[20px] bg-[#A8ECFF] text-[#141416] p-3.5">
                <div className="micro">Status Terdekat</div>
                <div className="disp text-[26px] mt-1">
                  {nextPlan ? (nextPlan.status === "completed" ? "Selesai" : "Terjadwal") : "Kosong"}
                </div>
              </div>
              <div className="rounded-[20px] bg-[#FFD154] text-[#141416] p-3.5">
                <div className="micro">Lokasi Tujuan</div>
                <div className="disp text-[24px] mt-1 truncate">
                  {nextPlanPlace?.area ?? "-"}
                </div>
              </div>
              <div className="rounded-[20px] bg-[#D1DDD6] text-[#141416] p-3.5">
                <div className="micro">Kondisi Saat Ini</div>
                <div className="disp text-[26px] mt-1">
                  {nextPlanPlace
                    ? nextPlanPlace.crowdLevel === "low"
                      ? "Lengang"
                      : nextPlanPlace.crowdLevel === "medium"
                      ? "Kondusif"
                      : "Ramai"
                    : "-"}
                </div>
              </div>
            </div>

            {nextPlanPlace && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-[22px] bg-[#2E2E33] p-4 space-y-2.5">
                  <div className="row flex-wrap">
                    <h3 className="text-xs font-bold text-white">
                      Prakiraan Keramaian: {nextPlanPlace.name}
                    </h3>
                    <span className="text-[11px] text-[#9A9AA2]">Estimasi per jam</span>
                  </div>
                  <div className="space-y-2">
                    {hourlyForecast.map((slot) => (
                      <div key={slot.time} className="flex items-center gap-3 text-xs">
                        <span className="w-12 mono text-white">{slot.time}</span>
                        <span className="w-16 text-[#9A9AA2]">{slot.label}</span>
                        <div className="flex-1 h-2 rounded-full bg-[#212124] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${slot.occupancyPct}%`,
                              background:
                                slot.level === "low"
                                  ? "var(--ice)"
                                  : slot.level === "medium"
                                  ? "var(--yellow)"
                                  : "var(--coral)",
                            }}
                          />
                        </div>
                        <span className="w-10 text-right mono text-white">
                          {slot.occupancyPct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[22px] bg-[#2E2E33] p-4 space-y-2 text-xs">
                  <div className="row pb-1 border-b border-[#212124]">
                    <h3 className="font-bold text-white">Profil Tempat</h3>
                    <span className="mono text-[#A8ECFF]">
                      {rankedByPlaceId.get(nextPlanPlace.id)?.score ?? "-"}% cocok
                    </span>
                  </div>
                  <div className="row py-0.5">
                    <span className="text-[#9A9AA2]">Kategori</span>
                    <span className="font-semibold text-white">
                      {labelOf.category(nextPlanPlace.category)}
                    </span>
                  </div>
                  <div className="row py-0.5">
                    <span className="text-[#9A9AA2]">Suasana</span>
                    <span className="text-white text-right truncate max-w-[60%]">
                      {nextPlanPlace.atmospheres.map(labelOf.atmosphere).join(", ") || "-"}
                    </span>
                  </div>
                  <div className="row py-0.5">
                    <span className="text-[#9A9AA2]">Budget</span>
                    <span className="mono text-[#FFD154]">
                      {formatPriceRange(nextPlanPlace.priceMin, nextPlanPlace.priceMax)}
                    </span>
                  </div>
                  <div className="row py-0.5">
                    <span className="text-[#9A9AA2]">Rating</span>
                    <span className="mono text-white">
                      {nextPlanPlace.rating.toFixed(1)} ({nextPlanPlace.reviewCount} ulasan)
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#2E2E33] text-[#9A9AA2]">
                    <th className="py-2 pr-3">No</th>
                    <th className="py-2 pr-3">Nama Tempat</th>
                    <th className="py-2 pr-3">Lokasi &amp; Jarak</th>
                    <th className="py-2 pr-3">Tanggal &amp; Jam</th>
                    <th className="py-2 pr-3">Orang</th>
                    <th className="py-2">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPlans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#9A9AA2]">
                        Belum ada rencana kunjungan tersimpan.
                      </td>
                    </tr>
                  ) : (
                    sortedPlans.map((plan, idx) => {
                      const p = placeMap.get(plan.placeId);
                      const dist = p
                        ? formatDistance(haversineKm(userLocation, p.coords), distanceUnit)
                        : "-";
                      return (
                        <tr key={plan.id} className="border-b border-[#2E2E33]">
                          <td className="py-2.5 pr-3 mono">{idx + 1}</td>
                          <td className="py-2.5 pr-3 font-bold">{p?.name ?? plan.placeId}</td>
                          <td className="py-2.5 pr-3 text-[#9A9AA2]">
                            {p?.area ?? "-"} ({dist})
                          </td>
                          <td className="py-2.5 pr-3 mono">
                            {plan.date} · {plan.time} WIB
                          </td>
                          <td className="py-2.5 pr-3 mono">{plan.guests ?? 2}</td>
                          <td className="py-2.5 text-[#9A9AA2]">{plan.notes || "-"}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-6 border-t border-[#2E2E33] text-xs">
              <div>
                <p className="text-[#9A9AA2]">Disusun oleh,</p>
                <div className="h-10" />
                <p className="font-bold text-white">{profile.name}</p>
                <p className="text-[11px] text-[#9A9AA2]">{profile.badge}</p>
              </div>
              <div>
                <p className="text-[#9A9AA2]">Mengetahui,</p>
                <div className="h-10" />
                <p className="font-bold text-white">Kurator CocokIn</p>
                <p className="text-[11px] text-[#9A9AA2]">Sistem Perencanaan Kunjungan</p>
              </div>
            </div>
          </div>
        )}

        {/* Report 2: Recommendations */}
        {activeReport === "recommendations" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-[20px] bg-[#FF6B57] text-[#141416] p-3.5">
                <div className="micro">Total Rekomendasi</div>
                <div className="disp text-[30px] mono mt-1">{ranked.length}</div>
              </div>
              <div className="rounded-[20px] bg-[#A8ECFF] text-[#141416] p-3.5">
                <div className="micro">Kecocokan Tertinggi</div>
                <div className="disp text-[30px] mono mt-1">
                  {ranked[0] ? `${ranked[0].score}%` : "-"}
                </div>
              </div>
              <div className="rounded-[20px] bg-[#FFD154] text-[#141416] p-3.5">
                <div className="micro">Jarak Terdekat</div>
                <div className="disp text-[26px] mono mt-1">
                  {ranked.length > 0
                    ? formatDistance(Math.min(...ranked.map((r) => r.distanceKm)), distanceUnit)
                    : "-"}
                </div>
              </div>
              <div className="rounded-[20px] bg-[#D1DDD6] text-[#141416] p-3.5">
                <div className="micro">Rating Tertinggi</div>
                <div className="disp text-[30px] mono mt-1">
                  {ranked.length > 0
                    ? Math.max(...ranked.map((r) => r.place.rating)).toFixed(1)
                    : "-"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-[22px] bg-[#2E2E33] p-4 space-y-2.5">
                <h3 className="text-xs font-bold text-white">Skor Kecocokan Top 5</h3>
                {ranked.slice(0, 5).map((r) => (
                  <div key={r.place.id} className="flex items-center gap-2 text-xs">
                    <span className="w-32 truncate font-medium">{r.place.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#212124] overflow-hidden">
                      <div
                        className="h-full bg-[#FF6B57] rounded-full"
                        style={{ width: `${r.score}%` }}
                      />
                    </div>
                    <span className="w-10 text-right mono text-[#A8ECFF]">{r.score}%</span>
                  </div>
                ))}
              </div>

              <div className="rounded-[22px] bg-[#2E2E33] p-4 space-y-2">
                <h3 className="text-xs font-bold text-white">Distribusi Kategori</h3>
                {categoryDistribution.map((c) => (
                  <div key={c.category} className="row text-xs py-0.5">
                    <span className="text-[#9A9AA2]">{c.category}</span>
                    <span className="mono text-white">{c.count} tempat</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#2E2E33] text-[#9A9AA2]">
                    <th className="py-2 pr-3">No</th>
                    <th className="py-2 pr-3">Nama Tempat</th>
                    <th className="py-2 pr-3">Kategori &amp; Area</th>
                    <th className="py-2 pr-3">Jarak</th>
                    <th className="py-2 pr-3">Harga</th>
                    <th className="py-2 pr-3">Rating</th>
                    <th className="py-2">Cocok</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.slice(0, 15).map((r, idx) => (
                    <tr key={r.place.id} className="border-b border-[#2E2E33]">
                      <td className="py-2.5 pr-3 mono">{idx + 1}</td>
                      <td className="py-2.5 pr-3 font-bold">{r.place.name}</td>
                      <td className="py-2.5 pr-3 text-[#9A9AA2]">
                        {labelOf.category(r.place.category)} · {r.place.area}
                      </td>
                      <td className="py-2.5 pr-3 mono">
                        {formatDistance(r.distanceKm, distanceUnit)}
                      </td>
                      <td className="py-2.5 pr-3 mono">
                        {formatPriceRange(r.place.priceMin, r.place.priceMax)}
                      </td>
                      <td className="py-2.5 pr-3 mono">{r.place.rating.toFixed(1)}</td>
                      <td className="py-2.5 mono text-[#FF6B57]">{r.score}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Report 3: Favorites */}
        {activeReport === "favorites" && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-[20px] bg-[#FF6B57] text-[#141416] p-3.5">
                <div className="micro">Total Favorit</div>
                <div className="disp text-[30px] mono mt-1">{favoritePlaces.length}</div>
              </div>
              <div className="rounded-[20px] bg-[#A8ECFF] text-[#141416] p-3.5">
                <div className="micro">Agenda Aktif</div>
                <div className="disp text-[30px] mono mt-1">
                  {sortedPlans.filter((p) => p.date >= todayKey).length}
                </div>
              </div>
              <div className="rounded-[20px] bg-[#FFD154] text-[#141416] p-3.5">
                <div className="micro">Agenda Terdekat</div>
                <div className="disp text-[22px] mono mt-1">
                  {nextPlan ? nextPlan.date : "-"}
                </div>
              </div>
            </div>

            {favoritePlaces.length >= 2 && (
              <div className="overflow-x-auto rounded-[22px] bg-[#2E2E33] p-4">
                <h3 className="text-xs font-bold mb-2 text-white">
                  Perbandingan 2 Tempat Favorit Utama
                </h3>
                <table className="w-full text-left text-xs border-collapse min-w-[420px]">
                  <thead>
                    <tr className="border-b border-[#212124] text-[#9A9AA2]">
                      <th className="py-2 pr-3">Kriteria</th>
                      <th className="py-2 pr-3">{favoritePlaces[0].name}</th>
                      <th className="py-2">{favoritePlaces[1].name}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[#212124]">
                      <td className="py-2 pr-3 text-[#9A9AA2]">Jarak</td>
                      <td className="py-2 pr-3 mono">
                        {formatDistance(
                          haversineKm(userLocation, favoritePlaces[0].coords),
                          distanceUnit
                        )}
                      </td>
                      <td className="py-2 mono">
                        {formatDistance(
                          haversineKm(userLocation, favoritePlaces[1].coords),
                          distanceUnit
                        )}
                      </td>
                    </tr>
                    <tr className="border-b border-[#212124]">
                      <td className="py-2 pr-3 text-[#9A9AA2]">Kisaran harga</td>
                      <td className="py-2 pr-3 mono">
                        {formatPriceRange(
                          favoritePlaces[0].priceMin,
                          favoritePlaces[0].priceMax
                        )}
                      </td>
                      <td className="py-2 mono">
                        {formatPriceRange(
                          favoritePlaces[1].priceMin,
                          favoritePlaces[1].priceMax
                        )}
                      </td>
                    </tr>
                    <tr className="border-b border-[#212124]">
                      <td className="py-2 pr-3 text-[#9A9AA2]">Rating</td>
                      <td className="py-2 pr-3 mono">{favoritePlaces[0].rating.toFixed(1)} ★</td>
                      <td className="py-2 mono">{favoritePlaces[1].rating.toFixed(1)} ★</td>
                    </tr>
                    <tr className="border-b border-[#212124]">
                      <td className="py-2 pr-3 text-[#9A9AA2]">Kategori · Area</td>
                      <td className="py-2 pr-3">
                        {labelOf.category(favoritePlaces[0].category)} · {favoritePlaces[0].area}
                      </td>
                      <td className="py-2">
                        {labelOf.category(favoritePlaces[1].category)} · {favoritePlaces[1].area}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-[#9A9AA2]">Kecocokan</td>
                      <td className="py-2 pr-3 mono text-[#A8ECFF]">
                        {rankedByPlaceId.get(favoritePlaces[0].id)?.score ?? "-"}%
                      </td>
                      <td className="py-2 mono text-[#A8ECFF]">
                        {rankedByPlaceId.get(favoritePlaces[1].id)?.score ?? "-"}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[500px]">
                <thead>
                  <tr className="border-b border-[#2E2E33] text-[#9A9AA2]">
                    <th className="py-2 pr-3">No</th>
                    <th className="py-2 pr-3">Nama Tempat</th>
                    <th className="py-2 pr-3">Kategori &amp; Area</th>
                    <th className="py-2 pr-3">Harga</th>
                    <th className="py-2">Jadwal</th>
                  </tr>
                </thead>
                <tbody>
                  {favoritePlaces.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#9A9AA2]">
                        Belum ada tempat favorit yang disimpan.
                      </td>
                    </tr>
                  ) : (
                    favoritePlaces.map((p, idx) => {
                      const pPlan = sortedPlans.find(
                        (pl) => pl.placeId === p.id && pl.date >= todayKey
                      );
                      return (
                        <tr key={p.id} className="border-b border-[#2E2E33]">
                          <td className="py-2.5 pr-3 mono">{idx + 1}</td>
                          <td className="py-2.5 pr-3 font-bold">{p.name}</td>
                          <td className="py-2.5 pr-3 text-[#9A9AA2]">
                            {labelOf.category(p.category)} · {p.area}
                          </td>
                          <td className="py-2.5 pr-3 mono">
                            {formatPriceRange(p.priceMin, p.priceMax)}
                          </td>
                          <td className="py-2.5 mono">
                            {pPlan ? `${pPlan.date} · ${pPlan.time} WIB` : "Belum dijadwalkan"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-6 border-t border-[#2E2E33] text-xs">
              <div>
                <p className="text-[#9A9AA2]">Disusun oleh,</p>
                <div className="h-10" />
                <p className="font-bold text-white">{profile.name}</p>
                <p className="text-[11px] text-[#9A9AA2]">{profile.badge}</p>
              </div>
              <div>
                <p className="text-[#9A9AA2]">Mengetahui,</p>
                <div className="h-10" />
                <p className="font-bold text-white">Kurator CocokIn</p>
                <p className="text-[11px] text-[#9A9AA2]">Sistem Perencanaan Kunjungan</p>
              </div>
            </div>
          </div>
        )}

        {/* Report 4: Preferences */}
        {activeReport === "preferences" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-[20px] bg-[#FF6B57] text-[#141416] p-3.5">
                <div className="micro">Budget Maks</div>
                <div className="disp text-[26px] mono mt-1">
                  {formatRupiahShort(prefs.maxBudget)}
                </div>
              </div>
              <div className="rounded-[20px] bg-[#A8ECFF] text-[#141416] p-3.5">
                <div className="micro">Jarak Maks</div>
                <div className="disp text-[28px] mono mt-1">{prefs.maxDistanceKm} km</div>
              </div>
              <div className="rounded-[20px] bg-[#FFD154] text-[#141416] p-3.5">
                <div className="micro">Aktivitas</div>
                <div className="disp text-[22px] mt-1 truncate">
                  {prefs.activity ? labelOf.activity(prefs.activity) : "Semua"}
                </div>
              </div>
              <div className="rounded-[20px] bg-[#7073FF] text-white p-3.5">
                <div className="micro">Kategori</div>
                <div className="disp text-[22px] mt-1 truncate">
                  {prefs.category ? labelOf.category(prefs.category) : "Semua"}
                </div>
              </div>
            </div>

            <div className="rounded-[22px] bg-[#2E2E33] p-4 space-y-3">
              <h3 className="text-xs font-bold text-white">Posisi Filter pada Skala</h3>
              <div className="space-y-1.5 text-xs">
                <div className="row">
                  <span className="text-[#9A9AA2]">Budget maksimal / orang</span>
                  <span className="mono text-[#FFD154]">{formatRupiahShort(prefs.maxBudget)}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#212124] overflow-hidden">
                  <div className="h-full rounded-full bg-[#FF6B57]" style={{ width: `${budgetPct}%` }} />
                </div>
                <div className="row text-[10px] text-[#9A9AA2] mono">
                  <span>{formatRupiahShort(BUDGET_RANGE.min)}</span>
                  <span>{formatRupiahShort(BUDGET_RANGE.max)}</span>
                </div>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="row">
                  <span className="text-[#9A9AA2]">Jarak maksimum dari lokasi</span>
                  <span className="mono text-[#A8ECFF]">{prefs.maxDistanceKm} km</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#212124] overflow-hidden">
                  <div className="h-full rounded-full bg-[#A8ECFF]" style={{ width: `${distancePct}%` }} />
                </div>
                <div className="row text-[10px] text-[#9A9AA2] mono">
                  <span>{DISTANCE_RANGE.min} km</span>
                  <span>{DISTANCE_RANGE.max} km</span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[480px]">
                <thead>
                  <tr className="border-b border-[#2E2E33] text-[#9A9AA2]">
                    <th className="py-2 pr-3">Kriteria Pencarian</th>
                    <th className="py-2 pr-3">Nilai Aktif</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      label: "Budget maksimal / orang",
                      value: formatRupiahShort(prefs.maxBudget),
                      active: true,
                    },
                    {
                      label: "Jarak maksimum dari lokasi",
                      value: `${prefs.maxDistanceKm} km`,
                      active: true,
                    },
                    {
                      label: "Jenis aktivitas",
                      value: prefs.activity ? labelOf.activity(prefs.activity) : "Semua aktivitas",
                      active: Boolean(prefs.activity),
                    },
                    {
                      label: "Kategori tempat",
                      value: prefs.category ? labelOf.category(prefs.category) : "Semua kategori",
                      active: Boolean(prefs.category),
                    },
                    {
                      label: "Suasana yang diinginkan",
                      value: prefs.atmospheres.length
                        ? prefs.atmospheres.map(labelOf.atmosphere).join(", ")
                        : "Semua suasana",
                      active: prefs.atmospheres.length > 0,
                    },
                    {
                      label: "Fasilitas wajib",
                      value: prefs.facilities.length
                        ? prefs.facilities.map(labelOf.facility).join(", ")
                        : "Tidak dibatasi",
                      active: prefs.facilities.length > 0,
                    },
                    {
                      label: "Lokasi pencarian",
                      value: userLocation.label,
                      active: true,
                    },
                  ].map((row) => (
                    <tr key={row.label} className="border-b border-[#2E2E33]">
                      <td className="py-2.5 pr-3 font-semibold text-white">{row.label}</td>
                      <td className="py-2.5 pr-3 text-[#9A9AA2]">{row.value}</td>
                      <td className="py-2.5 text-right">
                        <span
                          className="mpill"
                          style={{
                            background: row.active ? "var(--ice)" : "var(--elev)",
                            color: row.active ? "var(--ink)" : "var(--muted)",
                          }}
                        >
                          {row.active ? "Aktif" : "Default"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-[22px] bg-[#2E2E33] p-4 space-y-2.5">
              <h3 className="text-xs font-bold text-white">
                Sebaran Skor Kecocokan ({ranked.length} Tempat)
              </h3>
              {scoreSpread.map((bucket) => {
                const pct =
                  ranked.length > 0 ? Math.round((bucket.count / ranked.length) * 100) : 0;
                return (
                  <div key={bucket.label} className="flex items-center gap-3 text-xs">
                    <span className="w-40 text-[#9A9AA2]">{bucket.label}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#212124] overflow-hidden">
                      <div
                        className="h-full bg-[#FF6B57] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-16 text-right mono text-white">
                      {bucket.count} tempat
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <footer className="pt-4 border-t border-[#2E2E33] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9A9AA2]">
          <span>
            Laporan dibuat otomatis dari data aktif CocokIn. Status keramaian per jam bersifat
            prakiraan.
          </span>
          <span>CocokIn · Kelompok 7</span>
        </footer>
      </article>
    </div>
  );
}
