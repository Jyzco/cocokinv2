"use client";

import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { apiClient } from "@/lib/api-client";
import { CROWD_META } from "@/lib/constants";
import type { Place, PlaceStats } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

interface PlaceStatsSheetProps {
  open: boolean;
  onClose: () => void;
  place: Place;
}

export function PlaceStatsSheet({ open, onClose, place }: PlaceStatsSheetProps) {
  const [stats, setStats] = useState<PlaceStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    let active = true;
    apiClient
      .getPlaceWithStats(place.id)
      .then((res) => {
        if (active) {
          setStats(res.stats);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, place.id]);

  const crowd = CROWD_META[place.crowdLevel];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Statistik Real-Time"
      subtitle={place.name}
    >
      <div className="space-y-4 pt-3 pb-4">
        {loading ? (
          <p className="text-center text-xs text-[#9A9AA2] py-10">
            Mengambil data dari SQLite…
          </p>
        ) : (
          <>
            <div className="two">
              <div className="card" style={{ background: "var(--coral)", color: "var(--ink)" }}>
                <div className="micro">Disimpan Favorit</div>
                <div className="disp text-[40px] mono mt-1">
                  {stats?.favoritesCount ?? 0}
                </div>
              </div>

              <div className="card" style={{ background: "var(--ice)", color: "var(--ink)" }}>
                <div className="micro">Rencana Kunjungan</div>
                <div className="disp text-[40px] mono mt-1">
                  {stats?.plansCount ?? 0}
                </div>
              </div>

              <div className="card" style={{ background: "var(--yellow)", color: "var(--ink)" }}>
                <div className="micro">Rating Rata-rata</div>
                <div className="disp text-[40px] mono mt-1">
                  {stats && stats.averageRating > 0
                    ? `${stats.averageRating.toFixed(1)}★`
                    : "Baru"}
                </div>
              </div>

              <div className="card" style={{ background: "var(--peri)", color: "var(--white)" }}>
                <div className="micro">Total Ulasan</div>
                <div className="disp text-[40px] mono mt-1">
                  {stats?.reviewsCount ?? place.reviewCount}
                </div>
              </div>
            </div>

            <div className="card space-y-2.5 text-xs">
              <div className="row">
                <span className="text-[#9A9AA2]">Status Verifikasi</span>
                <span className="font-bold text-white capitalize">{place.verification}</span>
              </div>
              <div className="row pt-2 border-t border-[#2E2E33]">
                <span className="text-[#9A9AA2]">Diverifikasi Oleh</span>
                <span className="font-semibold text-white">
                  {place.verifiedByAdminName || "Menunggu kurator"}
                </span>
              </div>
              <div className="row pt-2 border-t border-[#2E2E33]">
                <span className="text-[#9A9AA2]">Pemilik Tempat</span>
                <span className="font-semibold text-white">{place.ownerName || "-"}</span>
              </div>
              <div className="row pt-2 border-t border-[#2E2E33]">
                <span className="text-[#9A9AA2]">Kepadatan Terkini</span>
                <span className="font-bold text-[#A8ECFF]">
                  {crowd.label} ({timeAgo(place.crowdUpdatedAt)})
                </span>
              </div>
              <div className="row pt-2 border-t border-[#2E2E33]">
                <span className="text-[#9A9AA2]">Item Menu Aktif</span>
                <span className="mono text-white">
                  {stats?.menuCount ?? place.menu.length} item
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
