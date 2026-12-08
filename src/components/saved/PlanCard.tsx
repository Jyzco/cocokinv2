"use client";

import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL } from "@/lib/bento-theme";
import { labelOf } from "@/lib/constants";
import type { Place, VisitPlan } from "@/lib/types";
import {
  cn,
  formatDateLong,
  formatDistance,
  googleMapsDirectionUrl,
  haversineKm,
  relativeDayLabel,
  toDateKey,
} from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface PlanCardProps {
  plan: VisitPlan;
  place?: Place;
  onEdit: (plan: VisitPlan, place: Place) => void;
  onDelete: (id: string) => void;
  onToggleComplete?: (plan: VisitPlan) => void;
  onOpenPlace?: (place: Place) => void;
}

function buildGoogleCalendarUrl(plan: VisitPlan, place: Place): string {
  const [year, month, day] = plan.date.split("-").map(Number);
  const [hour, min] = plan.time.split(":").map(Number);
  const start = new Date(year, month - 1, day, hour, min);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

  const formatUtc = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  const title = encodeURIComponent(`CocokIn: Kunjungan ke ${place.name}`);
  const details = encodeURIComponent(
    `${plan.notes ? `Catatan: ${plan.notes}\n` : ""}Jumlah: ${plan.guests ?? 2} Orang\nKategori: ${labelOf.category(
      place.category
    )}\nAlamat: ${place.address}\n\nDibuat via aplikasi CocokIn`
  );
  const location = encodeURIComponent(`${place.name}, ${place.address}`);
  const dates = `${formatUtc(start)}/${formatUtc(end)}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}

export function PlanCard({
  plan,
  place,
  onEdit,
  onDelete,
  onToggleComplete,
  onOpenPlace,
}: PlanCardProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const todayKey = toDateKey(new Date());
  const isCompleted = plan.status === "completed";

  if (!place) {
    return (
      <div className="card flex items-center justify-between gap-3">
        <div>
          <p className="font-bold text-white text-sm">Tempat tidak ditemukan</p>
          <p className="text-xs text-[#9A9AA2] mono mt-0.5">
            {plan.date} · {plan.time} · {plan.guests ?? 2} orang
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDelete(plan.id)}
          className="orb dark p"
          aria-label="Hapus rencana"
        >
          <Icon name="trash" />
        </button>
      </div>
    );
  }

  const vis = CAT_VISUAL[place.category];
  const distanceKm = haversineKm(userLocation, place.coords);
  const relLabel = isCompleted ? "Selesai" : relativeDayLabel(plan.date);
  const calendarUrl = buildGoogleCalendarUrl(plan, place);

  return (
    <article className={cn("card lift space-y-3", isCompleted && "opacity-80")}>
      {/* Date & Status Pills */}
      <div className="row flex-wrap gap-2">
        <span className="chip on text-xs !bg-[#FFD154] !text-[#141416] mono">
          {formatDateLong(plan.date).split(",")[0]}, {plan.date.slice(5)} · {plan.time} WIB
        </span>
        <span
          className="mpill"
          style={{
            background: isCompleted ? "var(--sage)" : "var(--ice)",
            color: "var(--ink)",
          }}
        >
          {relLabel}
        </span>
      </div>

      {/* Place Row */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenPlace?.(place)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenPlace?.(place);
          }
        }}
        className="item p !p-0 !bg-transparent"
      >
        <div className="av photo" style={{ border: `2px solid ${vis.bg}` }}>
          <SmartImage
            src={place.images[0]}
            alt={place.name}
            category={place.category}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="truncate text-white">{place.name}</h4>
          <div className="mt mono text-[11.5px]">
            {place.area} · {formatDistance(distanceKm, distanceUnit)} · {plan.guests ?? 2} orang
          </div>
        </div>
        <span className="go">
          <Icon name="chev" />
        </span>
      </div>

      {plan.notes && (
        <div className="rounded-[18px] bg-[#2E2E33] px-3.5 py-2.5 text-xs text-white flex items-start gap-2">
          <Icon name="edit" size={14} className="text-[#FFD154] shrink-0 mt-0.5" />
          <span className="leading-snug">{plan.notes}</span>
        </div>
      )}

      {/* Actions */}
      <div className="cta !mt-1">
        <a
          href={googleMapsDirectionUrl(place.coords, place.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn yel p flex-1 !h-11 no-underline text-xs"
        >
          <Icon name="nav" size={16} />
          <span>Rute</span>
        </a>

        <a
          href={calendarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="orb dark p"
          style={{ width: 44, height: 44 }}
          title="Ekspor ke Google Calendar"
          aria-label="Ekspor ke Google Calendar"
        >
          <Icon name="cal" size={17} />
        </a>

        {onToggleComplete && (
          <button
            type="button"
            onClick={() => onToggleComplete(plan)}
            className="orb p"
            style={{
              width: 44,
              height: 44,
              background: isCompleted ? "var(--sage)" : "var(--elev)",
              color: isCompleted ? "var(--ink)" : "var(--white)",
            }}
            title={isCompleted ? "Tandai Terjadwal" : "Tandai Selesai"}
            aria-label={isCompleted ? "Kembalikan ke terjadwal" : "Tandai kunjungan selesai"}
          >
            <Icon name="check" size={17} />
          </button>
        )}

        <button
          type="button"
          onClick={() => onEdit(plan, place)}
          className="orb dark p"
          style={{ width: 44, height: 44 }}
          title="Edit Jadwal"
          aria-label="Edit Jadwal"
        >
          <Icon name="edit" size={17} />
        </button>

        <button
          type="button"
          onClick={() => onDelete(plan.id)}
          className="orb dark p"
          style={{ width: 44, height: 44 }}
          title="Hapus Rencana"
          aria-label="Hapus Rencana"
        >
          <Icon name="trash" size={17} />
        </button>
      </div>

      {plan.date === todayKey && !isCompleted && (
        <div className="micro text-[#FFD154]">Hari ini · Jangan lupa cek keramaian live</div>
      )}
    </article>
  );
}
