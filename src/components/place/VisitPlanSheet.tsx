"use client";

import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { DragScroll } from "@/components/ui/DragScroll";
import { Icon } from "@/components/ui/Icons";
import type { Place, VisitPlan } from "@/lib/types";
import { cn, estimateCrowdSlots, formatDateLong, toDateKey } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

function buildSlots(place: Place): string[] {
  const open = toMin(place.openHours.open);
  let close = toMin(place.openHours.close);
  const is24h = open === 0 && close >= 24 * 60;
  if (close <= open) close = 24 * 60;
  const start = is24h ? 8 * 60 : Math.ceil(open / 30) * 30;
  const end = Math.min(close - 60, 23 * 60);
  const slots: string[] = [];
  for (let m = start; m <= end; m += 60) slots.push(toHHMM(m));
  return slots.length > 0 ? slots : ["10:00", "14:00", "17:00", "20:00"];
}

interface VisitPlanSheetProps {
  open: boolean;
  onClose: () => void;
  place: Place;
  plan?: VisitPlan;
  existingPlan?: VisitPlan;
}

export function VisitPlanSheet({
  open,
  onClose,
  place,
  plan,
  existingPlan,
}: VisitPlanSheetProps) {
  const activePlan = plan || existingPlan;
  const addPlan = useAppStore((s) => s.addPlan);
  const updatePlan = useAppStore((s) => s.updatePlan);
  const toast = useToast((s) => s.show);

  const days = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 14 }, (_, i) => {
      return new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    });
  }, []);

  const slots = useMemo(() => buildSlots(place), [place]);
  const forecastMap = useMemo(() => {
    const map = new Map<string, string>();
    estimateCrowdSlots(place).forEach((s) => map.set(s.time, s.label));
    return map;
  }, [place]);

  const [date, setDate] = useState(activePlan?.date ?? toDateKey(days[0]));
  const [time, setTime] = useState<string | null>(activePlan?.time ?? (slots[0] || "14:00"));
  const [guests, setGuests] = useState<number>(activePlan?.guests ?? 2);
  const [notes, setNotes] = useState(activePlan?.notes ?? "");

  const now = new Date();
  const isToday = date === toDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isPast = (slot: string) => isToday && toMin(slot) <= nowMin;
  const validTime = time && !isPast(time) ? time : slots.find((s) => !isPast(s)) || slots[0];

  const submit = () => {
    if (!validTime) return;
    if (activePlan) {
      updatePlan(activePlan.id, { date, time: validTime, guests, notes: notes.trim() });
      toast("Rencana kunjungan diperbarui ✓", "success");
    } else {
      addPlan({
        placeId: place.id,
        date,
        time: validTime,
        guests,
        notes: notes.trim(),
        status: "scheduled",
      });
      toast("Rencana kunjungan disimpan ✓", "success");
    }
    onClose();
  };

  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={activePlan ? "Ubah Rencana" : "Jadwalkan Kunjungan"}
      subtitle={place.name}
      footer={
        <button
          type="button"
          disabled={!validTime}
          onClick={submit}
          className="btn pri p w-full disabled:opacity-40"
        >
          <Icon name="cal" />
          <span>
            {validTime
              ? `Simpan rencana (${formatDateLong(date).split(",")[0]}, ${validTime} · ${guests} org)`
              : "Pilih jam kedatangan"}
          </span>
        </button>
      }
    >
      <div className="space-y-5 pt-3 pb-4">
        {/* Tanggal Selection */}
        <section>
          <div className="row mb-2">
            <span className="micro text-[#9A9AA2]">Pilih tanggal</span>
            <span className="text-[11px] font-bold text-[#A8ECFF]">14 Hari ke Depan</span>
          </div>

          <DragScroll className="days">
            {days.map((d) => {
              const key = toDateKey(d);
              const active = key === date;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDate(key)}
                  className={cn("dy p", active && "on")}
                >
                  <small>{dayNames[d.getDay()]}</small>
                  <b>{d.getDate()}</b>
                </button>
              );
            })}
          </DragScroll>
        </section>

        {/* Jumlah Orang Stepper */}
        <section className="card row">
          <div>
            <div className="font-bold text-sm text-white">Jumlah Orang</div>
            <div className="text-xs text-[#9A9AA2]">Perkiraan meja / rombongan</div>
          </div>
          <div className="stp">
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              disabled={guests <= 1}
              aria-label="Kurangi jumlah orang"
              className="p disabled:opacity-40"
            >
              <Icon name="minus" size={16} />
            </button>
            <b className="mono min-w-[32px] text-center">{guests}</b>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(20, g + 1))}
              disabled={guests >= 20}
              aria-label="Tambah jumlah orang"
              className="p disabled:opacity-40"
            >
              <Icon name="plus" size={16} />
            </button>
          </div>
        </section>

        {/* Jam Kedatangan Selection */}
        <section>
          <div className="row mb-2">
            <span className="micro text-[#9A9AA2]">Jam kedatangan</span>
            <span className="text-[11px] text-[#D1DDD6] font-semibold">Prakiraan keramaian</span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {slots.map((s) => {
              const active = validTime === s;
              const past = isPast(s);
              const forecast = forecastMap.get(s);
              return (
                <button
                  key={s}
                  type="button"
                  disabled={past}
                  onClick={() => setTime(s)}
                  className={cn(
                    "tm p flex flex-col items-center justify-center !py-2.5 disabled:opacity-35",
                    active && "on"
                  )}
                >
                  <span>{s}</span>
                  {forecast && (
                    <span className="text-[9.5px] font-sans font-semibold opacity-80 mt-0.5">
                      {forecast}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Catatan */}
        <section>
          <label htmlFor="visit-notes" className="micro text-[#9A9AA2] block mb-2">
            Catatan Tambahan
          </label>
          <textarea
            id="visit-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Zona fokus AC lantai 2 dekat colokan"
            rows={2}
            className="w-full rounded-[20px] bg-[#2E2E33] px-4 py-3 text-xs text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF] resize-none"
          />
        </section>
      </div>
    </BottomSheet>
  );
}
