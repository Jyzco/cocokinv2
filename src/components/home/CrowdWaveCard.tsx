"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import type { MatchResult, Place } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CrowdWaveCardProps {
  results: MatchResult[];
  onPickQuietPlace: (place: Place) => void;
  animOrder?: number;
}

const WEEK_DAYS = [
  { short: "S", name: "Senin", isWeekend: false, factor: 0.88 },
  { short: "S", name: "Selasa", isWeekend: false, factor: 0.9 },
  { short: "R", name: "Rabu", isWeekend: false, factor: 0.94 },
  { short: "K", name: "Kamis", isWeekend: false, factor: 0.98 },
  { short: "J", name: "Jumat", isWeekend: false, factor: 1.12 },
  { short: "S", name: "Sabtu", isWeekend: true, factor: 1.24 },
  { short: "M", name: "Minggu", isWeekend: true, factor: 1.18 },
] as const;

const SLOT_BASE = [
  { time: "09:00", weekday: 26, weekend: 38 },
  { time: "12:00", weekday: 62, weekend: 68 },
  { time: "15:00", weekday: 50, weekend: 80 },
  { time: "18:00", weekday: 76, weekend: 92 },
  { time: "21:00", weekday: 58, weekend: 84 },
] as const;

const SVG_W = 260;
const SVG_H = 92;
const PAD_X = 14;
const PAD_TOP = 16;
const BASE_Y = 84;

function buildSmoothWavePaths(values: number[]) {
  const stepX = (SVG_W - PAD_X * 2) / Math.max(1, values.length - 1);
  const pts = values.map((pct, i) => ({
    x: PAD_X + i * stepX,
    y: BASE_Y - (pct / 100) * (BASE_Y - PAD_TOP),
  }));

  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    const cx = ((curr.x + next.x) / 2).toFixed(1);
    linePath += ` C ${cx} ${curr.y.toFixed(1)}, ${cx} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${BASE_Y} L ${pts[0].x.toFixed(1)} ${BASE_Y} Z`;
  return { pts, linePath, areaPath };
}

function slotStatusLabel(pct: number): "Lengang" | "Kondusif" | "Ramai" {
  if (pct < 45) return "Lengang";
  if (pct < 72) return "Kondusif";
  return "Ramai";
}

export function CrowdWaveCard({
  results,
  onPickQuietPlace,
  animOrder = 8,
}: CrowdWaveCardProps) {
  const [dayIdx, setDayIdx] = useState<number>(() => (new Date().getDay() + 6) % 7);
  const [slotIdx, setSlotIdx] = useState<number>(2);

  const breakdown = useMemo(() => {
    let low = 0;
    let medium = 0;
    let high = 0;
    for (const r of results) {
      if (r.place.crowdLevel === "low") low += 1;
      else if (r.place.crowdLevel === "medium") medium += 1;
      else high += 1;
    }
    const quietSpot = results.find((r) => r.place.crowdLevel === "low")?.place ?? null;
    const total = Math.max(1, results.length);
    // Live crowd weight nudges the baseline wave slightly based on real pool conditions
    const crowdBias = ((high * 12 + medium * 4 - low * 8) / total) * 0.85;
    return { low, medium, high, quietSpot, crowdBias };
  }, [results]);

  const dayMeta = WEEK_DAYS[dayIdx] ?? WEEK_DAYS[0];

  const slotData = useMemo(() => {
    const items = SLOT_BASE.map((s) => {
      const base = dayMeta.isWeekend ? s.weekend : s.weekday;
      const pct = Math.max(16, Math.min(96, Math.round(base * dayMeta.factor + breakdown.crowdBias)));
      return {
        time: s.time,
        pct,
        status: slotStatusLabel(pct),
      };
    });
    const quietest = items.reduce((best, cur) => (cur.pct < best.pct ? cur : best), items[0]);
    const geometry = buildSmoothWavePaths(items.map((x) => x.pct));
    return { items, quietest, geometry };
  }, [dayMeta, breakdown.crowdBias]);

  const activeSlot = slotData.items[slotIdx] ?? slotData.items[0];

  return (
    <section
      aria-label="Tren Kepadatan Tempat"
      className="card rise"
      style={{
        "--n": animOrder,
        background: "var(--peri)",
        color: "var(--white)",
      } as React.CSSProperties}
    >
      <div className="row mb-3">
        <div className="min-w-0">
          <div className="micro text-white/80">Estimasi Keramaian</div>
          <h2 className="disp text-[30px] text-white">Jam Ramai</h2>
        </div>
        <span className="shrink-0 rounded-full bg-[#141416] px-2.5 py-1 text-[11px] text-white mono">
          {slotData.quietest.status} {slotData.quietest.time}
        </span>
      </div>

      {/* 7-Day Circle Selector */}
      <div className="grid grid-cols-7 gap-1.5 mb-3" role="tablist" aria-label="Pilih hari">
        {WEEK_DAYS.map((d, idx) => {
          const active = idx === dayIdx;
          return (
            <button
              key={d.name}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={d.name}
              onClick={() => setDayIdx(idx)}
              className={cn(
                "p h-8 w-full rounded-full text-[11px] font-extrabold transition-colors flex items-center justify-center",
                active
                  ? "bg-[#FFFFFF] text-[#141416] shadow-[0_6px_14px_rgba(20,20,22,0.22)]"
                  : "bg-[#141416]/25 text-white hover:bg-[#141416]/40"
              )}
            >
              {d.short}
            </button>
          );
        })}
      </div>

      {/* Coral Smooth Wave Area Chart */}
      <div className="rounded-[22px] bg-[#141416]/20 px-2.5 pt-2.5 pb-2">
        <div className="flex items-center justify-between px-1 mb-1">
          <span className="text-[11px] font-semibold text-white/90">
            {dayMeta.name} · <span className="mono">{activeSlot.time}</span>
          </span>
          <span className="rounded-full bg-[#141416] px-2 py-0.5 text-[10.5px] text-[#A8ECFF] mono">
            {activeSlot.status} · {activeSlot.pct}%
          </span>
        </div>

        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-[88px] overflow-visible"
          role="img"
          aria-label={`Grafik estimasi keramaian hari ${dayMeta.name}`}
        >
          <line
            x1={PAD_X}
            y1={BASE_Y}
            x2={SVG_W - PAD_X}
            y2={BASE_Y}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />
          <path d={slotData.geometry.areaPath} fill="var(--coral)" fillOpacity="0.92" />
          <path
            d={slotData.geometry.linePath}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {slotData.geometry.pts.map((pt, idx) => {
            const isActive = idx === slotIdx;
            const s = slotData.items[idx];
            return (
              <g
                key={s.time}
                onClick={() => setSlotIdx(idx)}
                style={{ cursor: "pointer" }}
              >
                <circle cx={pt.x} cy={pt.y} r="13" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5.5 : 3.5}
                  fill={isActive ? "var(--ice)" : "#FFFFFF"}
                  stroke="#141416"
                  strokeWidth={isActive ? 2.5 : 1.5}
                />
              </g>
            );
          })}
        </svg>

        <div className="grid grid-cols-5 gap-1 mt-0.5">
          {slotData.items.map((s, idx) => {
            const isActive = idx === slotIdx;
            return (
              <button
                key={s.time}
                type="button"
                onClick={() => setSlotIdx(idx)}
                className={cn(
                  "p rounded-full py-1 text-[10px] mono transition-colors",
                  isActive
                    ? "bg-[#141416] text-[#A8ECFF]"
                    : "text-white/80 hover:bg-[#141416]/25"
                )}
              >
                {s.time}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Pool Breakdown + Quiet CTA */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="text-[11px] text-white/90 mono truncate">
          {breakdown.low} Lengang · {breakdown.medium} Kondusif · {breakdown.high} Ramai
        </div>

        {breakdown.quietSpot ? (
          <button
            type="button"
            onClick={() => onPickQuietPlace(breakdown.quietSpot!)}
            className="p shrink-0 inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] text-[#141416] px-3 py-1.5 text-[11px] font-bold"
          >
            <span>Spot Sepi</span>
            <Icon name="chev" size={13} />
          </button>
        ) : (
          <Link
            href="/filter"
            className="p shrink-0 inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] text-[#141416] px-3 py-1.5 text-[11px] font-bold no-underline"
          >
            <span>Cari Lengang</span>
            <Icon name="chev" size={13} />
          </Link>
        )}
      </div>
    </section>
  );
}
