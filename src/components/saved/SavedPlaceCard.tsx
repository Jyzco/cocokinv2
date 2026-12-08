"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL, formatRp } from "@/lib/bento-theme";
import { labelOf } from "@/lib/constants";
import { evaluatePlace } from "@/lib/matching";
import type { Place } from "@/lib/types";
import { formatDistance, googleMapsDirectionUrl } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface SavedPlaceCardProps {
  place: Place;
  onPlan: (place: Place) => void;
  onRemove: (id: string) => void;
  onOpenPlace?: (place: Place) => void;
}

export function SavedPlaceCard({
  place,
  onPlan,
  onRemove,
  onOpenPlace,
}: SavedPlaceCardProps) {
  const prefs = useAppStore((s) => s.preferences);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");

  const vis = CAT_VISUAL[place.category];
  const { result: match } = evaluatePlace(place, prefs, userLocation);

  return (
    <article className="card lift space-y-3">
      <div className="row">
        <div className="flex items-center gap-2 min-w-0">
          <span className="mpill">{match.score}%</span>
          <span className="micro text-[#9A9AA2] truncate">
            {labelOf.category(place.category)} · {place.area}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onRemove(place.id)}
          className="orb heart on p"
          style={{ position: "static", width: 36, height: 36 }}
          aria-label={`Hapus ${place.name} dari favorit`}
          title="Hapus dari favorit"
        >
          <Icon name="heart" filled size={16} />
        </button>
      </div>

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
            ★ {place.rating > 0 ? place.rating.toFixed(1) : "Baru"} ·{" "}
            {formatDistance(match.distanceKm, distanceUnit)} ·{" "}
            {formatRp(place.priceMin)} – {formatRp(place.priceMax).replace("Rp ", "")}
          </div>
        </div>
        <span className="go">
          <Icon name="chev" />
        </span>
      </div>

      <div className="cta !mt-1">
        <a
          href={googleMapsDirectionUrl(place.coords, place.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn sec p !h-11 !px-4 no-underline text-xs"
        >
          <Icon name="nav" size={15} />
          <span>Rute</span>
        </a>
        <Link
          href={`/place/${place.id}`}
          className="btn sec p !h-11 !px-4 no-underline text-xs"
        >
          <Icon name="eye" size={15} />
          <span>Detail</span>
        </Link>
        <button
          type="button"
          onClick={() => onPlan(place)}
          className="btn pri p !h-11 text-xs"
        >
          <Icon name="cal" size={15} />
          <span>Jadwalkan</span>
        </button>
      </div>
    </article>
  );
}
