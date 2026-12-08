"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { DragScroll } from "@/components/ui/DragScroll";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { VibeVideoModal } from "@/components/place/VibeVideoModal";
import { CAT_VISUAL, CROWD_BENTO, formatRp } from "@/lib/bento-theme";
import { CROWD_META, labelOf } from "@/lib/constants";
import { evaluatePlace } from "@/lib/matching";
import type { CrowdLevel, Place } from "@/lib/types";
import {
  calculateNavigationRoute,
  cn,
  estimateCrowdSlots,
  formatDistance,
  relativeDayLabel,
  toDateKey,
} from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface PlaceDetailSheetProps {
  place: Place | null;
  open: boolean;
  onClose: () => void;
}

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function PlaceDetailSheet({ place, open, onClose }: PlaceDetailSheetProps) {
  const prefs = useAppStore((s) => s.preferences);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const addPlan = useAppStore((s) => s.addPlan);
  const updateCrowd = useAppStore((s) => s.updateCrowd);
  const toast = useToast((s) => s.show);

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

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [selectedTime, setSelectedTime] = useState("14:00");
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState("");
  const [heartPulse, setHeartPulse] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

  const evaluation = useMemo(
    () => (place ? evaluatePlace(place, prefs, userLocation) : null),
    [place, prefs, userLocation]
  );

  const slots = useMemo(
    () => (place ? estimateCrowdSlots(place) : []),
    [place]
  );

  if (!place || !evaluation) {
    return (
      <BottomSheet open={open} onClose={onClose}>
        <div className="py-8 text-center text-sm text-[#9A9AA2]">Memuat tempat...</div>
      </BottomSheet>
    );
  }

  const vis = CAT_VISUAL[place.category];
  const { result: match } = evaluation;
  const navRoute = calculateNavigationRoute(userLocation, place.coords, place.name);
  const isFav = favorites.includes(place.id);
  const crowdBento = CROWD_BENTO[place.crowdLevel];
  const chosenDate = days[selectedDayIdx]?.key ?? days[0].key;

  const handleToggleFav = () => {
    const added = toggleFavorite(place.id);
    setHeartPulse(true);
    setTimeout(() => setHeartPulse(false), 450);
    toast(added ? "Ditambahkan ke favorit ♥" : "Dihapus dari favorit", added ? "success" : "default");
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/place/${place.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: place.name, text: `${place.name} di CocokIn`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Tautan disalin ✓", "success");
      }
    } catch {
      // ignore user cancel
    }
  };

  const handleCrowd = async (lvl: CrowdLevel) => {
    const ok = await updateCrowd(place.id, lvl);
    if (ok) toast(`Kondisi diperbarui: ${CROWD_META[lvl].label}`, "success");
  };

  const handleSavePlan = () => {
    addPlan({
      placeId: place.id,
      date: chosenDate,
      time: selectedTime,
      guests,
      status: "scheduled",
      notes: notes.trim(),
    });
    setNotes("");
    onClose();
    toast(`Rencana ${relativeDayLabel(chosenDate)} ${selectedTime} disimpan ✓`, "success");
  };

  const vibeText =
    place.atmospheres.length > 0
      ? place.atmospheres.slice(0, 3).map(labelOf.atmosphere).join(", ")
      : place.area;

  return (
    <BottomSheet open={open} onClose={onClose}>
      <div className="pt-2 pb-2 space-y-3.5">
        {/* Top Action Row */}
        <div className="row">
          <button
            type="button"
            className="orb p"
            aria-label="Tutup"
            onClick={onClose}
          >
            <Icon name="back" />
          </button>

          <div className="flex items-center gap-2">
            <Link
              href={`/place/${place.id}`}
              onClick={onClose}
              className="chip p !bg-[#2E2E33] !text-white text-xs"
            >
              <span>Detail Lengkap</span>
              <Icon name="chev" size={14} />
            </Link>
            <button
              type="button"
              onClick={handleToggleFav}
              aria-label={isFav ? "Hapus dari favorit" : "Tambah ke favorit"}
              className={cn(
                "orb p heart",
                isFav && "on",
                heartPulse && "pulse"
              )}
              style={{ position: "static" }}
            >
              <Icon name="heart" filled={isFav} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="orb p dark"
              aria-label="Bagikan"
            >
              <Icon name="share" />
            </button>
          </div>
        </div>

        {/* Colored Hero Header (.dh) with Cover Photo */}
        <div
          className="dh rise space-y-3"
          style={{ background: vis.bg, color: vis.fg }}
        >
          <div className="relative h-36 w-full rounded-[22px] overflow-hidden bg-[#141416]/15">
            <SmartImage
              src={place.images[0]}
              alt={place.name}
              category={place.category}
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
            <span
              className="mpill mono absolute top-2.5 left-2.5"
              style={{ background: "var(--ink)", color: "#FFFFFF" }}
            >
              {match.score}% cocok
            </span>
          </div>
          <h2 className="disp !max-w-full !mt-0 !mb-1">{place.name}</h2>
          <div className="tags">
            {place.facilities.slice(0, 4).map((f) => (
              <span key={f} className="tag">
                {labelOf.facility(f)}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setVideoOpen(true)}
            className="chip p !bg-[#141416] !text-white text-xs"
          >
            <Icon name="play" size={14} filled />
            <span>Putar Video Suasana (0:20)</span>
          </button>
        </div>

        {/* 2x2 Bento Stat Grid */}
        <div className="two">
          <div
            className="card rise"
            style={{ padding: "13px 15px", "--n": 1, borderRadius: 22 } as React.CSSProperties}
          >
            <div className="micro text-[#9A9AA2]">Suasana</div>
            <div className="font-bold mt-1 text-[13px] text-white truncate">{vibeText}</div>
          </div>

          <div
            className="card rise"
            style={{ padding: "13px 15px", "--n": 2, borderRadius: 22 } as React.CSSProperties}
          >
            <div className="micro text-[#9A9AA2]">Jarak</div>
            <div className="font-bold mt-1 text-[13px] text-white mono">
              {formatDistance(match.distanceKm, distanceUnit)} · ~{navRoute.estimatedTimeMinutes} mnt
            </div>
          </div>

          <div
            className="card rise"
            style={{ padding: "13px 15px", "--n": 3, borderRadius: 22 } as React.CSSProperties}
          >
            <div className="micro text-[#9A9AA2]">Budget</div>
            <div className="font-bold mt-1 text-[13px] text-white mono">
              {formatRp(place.priceMin).replace("Rp ", "")} – {formatRp(place.priceMax).replace("Rp ", "")}
            </div>
          </div>

          <div
            className="card rise"
            style={{ padding: "13px 15px", "--n": 4, borderRadius: 22 } as React.CSSProperties}
          >
            <div className="micro text-[#9A9AA2]">Rating</div>
            <div className="font-bold mt-1 text-[13px] text-white mono">
              ★ {place.rating > 0 ? place.rating.toFixed(1) : "Baru"} ({place.reviewCount})
            </div>
          </div>
        </div>

        {/* Live Crowd Card */}
        <div
          className="card rise space-y-2.5"
          style={{ padding: 14, "--n": 5, borderRadius: 24 } as React.CSSProperties}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="orb"
                style={{ background: crowdBento.bg, color: crowdBento.fg, width: 34, height: 34 }}
              >
                <Icon name="users" size={16} />
              </span>
              <div className="min-w-0">
                <div className="micro text-[#9A9AA2]">Kondisi saat ini</div>
                <div className="font-bold text-white text-sm">{crowdBento.label}</div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {(["low", "medium", "high"] as CrowdLevel[]).map((lvl) => {
                const active = place.crowdLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handleCrowd(lvl)}
                    className={cn(
                      "p rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
                      active
                        ? "bg-[#FFFFFF] text-[#141416]"
                        : "bg-[#2E2E33] text-[#9A9AA2] hover:text-white"
                    )}
                  >
                    {CROWD_META[lvl].label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Date Picker */}
        <div>
          <div className="micro text-[#9A9AA2] mb-2">Pilih tanggal kunjungan</div>
          <DragScroll className="days">
            {days.map((d, i) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setSelectedDayIdx(i)}
                className={cn("dy p", selectedDayIdx === i && "on")}
              >
                <small>{d.dayName}</small>
                <b>{d.dayNum}</b>
              </button>
            ))}
          </DragScroll>
        </div>

        {/* Time Slot Picker */}
        <div>
          <div className="row mb-2">
            <span className="micro text-[#9A9AA2]">Pilih jam</span>
            <span className="text-[11px] text-[#9A9AA2]">Estimasi keramaian</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {slots.map((slot) => (
              <button
                key={slot.time}
                type="button"
                onClick={() => setSelectedTime(slot.time)}
                className={cn("tm p flex flex-col items-center gap-0.5 !py-2", selectedTime === slot.time && "on")}
              >
                <span>{slot.time}</span>
                <span className="text-[9.5px] font-sans font-semibold opacity-80">
                  {slot.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Guest Stepper */}
        <div className="row">
          <span className="micro text-[#9A9AA2]">Jumlah orang</span>
          <div className="stp">
            <button
              type="button"
              className="p"
              aria-label="Kurangi jumlah orang"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
            >
              <Icon name="minus" size={16} />
            </button>
            <b className="mono min-w-[26px] text-center">{guests}</b>
            <button
              type="button"
              className="p"
              aria-label="Tambah jumlah orang"
              onClick={() => setGuests((g) => Math.min(20, g + 1))}
            >
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>

        {/* Quick Notes */}
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Catatan opsional (misal: meja dekat colokan)"
          aria-label="Catatan rencana"
          className="w-full rounded-full bg-[#2E2E33] px-4 py-2.5 text-xs text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]"
        />

        {/* Bottom CTA */}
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
          <button type="button" onClick={handleSavePlan} className="btn pri p">
            <Icon name="cal" />
            <span>Simpan rencana ({selectedTime})</span>
          </button>
        </div>
      </div>

      <VibeVideoModal
        place={place}
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
      />
    </BottomSheet>
  );
}
