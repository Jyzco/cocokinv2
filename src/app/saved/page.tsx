"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { TopHeader } from "@/components/layout/TopHeader";
import { PlaceDetailSheet } from "@/components/place/PlaceDetailSheet";
import { VisitPlanSheet } from "@/components/place/VisitPlanSheet";
import { PlanCard } from "@/components/saved/PlanCard";
import { SavedPlaceCard } from "@/components/saved/SavedPlaceCard";
import { DragScroll } from "@/components/ui/DragScroll";
import { Icon } from "@/components/ui/Icons";
import { TimeWheelPicker } from "@/components/ui/TimeWheelPicker";
import type { Place, VisitPlan } from "@/lib/types";
import { clampTimeToOpenHours, cn, getDefaultVisitTime, toDateKey } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

type MainTab = "plan" | "fav";
type PlanFilter = "upcoming" | "past" | "all";

export default function SavedPage() {
  const places = useAppStore((s) => s.places);
  const plans = useAppStore((s) => s.plans);
  const favorites = useAppStore((s) => s.favorites);
  const addPlan = useAppStore((s) => s.addPlan);
  const updatePlan = useAppStore((s) => s.updatePlan);
  const removePlan = useAppStore((s) => s.removePlan);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const visitReminders = useAppStore((s) => s.settings?.notifications?.visitReminders ?? true);
  const toast = useToast((s) => s.show);

  const [stab, setStab] = useState<MainTab>("plan");
  const [planFilter, setPlanFilter] = useState<PlanFilter>("upcoming");
  const [detailPlace, setDetailPlace] = useState<Place | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPlace, setSheetPlace] = useState<Place | null>(null);
  const [sheetPlan, setSheetPlan] = useState<VisitPlan | undefined>(undefined);
  const [sheetKey, setSheetKey] = useState(0);

  const [showQuickForm, setShowQuickForm] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>("");
  const [selectedDateOffset, setSelectedDateOffset] = useState<number>(1);
  const [timeChoice, setTimeChoice] = useState<{ placeId: string; time: string } | null>(null);
  const [quickGuests, setQuickGuests] = useState<number>(2);
  const [quickNotes, setQuickNotes] = useState<string>("");

  const [todayKey] = useState(() => toDateKey(new Date()));
  const effectivePlaceId = selectedPlaceId || places[0]?.id || "";

  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const selectedPlace = useMemo(
    () => placeMap.get(effectivePlaceId) ?? places[0],
    [placeMap, effectivePlaceId, places]
  );
  const effectiveTime = useMemo(() => {
    if (!selectedPlace) return "14:00";
    const raw =
      timeChoice?.placeId === selectedPlace.id
        ? timeChoice.time
        : getDefaultVisitTime(selectedPlace.openHours);
    return clampTimeToOpenHours(raw, selectedPlace.openHours);
  }, [selectedPlace, timeChoice]);

  const upcomingPlans = useMemo(
    () =>
      plans
        .filter((p) => p.date >= todayKey)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [plans, todayKey]
  );

  const pastPlans = useMemo(
    () =>
      plans
        .filter((p) => p.date < todayKey)
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [plans, todayKey]
  );

  const displayedPlans = useMemo(() => {
    if (planFilter === "upcoming") return upcomingPlans;
    if (planFilter === "past") return pastPlans;
    return [...upcomingPlans, ...pastPlans];
  }, [planFilter, upcomingPlans, pastPlans]);

  const favoritePlaces = useMemo(
    () =>
      favorites
        .map((id) => placeMap.get(id))
        .filter((p): p is Place => Boolean(p)),
    [favorites, placeMap]
  );

  const dateOptions = useMemo(() => {
    const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const base = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      return {
        offset: i,
        dayName: dayNames[d.getDay()],
        dayNum: d.getDate(),
        dateKey: toDateKey(d),
      };
    });
  }, []);

  const todayPlans = useMemo(
    () => upcomingPlans.filter((p) => p.date === todayKey),
    [upcomingPlans, todayKey]
  );

  const handleEditPlan = (plan: VisitPlan, place: Place) => {
    setSheetPlace(place);
    setSheetPlan(plan);
    setSheetKey((k) => k + 1);
    setSheetOpen(true);
  };

  const handlePlanForPlace = (place: Place) => {
    setSheetPlace(place);
    setSheetPlan(undefined);
    setSheetKey((k) => k + 1);
    setSheetOpen(true);
  };

  const handleDeletePlan = (id: string) => {
    removePlan(id);
    toast("Rencana dihapus", "default");
  };

  const handleToggleComplete = (plan: VisitPlan) => {
    const nextStatus = plan.status === "completed" ? "scheduled" : "completed";
    updatePlan(plan.id, { status: nextStatus });
    toast(
      nextStatus === "completed" ? "Kunjungan ditandai selesai ✓" : "Dijadwalkan kembali",
      "success"
    );
  };

  const handleRemoveFavorite = (id: string) => {
    toggleFavorite(id);
    toast("Dihapus dari favorit", "default");
  };

  const handleSaveInlinePlan = () => {
    const chosenDate = dateOptions[selectedDateOffset]?.dateKey || todayKey;
    if (!effectivePlaceId) {
      toast("Pilih tempat terlebih dahulu", "error");
      return;
    }
    addPlan({
      placeId: effectivePlaceId,
      date: chosenDate,
      time: effectiveTime,
      guests: quickGuests,
      status: "scheduled",
      notes: quickNotes.trim(),
    });
    setQuickNotes("");
    setShowQuickForm(false);
    toast(`Jadwal disimpan (${quickGuests} orang) ✓`, "success");
    setStab("plan");
    setPlanFilter("upcoming");
  };

  return (
    <>
      <TopHeader />

      {/* Title Row */}
      <div className="rise mb-2 flex flex-wrap items-end justify-between gap-3" style={{ "--n": 1 } as React.CSSProperties}>
        <div>
          <h1 className="disp text-[44px]">Rencana &amp; Favorit</h1>
          <p className="text-[#9A9AA2] text-[12.5px] mt-1">
            Tempat yang kamu simpan dan jadwal kunjunganmu
          </p>
        </div>

        <Link href="/reports" className="chip p no-underline">
          <Icon name="fileText" size={15} />
          <span>Laporan Output</span>
        </Link>
      </div>

      {/* Sliding Segmented Toggle */}
      <div
        className="seg rise my-4 max-w-[520px]"
        style={{
          "--n": 2,
          "--x": stab === "plan" ? "0%" : "100%",
        } as React.CSSProperties}
      >
        <button
          type="button"
          className={cn("p", stab === "plan" && "on")}
          onClick={() => setStab("plan")}
        >
          Rencana ({plans.length})
        </button>
        <button
          type="button"
          className={cn("p", stab === "fav" && "on")}
          onClick={() => setStab("fav")}
        >
          Favorit ({favoritePlaces.length})
        </button>
      </div>

      {/* TAB 1: PLANS */}
      {stab === "plan" && (
        <div className="space-y-4">
          {visitReminders && todayPlans.length > 0 && (
            <div className="rounded-[22px] bg-[#FFD154] text-[#141416] px-4 py-3 flex items-center gap-3">
              <span className="orb" style={{ width: 34, height: 34, background: "#141416", color: "#FFD154" }}>
                <Icon name="bell" size={16} />
              </span>
              <p className="text-xs font-bold">
                Pengingat hari ini: ada {todayPlans.length} kunjungan terjadwal (pukul{" "}
                <span className="mono">{todayPlans[0].time}</span> WIB).
              </p>
            </div>
          )}

          {/* Sub-filters & Quick Add Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="chips">
              {[
                { id: "upcoming" as const, label: "Akan Datang", count: upcomingPlans.length },
                { id: "past" as const, label: "Riwayat", count: pastPlans.length },
                { id: "all" as const, label: "Semua", count: plans.length },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPlanFilter(f.id)}
                  className={cn("chip p", planFilter === f.id && "on")}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowQuickForm((v) => !v)}
              className="chip p on c"
            >
              <Icon name={showQuickForm ? "x" : "plus"} size={14} />
              <span>{showQuickForm ? "Tutup Form" : "Jadwalkan Baru"}</span>
            </button>
          </div>

          {showQuickForm && (
            <section className="card space-y-4 rise" style={{ "--n": 0 } as React.CSSProperties}>
              <div className="row">
                <div>
                  <h2 className="disp text-[26px]">Jadwal Kunjungan Baru</h2>
                  <p className="text-xs text-[#9A9AA2]">Pilih tempat, tanggal, jam &amp; catatan</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickForm(false)}
                  className="orb dark p"
                  aria-label="Tutup form"
                >
                  <Icon name="x" />
                </button>
              </div>

              <div>
                <label htmlFor="quick-place" className="micro text-[#9A9AA2] block mb-1.5">
                  Pilih Tempat
                </label>
                <select
                  id="quick-place"
                  value={effectivePlaceId}
                  onChange={(e) => setSelectedPlaceId(e.target.value)}
                  className="w-full rounded-[18px] bg-[#2E2E33] px-4 py-3 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]"
                >
                  {places.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#212124] text-white">
                      {p.name} ({p.area})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="micro text-[#9A9AA2] mb-2">Pilih Tanggal</div>
                <DragScroll className="days">
                  {dateOptions.map((d) => (
                    <button
                      key={d.dateKey}
                      type="button"
                      onClick={() => setSelectedDateOffset(d.offset)}
                      className={cn("dy p", selectedDateOffset === d.offset && "on")}
                    >
                      <small>{d.dayName}</small>
                      <b>{d.dayNum}</b>
                    </button>
                  ))}
                </DragScroll>
              </div>

              <div>
                <div className="micro text-[#9A9AA2] mb-2">Pilih Jam &amp; Menit</div>
                {selectedPlace && (
                  <TimeWheelPicker
                    place={selectedPlace}
                    value={effectiveTime}
                    onChange={(t) => setTimeChoice({ placeId: selectedPlace.id, time: t })}
                    selectedDate={dateOptions[selectedDateOffset]?.dateKey}
                  />
                )}
              </div>

              <div className="row">
                <span className="micro text-[#9A9AA2]">Jumlah Orang</span>
                <div className="stp">
                  <button
                    type="button"
                    className="p"
                    onClick={() => setQuickGuests((g) => Math.max(1, g - 1))}
                    aria-label="Kurangi"
                  >
                    <Icon name="minus" size={16} />
                  </button>
                  <b className="mono min-w-[26px] text-center">{quickGuests}</b>
                  <button
                    type="button"
                    className="p"
                    onClick={() => setQuickGuests((g) => Math.min(20, g + 1))}
                    aria-label="Tambah"
                  >
                    <Icon name="plus" size={16} />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                placeholder="Catatan (opsional, misal: zona tenang)"
                className="w-full rounded-full bg-[#2E2E33] px-4 py-3 text-xs text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]"
              />

              <button type="button" onClick={handleSaveInlinePlan} className="btn pri p w-full">
                <Icon name="cal" />
                <span>Simpan Jadwal Rencana</span>
              </button>
            </section>
          )}

          <div className="stack cols">
            {displayedPlans.length > 0 ? (
              displayedPlans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  place={placeMap.get(plan.placeId)}
                  onEdit={handleEditPlan}
                  onDelete={handleDeletePlan}
                  onToggleComplete={handleToggleComplete}
                  onOpenPlace={(p) => setDetailPlace(p)}
                />
              ))
            ) : (
              <div className="empty card col-span-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/house.webp" alt="" />
                <p className="font-bold text-white text-base">Belum ada rencana kunjungan.</p>
                <p className="text-xs text-[#9A9AA2] mt-1">
                  Buka tempat lalu simpan rencana, atau buat jadwal baru di atas.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FAVORITES */}
      {stab === "fav" && (
        <div className="stack cols">
          {favoritePlaces.length > 0 ? (
            favoritePlaces.map((place) => (
              <SavedPlaceCard
                key={place.id}
                place={place}
                onPlan={handlePlanForPlace}
                onRemove={handleRemoveFavorite}
                onOpenPlace={(p) => setDetailPlace(p)}
              />
            ))
          ) : (
            <div className="empty card col-span-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/logo.webp" alt="" />
              <p className="font-bold text-white text-base">Belum ada favorit.</p>
              <p className="text-xs text-[#9A9AA2] mt-1">
                Tap ♥ di kartu tempat untuk menyimpannya di sini.
              </p>
              <Link href="/" className="chip p on c mt-4 inline-flex no-underline">
                Jelajahi Tempat
              </Link>
            </div>
          )}
        </div>
      )}

      <PlaceDetailSheet
        place={detailPlace}
        open={Boolean(detailPlace)}
        onClose={() => setDetailPlace(null)}
      />

      {sheetPlace && (
        <VisitPlanSheet
          key={sheetKey}
          place={sheetPlace}
          existingPlan={sheetPlan}
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </>
  );
}
