"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Icon } from "@/components/ui/Icons";
import { LOCATION_PRESETS } from "@/lib/constants";
import { cn, haversineKm } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface LocationModalProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
}

export function LocationModal({ open, onOpenChange, onClose }: LocationModalProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const toast = useToast((s) => s.show);
  const [locating, setLocating] = useState(false);

  const close = () => {
    onClose?.();
    onOpenChange?.(false);
  };

  const handleSelect = (preset: (typeof LOCATION_PRESETS)[number]) => {
    setUserLocation({
      lat: preset.lat,
      lng: preset.lng,
      label: preset.label,
    });
    toast(`Lokasi diubah: ${preset.label.split(",")[0]}`, "success");
    close();
  };

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast("Browser tidak mendukung fitur GPS", "error");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        let nearest = LOCATION_PRESETS[0];
        let minDist = Infinity;
        for (const p of LOCATION_PRESETS) {
          const d = haversineKm(coords, p);
          if (d < minDist) {
            minDist = d;
            nearest = p;
          }
        }
        const label =
          minDist <= 25
            ? `GPS · Sekitar ${nearest.label.split(",")[0]}`
            : `GPS (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`;

        setUserLocation({ lat: coords.lat, lng: coords.lng, label });
        setLocating(false);
        toast("Lokasi GPS berhasil digunakan", "success");
        close();
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi di browser."
            : "Gagal mengambil koordinat GPS. Pilih titik lokasi manual.";
        toast(msg, "error");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    );
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Pilih Titik Lokasimu"
      subtitle="Jarak, cuaca, dan rekomendasi disesuaikan secara langsung"
    >
      <div className="space-y-2.5 pt-3 pb-4">
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="p flex min-h-[60px] w-full items-center justify-between rounded-[24px] bg-[#FF6B57] text-[#141416] px-4 py-3 text-left disabled:opacity-60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="orb" style={{ background: "#141416", color: "#FFFFFF" }}>
              <Icon name={locating ? "refresh" : "nav"} className={locating ? "animate-spin" : ""} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">
                {locating ? "Mendeteksi koordinat GPS..." : "Gunakan Lokasi GPS Saya"}
              </p>
              <p className="text-[11px] opacity-80 truncate">
                Deteksi otomatis koordinat dari perangkatmu
              </p>
            </div>
          </div>
          <span className="go">
            <Icon name="chev" />
          </span>
        </button>

        {LOCATION_PRESETS.map((preset) => {
          const isSelected = preset.lat === userLocation.lat && preset.lng === userLocation.lng;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleSelect(preset)}
              className={cn(
                "item p",
                isSelected
                  ? "!bg-[#A8ECFF] !text-[#141416]"
                  : "bg-[#212124] text-white"
              )}
            >
              <span
                className="orb"
                style={{
                  background: isSelected ? "#141416" : "#2E2E33",
                  color: isSelected ? "#A8ECFF" : "#FFFFFF",
                }}
              >
                <Icon name="pin" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{preset.label}</p>
                <p
                  className={cn(
                    "text-xs truncate",
                    isSelected ? "text-[#141416]/80" : "text-[#9A9AA2]"
                  )}
                >
                  {preset.desc}
                </p>
              </div>
              {isSelected ? (
                <span className="orb" style={{ width: 32, height: 32, background: "#141416", color: "#A8ECFF" }}>
                  <Icon name="check" size={16} />
                </span>
              ) : (
                <span className="go" style={{ width: 32, height: 32 }}>
                  <Icon name="chev" size={15} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
