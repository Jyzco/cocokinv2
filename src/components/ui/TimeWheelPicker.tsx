"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import { CROWD_BENTO } from "@/lib/bento-theme";
import type { Place } from "@/lib/types";
import {
  cn,
  estimateCrowdForHour,
  formatAbsTime,
  getOperatingSchedule,
  getValidHours,
  getValidMinutesForHour,
  hhmmToAbsMinute,
  toDateKey,
} from "@/lib/utils";

const ITEM_HEIGHT = 44;

interface WheelOption {
  key: number;
  label: string;
  tag?: string;
}

interface WheelDrumProps {
  label: string;
  options: WheelOption[];
  selectedKey: number;
  onSelect: (key: number) => void;
}

function WheelDrum({ label, options, selectedKey, onSelect }: WheelDrumProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ active: boolean; startY: number; startTop: number; moved: boolean }>({
    active: false,
    startY: 0,
    startTop: 0,
    moved: false,
  });
  const timerRef = useRef<number | null>(null);
  const interactingRef = useRef(false);
  const didInitRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  const optionsRef = useRef(options);

  useEffect(() => {
    onSelectRef.current = onSelect;
    optionsRef.current = options;
  }, [onSelect, options]);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.key === selectedKey)
  );

  // Align drum to external controlled value when not actively scrolling/dragging
  useEffect(() => {
    const el = ref.current;
    if (!el || interactingRef.current) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (!didInitRef.current) {
      didInitRef.current = true;
      el.scrollTop = targetTop;
      return;
    }
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      el.scrollTo({ top: targetTop, behavior: "smooth" });
    }
  }, [selectedIndex, options.length]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const commitFromScroll = () => {
    const el = ref.current;
    if (!el) return;
    const list = optionsRef.current;
    if (list.length === 0) return;
    const idx = Math.max(
      0,
      Math.min(list.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT))
    );
    const chosen = list[idx];
    if (chosen && chosen.key !== selectedKey) {
      onSelectRef.current(chosen.key);
    }
  };

  const handleScroll = () => {
    interactingRef.current = true;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      commitFromScroll();
      interactingRef.current = false;
    }, 90);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startTop: el.scrollTop,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = ref.current;
    if (!d.active || !el) return;
    const delta = e.clientY - d.startY;
    if (!d.moved && Math.abs(delta) > 4) {
      d.moved = true;
      setDragging(true);
      el.setPointerCapture?.(e.pointerId);
    }
    if (d.moved) {
      el.scrollTop = d.startTop - delta;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = ref.current;
    if (!d.active) return;
    d.active = false;
    setDragging(false);
    if (el?.hasPointerCapture?.(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    if (d.moved && el) {
      const idx = Math.max(
        0,
        Math.min(options.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT))
      );
      el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
      const chosen = options[idx];
      if (chosen && chosen.key !== selectedKey) {
        onSelect(chosen.key);
      }
      interactingRef.current = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = options[Math.min(options.length - 1, selectedIndex + 1)];
      if (next) onSelect(next.key);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = options[Math.max(0, selectedIndex - 1)];
      if (prev) onSelect(prev.key);
    }
  };

  return (
    <div
      ref={ref}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      onScroll={handleScroll}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={cn("wheel-drum", dragging && "dragging")}
    >
      {options.map((opt) => {
        const active = opt.key === selectedKey;
        return (
          <button
            key={opt.key}
            type="button"
            role="option"
            aria-selected={active}
            onClick={() => {
              if (dragRef.current.moved) return;
              interactingRef.current = false;
              onSelect(opt.key);
              const idx = options.findIndex((o) => o.key === opt.key);
              ref.current?.scrollTo({ top: Math.max(0, idx) * ITEM_HEIGHT, behavior: "smooth" });
            }}
            className={cn("wheel-item", active && "on")}
          >
            <span>{opt.label}</span>
            {opt.tag && (
              <span className="text-[9px] font-sans font-bold uppercase text-[#A8ECFF] opacity-90">
                {opt.tag}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface TimeWheelPickerProps {
  place: Place;
  value: string;
  onChange: (hhmm: string) => void;
  selectedDate?: string;
  className?: string;
}

export function TimeWheelPicker({
  place,
  value,
  onChange,
  selectedDate,
  className,
}: TimeWheelPickerProps) {
  const [todayMeta] = useState(() => {
    const now = new Date();
    return {
      key: toDateKey(now),
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  });

  const schedule = useMemo(() => getOperatingSchedule(place.openHours), [place.openHours]);
  const hourOptionsRaw = useMemo(() => getValidHours(place.openHours), [place.openHours]);

  const absMinute = useMemo(
    () => hhmmToAbsMinute(value, place.openHours),
    [value, place.openHours]
  );
  const clampedHHMM = formatAbsTime(absMinute);
  const selectedAbsHour = Math.floor(absMinute / 60);
  const selectedMinute = absMinute % 60;

  const validMinutes = useMemo(
    () => getValidMinutesForHour(place.openHours, selectedAbsHour),
    [place.openHours, selectedAbsHour]
  );

  const hourDrumOptions: WheelOption[] = useMemo(
    () =>
      hourOptionsRaw.map((h) => ({
        key: h.absHour,
        label: String(h.hour).padStart(2, "0"),
        tag: h.nextDay ? "+1h" : undefined,
      })),
    [hourOptionsRaw]
  );

  const minuteDrumOptions: WheelOption[] = useMemo(
    () =>
      validMinutes.map((m) => ({
        key: m,
        label: String(m).padStart(2, "0"),
      })),
    [validMinutes]
  );

  const crowd = useMemo(
    () => estimateCrowdForHour(place, selectedAbsHour % 24),
    [place, selectedAbsHour]
  );
  const crowdBento = CROWD_BENTO[crowd.level];

  const isPastToday =
    selectedDate === todayMeta.key &&
    !schedule.isOvernight &&
    absMinute <= todayMeta.minutes;

  const quickChips = useMemo(() => {
    const openTime = formatAbsTime(schedule.startAbs);
    // Quietest valid operating hour inside place schedule
    let bestHour = hourOptionsRaw[0]?.absHour ?? 9;
    let bestPct = 100;
    for (const h of hourOptionsRaw) {
      const c = estimateCrowdForHour(place, h.hour);
      if (c.occupancyPct < bestPct) {
        bestPct = c.occupancyPct;
        bestHour = h.absHour;
      }
    }
    const quietMins = getValidMinutesForHour(place.openHours, bestHour);
    const quietTime = formatAbsTime(bestHour * 60 + (quietMins.includes(0) ? 0 : quietMins[0]));

    const midAbs = Math.round((schedule.startAbs + schedule.endAbs) / 2 / 30) * 30;
    const midTime = formatAbsTime(
      Math.max(schedule.startAbs, Math.min(schedule.endAbs, midAbs))
    );

    const list: Array<{ label: string; time: string }> = [{ label: "Buka", time: openTime }];
    if (quietTime !== openTime) list.push({ label: "Lengang", time: quietTime });
    if (midTime !== openTime && midTime !== quietTime) {
      list.push({ label: "Tengah", time: midTime });
    }
    return list;
  }, [place, schedule, hourOptionsRaw]);

  const handleHourChange = (nextAbsHour: number) => {
    const allowedMins = getValidMinutesForHour(place.openHours, nextAbsHour);
    const nextMin = allowedMins.includes(selectedMinute)
      ? selectedMinute
      : allowedMins.reduce((best, cur) =>
          Math.abs(cur - selectedMinute) < Math.abs(best - selectedMinute) ? cur : best
        , allowedMins[0]);
    onChange(formatAbsTime(nextAbsHour * 60 + nextMin));
  };

  const handleMinuteChange = (nextMinute: number) => {
    onChange(formatAbsTime(selectedAbsHour * 60 + nextMinute));
  };

  return (
    <div className={cn("wheel-card space-y-2.5", className)}>
      {/* Operating Hours + Crowd Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#D1DDD6] mono">
          <Icon name="clock" size={13} className="text-[#A8ECFF]" />
          <span>
            {schedule.is24h
              ? "Buka 24 Jam"
              : `Buka ${schedule.openLabel} – ${schedule.closeLabel} WIB`}
          </span>
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
          style={{ background: crowdBento.bg, color: crowdBento.fg }}
        >
          {crowdBento.label} · {crowd.occupancyPct}%
        </span>
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2">
        <span className="micro text-[#9A9AA2] text-center">Jam</span>
        <span className="w-2" />
        <span className="micro text-[#9A9AA2] text-center">Menit</span>
      </div>

      {/* Dual Roll-Scroll Drum Picker */}
      <div className="wheel-stage" onPointerDown={(e) => e.stopPropagation()}>
        <div className="wheel-band" />
        <div className="wheel-fade-top" />
        <div className="wheel-fade-bot" />

        <WheelDrum
          label="Pilih jam kedatangan"
          options={hourDrumOptions}
          selectedKey={selectedAbsHour}
          onSelect={handleHourChange}
        />

        <span className="wheel-colon" aria-hidden="true">
          :
        </span>

        <WheelDrum
          label="Pilih menit kedatangan"
          options={minuteDrumOptions}
          selectedKey={selectedMinute}
          onSelect={handleMinuteChange}
        />
      </div>

      {/* Readout & Quick Operating-Hour Jumps */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-[#FF6B57] text-[#141416] px-2.5 py-1 text-xs mono">
            {clampedHHMM} WIB
          </span>
          {isPastToday && (
            <span className="rounded-full bg-[#FFD154] text-[#141416] px-2 py-0.5 text-[10px] font-bold">
              Sudah lewat
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {quickChips.map((chip) => {
            const active = clampedHHMM === chip.time;
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => onChange(chip.time)}
                className={cn(
                  "p rounded-full px-2.5 py-1 text-[10.5px] font-bold transition-colors",
                  active
                    ? "bg-[#FFFFFF] text-[#141416]"
                    : "bg-[#2E2E33] text-[#9A9AA2] hover:text-white"
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
