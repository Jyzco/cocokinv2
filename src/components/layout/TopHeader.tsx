"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LocationModal } from "@/components/explore/LocationModal";
import { Icon } from "@/components/ui/Icons";
import { DEFAULT_PREFERENCE } from "@/lib/constants";
import { countActiveFilters } from "@/lib/matching";
import { useWeather } from "@/lib/use-weather";
import { cn } from "@/lib/utils";
import { DEFAULT_AVATAR_URL, useAppStore } from "@/store/app-store";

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
  const profile = useAppStore((s) => s.profile);

  const { weather } = useWeather(userLocation.lat, userLocation.lng);
  const [locationOpen, setLocationOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const cityName = userLocation.label.split(",")[0];
  const activeFilterCount = countActiveFilters(prefs, DEFAULT_PREFERENCE);
  const hasCustomAvatar = Boolean(
    profile?.avatarUrl && profile.avatarUrl !== DEFAULT_AVATAR_URL
  );
  const userInitial = (profile?.name?.trim()?.[0] || "C").toUpperCase();
  const onProfile = pathname.startsWith("/profile");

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
          className={cn(
            "orb p overflow-hidden",
            hasCustomAvatar
              ? "border-2 border-[#FFD154] !bg-[#2E2E33]"
              : "!bg-[#FFD154] !text-[#141416]",
            onProfile && "ring-2 ring-[#A8ECFF] ring-offset-2 ring-offset-[var(--bg)]"
          )}
          aria-label="Profil & Pengaturan"
          aria-current={onProfile ? "page" : undefined}
          title={profile?.name ? `Profil (${profile.name})` : "Profil & Pengaturan"}
        >
          {hasCustomAvatar ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={profile.avatarUrl}
              alt={profile?.name || "Profil"}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="disp text-[18px] leading-none">{userInitial}</span>
          )}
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
