"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icons";
import { Toaster } from "@/components/ui/Toaster";
import { cn, toDateKey } from "@/lib/utils";
import { DEFAULT_AVATAR_URL, useAppStore, useToast } from "@/store/app-store";

const DOCK_TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Beranda", icon: "home" },
  { href: "/filter", label: "Filter", icon: "sliders" },
  { href: "/saved", label: "Tersimpan", icon: "mark" },
  { href: "/manage", label: "Kelola", icon: "store" },
];

const RAIL_TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Beranda", icon: "home" },
  { href: "/filter", label: "Filter & Cocok", icon: "sliders" },
  { href: "/saved", label: "Tersimpan", icon: "mark" },
  { href: "/manage", label: "Kelola Tempat", icon: "store" },
  { href: "/reports", label: "Laporan", icon: "fileText" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const layoutMode = useAppStore((s) => s.settings?.layoutMode ?? "auto");
  const theme = useAppStore((s) => s.settings?.theme ?? "dark");
  const toggleLayoutMode = useAppStore((s) => s.toggleLayoutMode);
  const profile = useAppStore((s) => s.profile);
  const favoritesCount = useAppStore((s) => s.favorites.length);
  const upcomingPlans = useAppStore((s) => {
    const today = toDateKey(new Date());
    return s.plans.filter((p) => p.date >= today).length;
  });
  const pendingPlaces = useAppStore(
    (s) => s.places.filter((p) => p.verification === "pending").length
  );
  const toast = useToast((s) => s.show);

  const desktopEnabled = layoutMode !== "mobile";
  const isReportPage = pathname.startsWith("/reports");
  const hideDock = pathname.startsWith("/place/") || isReportPage;

  useEffect(() => {
    void useAppStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
  }, [theme]);

  const savedBadge = upcomingPlans + favoritesCount;
  const hasCustomAvatar = Boolean(
    profile?.avatarUrl && profile.avatarUrl !== DEFAULT_AVATAR_URL
  );
  const userInitial = (profile?.name?.trim()?.[0] || "C").toUpperCase();

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div
      id="app"
      className={cn(
        desktopEnabled ? "desktop-enabled" : "mobile-preview-frame",
        "min-h-dvh bg-[#121214] text-white"
      )}
    >
      {!desktopEnabled && (
        <button
          type="button"
          onClick={() => {
            toggleLayoutMode();
            toast("Tampilan Desktop Bento diaktifkan", "success");
          }}
          className="no-print hidden lg:inline-flex fixed top-4 right-4 z-50 items-center gap-2 rounded-full bg-[#FFD154] text-[#141416] px-4 py-2.5 text-xs font-bold shadow-[0_10px_28px_rgba(0,0,0,0.45)] p"
        >
          <Icon name="monitor" size={16} />
          <span>Tampilan Desktop</span>
        </button>
      )}

      {/* Desktop Left Floating Tactile Rail */}
      {desktopEnabled && (
        <nav aria-label="Navigasi Desktop" className="rail no-print">
          <Link href="/" className="lg p" aria-label="CocokIn Beranda">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/logo.webp" alt="CocokIn" />
          </Link>

          {RAIL_TABS.map(({ href, label, icon }) => {
            const active = isRouteActive(href);
            const badge =
              href === "/saved" ? savedBadge : href === "/manage" ? pendingPlaces : 0;
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn("nv p", active && "on")}
              >
                <Icon name={icon} />
                {badge > 0 && !active && (
                  <span className="badge">{badge > 99 ? "99+" : badge}</span>
                )}
                <span className="tt">{label}</span>
              </Link>
            );
          })}

          <div className="sp" />

          <Link
            href="/profile"
            aria-label="Profil & Pengaturan"
            className={cn(
              "me p overflow-hidden",
              hasCustomAvatar && "border-2 border-[#FFD154]",
              isRouteActive("/profile") && "ring-2 ring-[#A8ECFF] ring-offset-2 ring-offset-[#212124]"
            )}
            title={profile?.name ? `Profil (${profile.name})` : "Akun & Pengaturan"}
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
              userInitial
            )}
          </Link>
        </nav>
      )}

      <main className={cn("bento-main print-full", isReportPage && "!pb-12")}>
        {hasHydrated ? children : <Splash />}
      </main>

      {/* Mobile Floating Tactile Dock */}
      {!hideDock && (
        <nav aria-label="Navigasi Utama" className="dock no-print">
          {DOCK_TABS.map(({ href, label, icon }) => {
            const active = isRouteActive(href);
            const badge =
              href === "/saved" ? savedBadge : href === "/manage" ? pendingPlaces : 0;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("p", active && "on")}
              >
                <Icon name={icon} />
                <span className="lbl">{label}</span>
                {badge > 0 && !active && (
                  <span className="badge" style={{ top: 2, right: 6 }}>
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}

      <Toaster />
    </div>
  );
}

function Splash() {
  return (
    <div className="flex min-h-[82dvh] flex-col items-center justify-center gap-4 bg-[#121214]">
      <div className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-[#212124] p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/logo.webp"
          alt="CocokIn"
          className="h-14 w-14 object-contain animate-pulse"
        />
      </div>
      <div className="text-center">
        <p className="disp text-[32px] text-white">CocokIn</p>
        <p className="mt-1 text-xs font-medium text-[#9A9AA2]">
          Menyiapkan rekomendasi terbaik untukmu...
        </p>
      </div>
    </div>
  );
}
