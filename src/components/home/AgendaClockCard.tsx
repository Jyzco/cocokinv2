"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import type { MatchResult, OpenHours, Place, VisitPlan } from "@/lib/types";
import { cn, isOpenNow, relativeDayLabel, toDateKey } from "@/lib/utils";

interface AgendaClockCardProps {
  results: MatchResult[];
  places: Place[];
  plans: VisitPlan[];
  favoritesCount: number;
  onOpenPlace: (place: Place) => void;
  animOrder?: number;
}

const TIME_WINDOWS = [
  { id: "pagi", label: "Pagi", time: "09:00", hour: 9, pct: 25 },
  { id: "siang", label: "Siang", time: "13:00", hour: 13, pct: 55 },
  { id: "sore", label: "Sore", time: "17:00", hour: 17, pct: 78 },
  { id: "malam", label: "Malam", time: "21:00", hour: 21, pct: 95 },
] as const;

function getDefaultWindowIndex(): number {
  const h = new Date().getHours();
  if (h < 11) return 0;
  if (h < 15) return 1;
  if (h < 19) return 2;
  return 3;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function isOpenAtHour(hours: OpenHours, hour: number): boolean {
  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  const target = hour * 60;
  if (close <= open) return target >= open || target < close;
  return target >= open && target < close;
}

const DIAL_RADIUS = 32;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

export function AgendaClockCard({
  results,
  places,
  plans,
  favoritesCount,
  onOpenPlace,
  animOrder = 9,
}: AgendaClockCardProps) {
  const [winIdx, setWinIdx] = useState<number>(getDefaultWindowIndex);
  const [todayKey] = useState<string>(() => toDateKey(new Date()));

  const selectedWindow = TIME_WINDOWS[winIdx] ?? TIME_WINDOWS[1];

  const openNowCount = useMemo(
    () => results.filter((r) => isOpenNow(r.place.openHours)).length,
    [results]
  );

  const slotStats = useMemo(() => {
    const openAtSlot = results.filter((r) =>
      isOpenAtHour(r.place.openHours, selectedWindow.hour)
    );
    const topOpen = openAtSlot[0]?.place ?? results[0]?.place ?? null;
    return {
      openCount: openAtSlot.length,
      topOpen,
    };
  }, [results, selectedWindow.hour]);

  const upcoming = useMemo(() => {
    const future = plans
      .filter((p) => p.date >= todayKey && p.status !== "cancelled")
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const nextPlan = future[0] ?? null;
    const nextPlanPlace = nextPlan
      ? places.find((pl) => pl.id === nextPlan.placeId) ?? null
      : null;
    return { count: future.length, nextPlan, nextPlanPlace };
  }, [plans, places, todayKey]);

  const dashOffset =
    DIAL_CIRCUMFERENCE * (1 - selectedWindow.pct / 100);

  return (
    <section
      aria-label="Jam Buka dan Agenda Kunjungan"
      className="card rise"
      style={{
        "--n": animOrder,
        background: "var(--sage)",
        color: "var(--ink)",
      } as React.CSSProperties}
    >
      <div className="row mb-3">
        <div className="min-w-0">
          <div className="micro">Jadwal &amp; Operasional</div>
          <h2 className="disp text-[30px]">Jam Buka &amp; Agenda</h2>
        </div>
        <span className="shrink-0 rounded-full bg-[#141416] px-2.5 py-1 text-[11px] text-white mono">
          {openNowCount} buka
        </span>
      </div>

      {/* Radial Operational Clock Dial + Window Selector */}
      <div className="flex items-center gap-3.5">
        <div className="relative h-[84px] w-[84px] shrink-0 rounded-full bg-[#FFFFFF] flex items-center justify-center shadow-[0_8px_20px_rgba(20,20,22,0.12)]">
          <svg
            viewBox="0 0 84 84"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="42"
              cy="42"
              r={DIAL_RADIUS}
              fill="none"
              stroke="rgba(20, 20, 22, 0.12)"
              strokeWidth="7"
            />
            <circle
              cx="42"
              cy="42"
              r={DIAL_RADIUS}
              fill="none"
              stroke="var(--coral)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={DIAL_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.45s var(--out)" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="mono text-[13px] font-bold leading-none text-[#141416]">
              {selectedWindow.time}
            </span>
            <span className="text-[9px] font-bold uppercase tracking-wider text-[#141416]/65 mt-0.5">
              WIB
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="grid grid-cols-2 gap-1.5">
            {TIME_WINDOWS.map((win, idx) => {
              const active = idx === winIdx;
              return (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => setWinIdx(idx)}
                  className={cn(
                    "p rounded-full px-2.5 py-1.5 text-[11.5px] font-bold transition-colors text-center",
                    active
                      ? "bg-[#141416] text-white"
                      : "bg-white/75 text-[#141416] hover:bg-white"
                  )}
                >
                  {win.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11.5px] font-semibold text-[#141416]/85 leading-snug">
            <span className="mono font-bold">{slotStats.openCount}</span> tempat cocok buka jam{" "}
            <span className="mono">{selectedWindow.time}</span>
          </p>
        </div>
      </div>

      {/* Bottom Dark Action Box */}
      <div className="mt-3.5 rounded-[22px] bg-[#212124] p-3 text-white space-y-2">
        {upcoming.nextPlan && upcoming.nextPlanPlace ? (
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => onOpenPlace(upcoming.nextPlanPlace!)}
              className="p flex flex-1 items-center gap-2.5 min-w-0 text-left"
            >
              <span
                className="orb shrink-0"
                style={{ width: 34, height: 34, background: "var(--ice)", color: "var(--ink)" }}
              >
                <Icon name="cal" size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="micro text-[#A8ECFF]">
                  {relativeDayLabel(upcoming.nextPlan.date)} ·{" "}
                  <span className="mono">{upcoming.nextPlan.time}</span>
                </div>
                <div className="text-xs font-bold text-white truncate">
                  {upcoming.nextPlanPlace.name} ({upcoming.nextPlan.guests} org)
                </div>
              </div>
            </button>
            <Link
              href="/saved"
              className="p shrink-0 rounded-full bg-[#2E2E33] px-3 py-1.5 text-[11px] font-bold text-white no-underline"
            >
              Agenda
            </Link>
          </div>
        ) : slotStats.topOpen ? (
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="micro text-[#FFD154]">Rekomendasi Jam {selectedWindow.time}</div>
              <div className="text-xs font-bold text-white truncate">
                {slotStats.topOpen.name}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenPlace(slotStats.topOpen!)}
              className="p shrink-0 rounded-full bg-[#FF6B57] px-3 py-1.5 text-[11px] font-bold text-[#141416]"
            >
              Jadwalkan
            </button>
          </div>
        ) : (
          <div className="text-xs text-[#9A9AA2]">
            Belum ada tempat buka pada jam ini.
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#2E2E33] pt-2 text-[11px] text-[#9A9AA2]">
          <span className="mono">
            Favorit: {favoritesCount} · Rencana: {upcoming.count}
          </span>
          <Link
            href="/saved"
            className="inline-flex items-center gap-1 font-bold text-white hover:text-[#A8ECFF] no-underline"
          >
            <span>Tersimpan</span>
            <Icon name="chev" size={12} />
          </Link>
        </div>
      </div>
    </section>
  );
}
