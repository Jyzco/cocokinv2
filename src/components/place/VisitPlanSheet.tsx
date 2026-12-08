"use client";

import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { DragScroll } from "@/components/ui/DragScroll";
import { Icon } from "@/components/ui/Icons";
import { TimeWheelPicker } from "@/components/ui/TimeWheelPicker";
import type { Place, VisitPlan } from "@/lib/types";
import {
  clampTimeToOpenHours,
  cn,
  formatDateLong,
  getDefaultVisitTime,
  getOperatingSchedule,
  hhmmToAbsMinute,
  toDateKey,
} from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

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

  const [nowMeta] = useState(() => {
    const n = new Date();
    return {
      key: toDateKey(n),
      minutes: n.getHours() * 60 + n.getMinutes(),
    };
  });

  const [date, setDate] = useState(activePlan?.date ?? toDateKey(days[0]));
  const [time, setTime] = useState<string>(() => {
    if (activePlan?.time) return clampTimeToOpenHours(activePlan.time, place.openHours);
    const defaultIsToday = (activePlan?.date ?? toDateKey(days[0])) === nowMeta.key;
    return getDefaultVisitTime(
      place.openHours,
      defaultIsToday ? nowMeta.minutes : undefined
    );
  });
  const [guests, setGuests] = useState<number>(activePlan?.guests ?? 2);
  const [notes, setNotes] = useState(activePlan?.notes ?? "");

  const validTime = clampTimeToOpenHours(time, place.openHours);
  const schedule = getOperatingSchedule(place.openHours);
  const isPastToday =
    date === nowMeta.key &&
    !schedule.isOvernight &&
    hhmmToAbsMinute(validTime, place.openHours) <= nowMeta.minutes;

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
          disabled={!validTime || isPastToday}
          onClick={submit}
          className="btn pri p w-full disabled:opacity-40"
        >
          <Icon name="cal" />
          <span>
            {isPastToday
              ? `Jam ${validTime} sudah lewat hari ini`
              : `Simpan rencana (${formatDateLong(date).split(",")[0]}, ${validTime} · ${guests} org)`}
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

        {/* Jam Kedatangan Roll-Scroll Wheel */}
        <section>
          <div className="row mb-2">
            <span className="micro text-[#9A9AA2]">Jam &amp; menit kedatangan</span>
            <span className="text-[11px] text-[#D1DDD6] font-semibold">Sesuai jam operasional</span>
          </div>

          <TimeWheelPicker
            place={place}
            value={validTime}
            onChange={setTime}
            selectedDate={date}
          />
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
