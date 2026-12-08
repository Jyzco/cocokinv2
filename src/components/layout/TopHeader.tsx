"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LocationModal } from "@/components/explore/LocationModal";
import { Icon } from "@/components/ui/Icons";
import { DEFAULT_PREFERENCE } from "@/lib/constants";
import { countActiveFilters } from "@/lib/matching";
import { useWeather } from "@/lib/use-weather";
import { useAppStore } from "@/store/app-store";

interface TopHeaderProps {
  showSearch?: boolean;
  searchPlaceholder?: string;
}

export function TopHeader({
  showSearch = false,
  searchPlaceholder = "Cari tempat, suasana, area kos...",
}: TopHeaderProps) {
  const userLocation = useAppStore((s) => s.userLocation);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const prefs = useAppStore((s) => s.preferences);
  const favoritesCount = useAppStore((s) => s.favorites.length);

  const { weather } = useWeather(userLocation.lat, userLocation.lng);
  const [locationOpen, setLocationOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const cityName = userLocation.label.split(",")[0];
  const activeFilterCount = countActiveFilters(prefs, DEFAULT_PREFERENCE);

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed !== searchQuery) {
      setSearchQuery(trimmed);
    }
    searchInputRef.current?.blur();
    if (pathname === "/filter") {
      document
        .getElementById("hasil")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      const target = document.getElementById("hasil");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        router.push("/filter#hasil");
      }
    }
  }

  return (
    <>
      <header className="top rise" style={{ "--n": 0 } as React.CSSProperties}>
        <Link href="/" className="brand text-white no-underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/logo.webp" alt="CocokIn" />
          <b className="disp">CocokIn</b>
        </Link>

        <button
          type="button"
          onClick={() => setLocationOpen(true)}
          className="loc p shrink-0"
          aria-label="Ubah lokasi pencarian"
        >
          <Icon name="pin" size={15} />
          <span className="truncate">
            {cityName}
            {weather ? ` · ${weather.temperatureC}°C` : ""}
          </span>
        </button>

        <Link
          href="/profile"
          className="orb gear p"
          aria-label="Pengaturan & Akun"
          title="Pengaturan & Akun"
        >
          <Icon name="gear" />
        </Link>
      </header>

      {showSearch && (
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="search rise"
          style={{ "--n": 1 } as React.CSSProperties}
        >
          <button
            type="submit"
            className="search-submit"
            aria-label="Cari tempat"
          >
            <Icon name="search" className="text-[#9A9AA2]" />
          </button>
          <input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Cari tempat"
            type="search"
            enterKeyHint="search"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                searchInputRef.current?.focus();
              }}
              className="orb dark p"
              style={{ width: 32, height: 32 }}
              aria-label="Hapus pencarian"
            >
              <Icon name="x" size={14} />
            </button>
          )}
          <Link
            href="/filter"
            className="orb p"
            aria-label="Filter Preferensi"
            title="Filter Preferensi"
          >
            <Icon name="sliders" />
            {activeFilterCount > 0 && (
              <span className="badge">{activeFilterCount}</span>
            )}
          </Link>
          <Link
            href="/saved"
            className="orb p dark"
            aria-label="Tersimpan & Rencana"
            title="Tersimpan & Rencana"
          >
            <Icon name="mark" />
            {favoritesCount > 0 && <span className="badge">{favoritesCount}</span>}
          </Link>
        </form>
      )}

      <LocationModal open={locationOpen} onOpenChange={setLocationOpen} />
    </>
  );
}
