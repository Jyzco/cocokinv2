"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { TopHeader } from "@/components/layout/TopHeader";
import { PlaceDetailSheet } from "@/components/place/PlaceDetailSheet";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL, formatRp } from "@/lib/bento-theme";
import {
  ACTIVITIES,
  ATMOSPHERES,
  BUDGET_RANGE,
  CATEGORIES,
  DISTANCE_RANGE,
  FACILITIES,
  FILTER_PRESETS,
  labelOf,
} from "@/lib/constants";
import { rankPlaces, suggestRelaxations } from "@/lib/matching";
import type { Place, SortOption } from "@/lib/types";
import { cn, formatDistance } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

const PAGE_SIZE = 24;

const SORT_LABEL: Record<SortOption, string> = {
  match: "Kecocokan tertinggi",
  distance: "Terdekat",
  price: "Termurah",
  rating: "Rating tertinggi",
};

export default function FilterPage() {
  const places = useAppStore((s) => s.places);
  const prefs = useAppStore((s) => s.preferences);
  const query = useAppStore((s) => s.searchQuery);
  const sort = useAppStore((s) => s.sort);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const setPreferences = useAppStore((s) => s.setPreferences);
  const resetPreferences = useAppStore((s) => s.resetPreferences);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const setSort = useAppStore((s) => s.setSort);
  const toast = useToast((s) => s.show);

  const [detailPlace, setDetailPlace] = useState<Place | null>(null);
  const [sortOpen, setSortOpen] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [pageState, setPageState] = useState<{ key: string; count: number }>({
    key: "",
    count: PAGE_SIZE,
  });

  useEffect(() => {
    if (window.location.hash === "#hasil") {
      const timer = window.setTimeout(() => {
        document
          .getElementById("hasil")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const results = useMemo(
    () => rankPlaces(places, prefs, { query, sort, origin: userLocation }),
    [places, prefs, query, sort, userLocation]
  );

  const paginationKey = useMemo(
    () => JSON.stringify([prefs, query, sort, userLocation.lat, userLocation.lng]),
    [prefs, query, sort, userLocation.lat, userLocation.lng]
  );
  const visibleCount = pageState.key === paginationKey ? pageState.count : PAGE_SIZE;
  const visibleResults = useMemo(
    () => results.slice(0, visibleCount),
    [results, visibleCount]
  );
  const remainingCount = Math.max(0, results.length - visibleResults.length);

  const relaxations = useMemo(
    () => (results.length === 0 ? suggestRelaxations(places, prefs, query, userLocation) : []),
    [results.length, places, prefs, query, userLocation]
  );

  const budPct =
    ((prefs.maxBudget - BUDGET_RANGE.min) / (BUDGET_RANGE.max - BUDGET_RANGE.min)) * 100;
  const distPct =
    ((prefs.maxDistanceKm - DISTANCE_RANGE.min) / (DISTANCE_RANGE.max - DISTANCE_RANGE.min)) * 100;

  const toggleIn = <T,>(arr: T[], v: T) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];

  const handleReset = () => {
    resetPreferences();
    setSearchQuery("");
    setActivePresetId(null);
    toast("Filter direset", "default");
  };

  const handlePreset = (preset: (typeof FILTER_PRESETS)[number]) => {
    if (activePresetId === preset.id) {
      resetPreferences();
      setActivePresetId(null);
      toast("Preset dinonaktifkan");
    } else {
      setPreferences(preset.preference);
      setActivePresetId(preset.id);
      toast(`Preset aktif: ${preset.title}`, "success");
    }
  };

  return (
    <>
      <TopHeader showSearch />

      <div className="two-col">
        {/* Left Filter Card */}
        <aside className="rise" style={{ "--n": 1 } as React.CSSProperties}>
          <div className="card">
            <div className="row">
              <div>
                <h1 className="disp text-[34px]">Filter preferensi</h1>
                <div className="text-xs text-[#9A9AA2] mt-1">
                  Sesuaikan budget, jarak, dan fasilitas
                </div>
              </div>
              <button
                type="button"
                className="orb dark p"
                aria-label="Reset filter"
                onClick={handleReset}
                title="Reset semua filter"
              >
                <Icon name="reset" />
              </button>
            </div>

            {/* Budget Slider */}
            <div className="mt-5">
              <div className="row">
                <span className="micro text-[#9A9AA2]">Budget maks / orang</span>
                <span className="val mono">{formatRp(prefs.maxBudget)}</span>
              </div>
              <input
                className="rng"
                type="range"
                min={BUDGET_RANGE.min}
                max={BUDGET_RANGE.max}
                step={BUDGET_RANGE.step}
                value={prefs.maxBudget}
                onChange={(e) => {
                  setActivePresetId(null);
                  setPreferences({ maxBudget: Number(e.target.value) });
                }}
                style={{ "--f": `${budPct}%` } as React.CSSProperties}
                aria-label="Budget maksimal per orang"
              />
            </div>

            {/* Distance Slider */}
            <div className="mt-3.5">
              <div className="row">
                <span className="micro text-[#9A9AA2]">Jarak maks dari lokasi</span>
                <span className="val mono">{prefs.maxDistanceKm} km</span>
              </div>
              <input
                className="rng"
                type="range"
                min={DISTANCE_RANGE.min}
                max={DISTANCE_RANGE.max}
                step={DISTANCE_RANGE.step}
                value={prefs.maxDistanceKm}
                onChange={(e) => {
                  setActivePresetId(null);
                  setPreferences({ maxDistanceKm: Number(e.target.value) });
                }}
                style={{ "--f": `${distPct}%` } as React.CSSProperties}
                aria-label="Jarak maksimal dalam kilometer"
              />
            </div>

            {/* Quick Presets */}
            <div className="micro text-[#9A9AA2] mt-5 mb-2">Preset cepat</div>
            <div className="flex flex-wrap gap-2">
              {FILTER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePreset(p)}
                  className={cn("chip p", activePresetId === p.id && "on")}
                >
                  {p.title}
                </button>
              ))}
            </div>

            {/* Activity */}
            <div className="micro text-[#9A9AA2] mt-5 mb-2">Jenis aktivitas</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActivePresetId(null);
                  setPreferences({ activity: null });
                }}
                className={cn("chip p", !prefs.activity && "on c")}
              >
                Semua
              </button>
              {ACTIVITIES.map((a) => {
                const active = prefs.activity === a.value;
                return (
                  <button
                    key={a.value}
                    type="button"
                    onClick={() => {
                      setActivePresetId(null);
                      setPreferences({ activity: active ? null : a.value });
                    }}
                    className={cn("chip p", active && "on c")}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>

            {/* Category */}
            <div className="micro text-[#9A9AA2] mt-5 mb-2">Kategori tempat</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActivePresetId(null);
                  setPreferences({ category: null });
                }}
                className={cn("chip p", !prefs.category && "on c")}
              >
                Semua
              </button>
              {CATEGORIES.map((c) => {
                const active = prefs.category === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => {
                      setActivePresetId(null);
                      setPreferences({ category: active ? null : c.value });
                    }}
                    className={cn("chip p", active && "on c")}
                  >
                    {CAT_VISUAL[c.value].label}
                  </button>
                );
              })}
            </div>

            {/* Atmosphere */}
            <div className="micro text-[#9A9AA2] mt-5 mb-2">Suasana</div>
            <div className="flex flex-wrap gap-2">
              {ATMOSPHERES.map((atmo) => {
                const active = prefs.atmospheres.includes(atmo.value);
                return (
                  <button
                    key={atmo.value}
                    type="button"
                    onClick={() => {
                      setActivePresetId(null);
                      setPreferences({
                        atmospheres: toggleIn(prefs.atmospheres, atmo.value),
                      });
                    }}
                    className={cn("chip p", active && "on c")}
                  >
                    {atmo.label}
                  </button>
                );
              })}
            </div>

            {/* Facilities */}
            <div className="micro text-[#9A9AA2] mt-5 mb-2">Fasilitas wajib</div>
            <div className="flex flex-wrap gap-2">
              {FACILITIES.map((fac) => {
                const active = prefs.facilities.includes(fac.value);
                return (
                  <button
                    key={fac.value}
                    type="button"
                    onClick={() => {
                      setActivePresetId(null);
                      setPreferences({
                        facilities: toggleIn(prefs.facilities, fac.value),
                      });
                    }}
                    className={cn("chip p", active && "on c")}
                  >
                    {active && <Icon name="check" size={14} />}
                    {fac.label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Results Column */}
        <div id="hasil">
          <div className="sec flex-wrap" style={{ marginTop: 0 }}>
            <div>
              <h2 className="disp">
                Rekomendasi (<span className="mono">{results.length}</span>)
              </h2>
              <span>Urut kecocokan dari {userLocation.label.split(",")[0]}</span>
            </div>

            <div className="flex items-center gap-2 relative">
              <Link href="/reports" className="chip p no-underline text-xs">
                <Icon name="fileText" size={14} />
                <span>Laporan</span>
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSortOpen((v) => !v)}
                  className="loc p"
                  aria-expanded={sortOpen}
                >
                  <span>{SORT_LABEL[sort]}</span>
                  <Icon name="chevDown" size={14} />
                </button>

                {sortOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setSortOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-52 rounded-[22px] bg-[#212124] border border-[#2E2E33] p-1.5 shadow-2xl z-30 space-y-1">
                      {(Object.keys(SORT_LABEL) as SortOption[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSort(opt);
                            setSortOpen(false);
                          }}
                          className={cn(
                            "p w-full text-left px-3.5 py-2.5 rounded-[16px] text-xs font-bold flex items-center justify-between",
                            sort === opt
                              ? "bg-[#A8ECFF] text-[#141416]"
                              : "text-white hover:bg-[#2E2E33]"
                          )}
                        >
                          <span>{SORT_LABEL[opt]}</span>
                          {sort === opt && <Icon name="check" size={14} />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="stack cols">
            {visibleResults.length > 0 ? (
              visibleResults.map((m, i) => {
                const p = m.place;
                const vis = CAT_VISUAL[p.category];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDetailPlace(p)}
                    className="item p lift rise"
                    style={{ "--n": Math.min(i, 12) } as React.CSSProperties}
                  >
                    <div className="av photo" style={{ border: `2px solid ${vis.bg}` }}>
                      <SmartImage
                        src={p.images[0]}
                        alt={p.name}
                        category={p.category}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="row justify-start gap-2">
                        <span className="mpill">{m.score}%</span>
                        <span className="micro text-[#9A9AA2] truncate">
                          {labelOf.category(p.category)} · {p.area}
                        </span>
                      </div>
                      <h4 className="truncate">{p.name}</h4>
                      <div className="mt mono text-[11.5px]">
                        ★ {p.rating > 0 ? p.rating.toFixed(1) : "Baru"} ·{" "}
                        {formatDistance(m.distanceKm, distanceUnit)} ·{" "}
                        {formatRp(p.priceMin)} – {formatRp(p.priceMax).replace("Rp ", "")}
                      </div>
                    </div>
                    <span className="go">
                      <Icon name="chev" />
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="empty col-span-full card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/budget.webp" alt="" />
                <p className="text-white font-bold text-base">Tidak ada yang cocok.</p>
                <p className="text-xs text-[#9A9AA2] mt-1">
                  Coba longgarkan budget, jarak, atau hapus beberapa syarat.
                </p>

                {relaxations.length > 0 && (
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {relaxations.slice(0, 3).map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => {
                          setPreferences(rel.patch);
                          toast(`Filter dilonggarkan: +${rel.gained} tempat`, "success");
                        }}
                        className="chip p on c text-xs"
                      >
                        {rel.label} (+{rel.gained})
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4">
                  <button type="button" onClick={handleReset} className="chip p on text-xs">
                    Reset semua filter
                  </button>
                </div>
              </div>
            )}
          </div>

          {remainingCount > 0 && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() =>
                  setPageState((prev) => ({
                    key: paginationKey,
                    count:
                      (prev.key === paginationKey ? prev.count : PAGE_SIZE) + PAGE_SIZE,
                  }))
                }
                className="btn sec p w-full mono text-xs"
              >
                Tampilkan lebih banyak (sisa {remainingCount} tempat)
              </button>
            </div>
          )}
        </div>
      </div>

      <PlaceDetailSheet
        place={detailPlace}
        open={Boolean(detailPlace)}
        onClose={() => setDetailPlace(null)}
      />
    </>
  );
}
