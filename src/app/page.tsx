"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AgendaClockCard } from "@/components/home/AgendaClockCard";
import { CategoryDeck } from "@/components/home/CategoryDeck";
import { CrowdWaveCard } from "@/components/home/CrowdWaveCard";
import { TopHeader } from "@/components/layout/TopHeader";
import { PlaceDetailSheet } from "@/components/place/PlaceDetailSheet";
import { DragScroll } from "@/components/ui/DragScroll";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL, formatBudgetBadge } from "@/lib/bento-theme";
import { CATEGORIES, labelOf } from "@/lib/constants";
import { evaluatePlace, rankPlaces } from "@/lib/matching";
import type { Category, Place } from "@/lib/types";
import { cn, formatDistance } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface ChatMessage {
  id: string;
  ai?: boolean;
  text?: string;
  dots?: boolean;
  placeIds?: string[];
}

const PRICE_BUCKETS: [number, number, string][] = [
  [0, 20_000, "<20"],
  [20_000, 30_000, "20"],
  [30_000, 40_000, "30"],
  [40_000, 50_000, "40"],
  [50_000, Number.MAX_SAFE_INTEGER, "50+"],
];

export default function HomePage() {
  const router = useRouter();
  const places = useAppStore((s) => s.places);
  const prefs = useAppStore((s) => s.preferences);
  const query = useAppStore((s) => s.searchQuery);
  const sort = useAppStore((s) => s.sort);
  const userLocation = useAppStore((s) => s.userLocation);
  const distanceUnit = useAppStore((s) => s.settings?.distanceUnit ?? "km");
  const favorites = useAppStore((s) => s.favorites);
  const plans = useAppStore((s) => s.plans);
  const crowdAlerts = useAppStore((s) => s.settings?.notifications?.crowdAlerts ?? true);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const toast = useToast((s) => s.show);

  const [selectedBar, setSelectedBar] = useState<number | null>(null);
  const [detailPlace, setDetailPlace] = useState<Place | null>(null);
  const [heartPulseId, setHeartPulseId] = useState<string | null>(null);

  // Smooth count-up animation for Hero KPI
  const [displayCount, setDisplayCount] = useState(0);
  const prevCountRef = useRef(0);
  const msgSeqRef = useRef(0);

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      ai: true,
      text: 'Halo! Aku CocokIn. Ceritain aja kamu lagi cari tempat kayak gimana — misalnya "tempat murah buat nugas".',
    },
  ]);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const results = useMemo(
    () => rankPlaces(places, prefs, { query, sort, origin: userLocation }),
    [places, prefs, query, sort, userLocation]
  );

  // Animate KPI count-up
  useEffect(() => {
    const from = prevCountRef.current;
    const to = results.length;
    prevCountRef.current = to;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 650);
      const ease = 1 - Math.pow(1 - k, 3);
      setDisplayCount(Math.round(from + (to - from) * ease));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [results.length]);

  // Price distribution buckets
  const barBuckets = useMemo(() => {
    const counts = PRICE_BUCKETS.map(([min, max, label]) => ({
      min,
      max,
      label,
      count: results.filter((r) => r.place.priceMin >= min && r.place.priceMin < max).length,
    }));
    const maxCount = Math.max(1, ...counts.map((b) => b.count));
    return { counts, maxCount };
  }, [results]);

  // Displayed recommendations (optionally filtered by tapped price bar)
  const displayedRecs = useMemo(() => {
    if (selectedBar === null) return results.slice(0, 6);
    const [min, max] = PRICE_BUCKETS[selectedBar];
    return results
      .filter((r) => r.place.priceMin >= min && r.place.priceMin < max)
      .slice(0, 6);
  }, [results, selectedBar]);

  // Category counts across verified places
  const categoryCounts = useMemo(() => {
    const map = new Map<Category, number>();
    for (const c of CATEGORIES) map.set(c.value, 0);
    for (const p of places) {
      if (p.verification === "verified") {
        map.set(p.category, (map.get(p.category) ?? 0) + 1);
      }
    }
    return map;
  }, [places]);

  // Live quiet favorite alert
  const quietFavorite = useMemo(
    () =>
      crowdAlerts
        ? places.find(
            (p) => favorites.includes(p.id) && p.crowdLevel === "low" && p.verification === "verified"
          )
        : undefined,
    [crowdAlerts, places, favorites]
  );

  // Scroll chat to bottom on message change
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFav = (placeId: string) => {
    const added = toggleFavorite(placeId);
    setHeartPulseId(placeId);
    setTimeout(() => setHeartPulseId(null), 450);
    toast(added ? "Ditambahkan ke favorit ♥" : "Dihapus dari favorit", added ? "success" : "default");
  };

  const handleAskAi = (rawText: string) => {
    const q = rawText.trim();
    if (!q) return;
    setChatInput("");
    const lower = q.toLowerCase();
    const seq = ++msgSeqRef.current;
    const userMsgId = `u_${seq}`;
    const dotsMsgId = `d_${seq}`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, ai: false, text: q },
      { id: dotsMsgId, ai: true, dots: true },
    ]);

    setTimeout(() => {
      const verified = places.filter((p) => p.verification === "verified");
      let pool = verified.map((p) => evaluatePlace(p, prefs, userLocation).result);
      let why = "Ini yang paling cocok buat kamu:";

      if (/murah|hemat|irit|budget/.test(lower)) {
        pool = [...pool].sort((a, b) => a.place.priceMin - b.place.priceMin);
        why = "Yang paling ramah kantong:";
      }
      if (/nugas|kerja|wfc|wifi|colokan|fokus|belajar/.test(lower)) {
        pool = pool.filter(
          (r) =>
            r.place.activities.includes("kerja") ||
            r.place.activities.includes("belajar") ||
            r.place.facilities.includes("wifi")
        );
        if (/murah|hemat/.test(lower)) {
          pool = [...pool].sort((a, b) => a.place.priceMin - b.place.priceMin);
        }
        why = "Cocok buat nugas — ada WiFi & colokan:";
      }
      if (/romantis|sepi|tenang|hening|me-time|sendiri|healing|alam/.test(lower)) {
        pool = pool.filter(
          (r) =>
            r.place.atmospheres.some((a) =>
              ["tenang", "romantis", "alam", "cozy"].includes(a)
            ) || r.place.crowdLevel === "low"
        );
        why = "Suasananya tenang & nyaman:";
      }
      if (/makan|keluarga|resto|lapar/.test(lower)) {
        pool = pool.filter(
          (r) =>
            r.place.category === "makan" ||
            r.place.activities.includes("makan") ||
            r.place.activities.includes("keluarga")
        );
        why = "Pas buat makan bareng:";
      }
      if (/dekat|deket|jarak/.test(lower)) {
        pool = [...pool].sort((a, b) => a.distanceKm - b.distanceKm);
        why = "Yang paling dekat dari lokasimu:";
      }

      // Area / name keyword matching if user mentions a specific area or keyword
      const tokens = lower.split(/\s+/).filter((t) => t.length >= 3);
      const areaMatches = pool.filter((r) =>
        tokens.some((tok) =>
          `${r.place.name} ${r.place.area} ${r.place.address}`.toLowerCase().includes(tok)
        )
      );
      if (areaMatches.length > 0) {
        pool = areaMatches;
      }

      const topIds = pool
        .sort((a, b) => b.score - a.score)
        .slice(0, 2)
        .map((r) => r.place.id);

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== dotsMsgId),
        {
          id: `a_${++msgSeqRef.current}`,
          ai: true,
          text: topIds.length
            ? why
            : "Hmm, belum nemu yang pas. Coba kata kunci lain seperti 'nugas', 'murah', atau 'sepi' ya.",
          placeIds: topIds,
        },
      ]);
    }, 650);
  };

  return (
    <>
      <TopHeader showSearch />

      {quietFavorite && (
        <button
          type="button"
          onClick={() => setDetailPlace(quietFavorite)}
          className="p rise mb-4 flex w-full items-center justify-between gap-3 rounded-[22px] bg-[#D1DDD6] px-4 py-3 text-left text-[#141416]"
          style={{ "--n": 1 } as React.CSSProperties}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full bg-[#141416] shrink-0" />
            <span className="text-xs font-semibold truncate">
              Favoritmu <b>{quietFavorite.name}</b> sedang lengang sekarang
            </span>
          </div>
          <span className="go" style={{ width: 28, height: 28, background: "#141416", color: "#FFFFFF" }}>
            <Icon name="chev" size={14} />
          </span>
        </button>
      )}

      <div className="home">
        {/* Column 1: Hero + Price Bar Chart */}
        <div className="col">
          {/* Coral Hero Card */}
          <section className="card hero rise" style={{ "--n": 2 } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="deco" src="/icons/logo.webp" alt="" />
            <div className="micro">Pencarian terintegrasi</div>
            <h1 className="disp">Lihat vibe, jarak &amp; budget sekaligus</h1>
            <div className="micro">Tempat cocok untukmu</div>
            <div className="big mono" aria-live="polite">
              {displayCount}
            </div>

            <div className="two mt-3.5">
              <Link href="/filter" className="nest p text-left no-underline text-[#141416]">
                <span className="pillk">ubah</span>
                <div className="micro">Budget</div>
                <div className="v mono">{formatBudgetBadge(prefs.maxBudget)}</div>
              </Link>
              <Link href="/filter" className="nest p text-left no-underline text-[#141416]">
                <span className="pillk">ubah</span>
                <div className="micro">Radius</div>
                <div className="v mono">{prefs.maxDistanceKm} km</div>
              </Link>
            </div>
          </section>

          {/* Coral Sebaran Harga Interactive Pill Bar Chart */}
          <section
            className="card rise"
            style={{
              "--n": 3,
              background: "var(--coral)",
              color: "var(--ink)",
            } as React.CSSProperties}
          >
            <div className="row">
              <h2 className="disp text-[30px]">Sebaran harga</h2>
              <span className="micro">
                {selectedBar !== null ? "tap lagi untuk reset" : "min. per orang"}
              </span>
            </div>

            <div className="bars">
              {selectedBar !== null && (
                <div
                  className="tip"
                  style={{
                    left: `${((selectedBar + 0.5) * 100) / barBuckets.counts.length}%`,
                  }}
                >
                  {barBuckets.counts[selectedBar].count} tempat
                </div>
              )}

              {barBuckets.counts.map((b, i) => {
                const isOn = selectedBar === i;
                const heightPct = Math.max(12, Math.round((b.count / barBuckets.maxCount) * 74));
                return (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setSelectedBar((prev) => (prev === i ? null : i))}
                    className={cn("bar", isOn && "on")}
                    aria-label={`${b.count} tempat harga ${b.label}k`}
                  >
                    <i
                      style={{
                        height: `${heightPct}%`,
                        animationDelay: `${i * 70}ms`,
                      }}
                    />
                    <em>{b.label}k</em>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Column 2: Stacked Folder Deck + Rekomendasi Cocok */}
        <div className="col">
          <section
            className="card rise"
            style={{ "--n": 4, background: "var(--elev)" } as React.CSSProperties}
          >
            <div className="row">
              <h2 className="disp text-[30px]">Kategori</h2>
              <span className="micro text-[#9A9AA2]">scroll / geser kartu</span>
            </div>

            <CategoryDeck
              counts={categoryCounts}
              onSelectCategory={(cat) => {
                setPreferences({ category: cat });
                router.push("/filter");
              }}
            />
          </section>

          <section>
            <div className="sec rise" style={{ "--n": 5, marginTop: 4 } as React.CSSProperties}>
              <h2 className="disp">Rekomendasi cocok</h2>
              <span>
                {selectedBar !== null
                  ? `${displayedRecs.length} di kisaran ${PRICE_BUCKETS[selectedBar][2]}k`
                  : `${results.length} hasil`}
              </span>
            </div>

            <DragScroll className="chips mb-2.5">
              <button
                type="button"
                onClick={() => setPreferences({ category: null })}
                className={cn("chip p", !prefs.category && "on")}
              >
                Semua
              </button>
              {CATEGORIES.map((c) => {
                const active = prefs.category === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setPreferences({ category: active ? null : c.value })}
                    className={cn("chip p", active && "on")}
                  >
                    {CAT_VISUAL[c.value].shortLabel}
                  </button>
                );
              })}
            </DragScroll>

            {displayedRecs.length > 0 ? (
              <DragScroll className="recs">
                {displayedRecs.map((m, i) => {
                  const p = m.place;
                  const vis = CAT_VISUAL[p.category];
                  const isFav = favorites.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setDetailPlace(p)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setDetailPlace(p);
                        }
                      }}
                      className="rc p lift rise"
                      style={{
                        background: vis.bg,
                        color: vis.fg,
                        "--n": i + 6,
                      } as React.CSSProperties}
                    >
                      <div className="rc-media">
                        <span className="mp">{m.score}% cocok</span>
                        <div className="rc-thumb relative">
                          <SmartImage
                            src={p.images[0]}
                            alt={p.name}
                            category={p.category}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>

                      <div className="rc-body">
                        <div className="rc-meta">
                          <span className="mp mp-inline">{m.score}% cocok</span>
                          <div className="micro truncate">
                            {labelOf.category(p.category)} · {p.area}
                          </div>
                        </div>
                        <h4 className="rc-title line-clamp-2">{p.name}</h4>

                        <div className="rc-foot">
                          <span className="mono text-xs truncate">
                            {Math.round(p.priceMin / 1000)}k+ ·{" "}
                            {formatDistance(m.distanceKm, distanceUnit)}
                          </span>
                          <span
                            className="go"
                            style={{ background: "var(--ink)", color: "#FFFFFF" }}
                          >
                            <Icon name="chev" />
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFav(p.id);
                        }}
                        aria-label={isFav ? "Hapus dari favorit" : "Simpan ke favorit"}
                        className={cn(
                          "orb heart p",
                          isFav && "on",
                          heartPulseId === p.id && "pulse"
                        )}
                      >
                        <Icon name="heart" filled={isFav} />
                      </button>
                    </div>
                  );
                })}
              </DragScroll>
            ) : (
              <div className="empty">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/budget.webp" alt="" />
                <p>Belum ada yang cocok dengan filter saat ini.</p>
                <Link href="/filter" className="chip p on mt-3 inline-flex no-underline">
                  Sesuaikan Filter
                </Link>
              </div>
            )}

            {results.length > 6 && (
              <div className="mt-2.5 flex justify-end">
                <Link href="/filter" className="chip p no-underline text-xs">
                  <span>Lihat semua ({results.length}) di Filter</span>
                  <Icon name="chev" size={14} />
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Column 3: Tanya CocokIn + Tren Kepadatan + Agenda */}
        <div className="col col-side">
          <section className="card rise" id="aic" style={{ "--n": 7 } as React.CSSProperties}>
            <div className="row mb-3">
              <div>
                <h2 className="disp text-[30px]">Tanya CocokIn</h2>
                <p className="text-[11px] text-[#9A9AA2]">Rekomendasi instan dari database tempat</p>
              </div>
              <span className="orb dark" style={{ width: 34, height: 34 }}>
                <Icon name="spark" />
              </span>
            </div>

            <div className="chat" ref={chatScrollRef}>
              {messages.map((msg) =>
                msg.dots ? (
                  <div key={msg.id} className="bub ai dots" aria-label="Sedang mengetik">
                    <span />
                    <span />
                    <span />
                  </div>
                ) : (
                  <div key={msg.id} className={cn("bub", msg.ai ? "ai" : "me")}>
                    {msg.text}
                    {msg.placeIds && msg.placeIds.length > 0 && (
                      <div className="mt-1 space-y-1.5">
                        {msg.placeIds.map((pid) => {
                          const found = places.find((x) => x.id === pid);
                          if (!found) return null;
                          const sc = evaluatePlace(found, prefs, userLocation).result.score;
                          return (
                            <button
                              key={pid}
                              type="button"
                              onClick={() => setDetailPlace(found)}
                              className="minil p text-white"
                            >
                              <span className="flex-1 truncate">{found.name}</span>
                              <span className="mpill">{sc}%</span>
                              <span className="go" style={{ width: 26, height: 26 }}>
                                <Icon name="chev" size={14} />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>

            <div className="sug">
              {["Murah buat nugas", "Romantis & sepi", "Makan keluarga", "Dekat sini"].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAskAi(preset)}
                    className="p"
                  >
                    {preset}
                  </button>
                )
              )}
            </div>

            <form
              className="cin"
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAi(chatInput);
              }}
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ketik pertanyaanmu…"
                aria-label="Pesan ke Tanya CocokIn"
              />
              <button
                type="button"
                className="orb dark p"
                style={{ width: 38, height: 38 }}
                aria-label="Input suara"
                onClick={() => toast("Pencarian suara: segera hadir")}
              >
                <Icon name="mic" />
              </button>
              <button type="submit" className="send p" aria-label="Kirim pertanyaan">
                <Icon name="send" />
              </button>
            </form>
          </section>

          <div className="col-side-widgets">
            <CrowdWaveCard
              results={results}
              onPickQuietPlace={(place) => setDetailPlace(place)}
              animOrder={8}
            />
            <AgendaClockCard
              results={results}
              places={places}
              plans={plans}
              favoritesCount={favorites.length}
              onOpenPlace={(place) => setDetailPlace(place)}
              animOrder={9}
            />
          </div>
        </div>
      </div>

      <PlaceDetailSheet
        place={detailPlace}
        open={Boolean(detailPlace)}
        onClose={() => setDetailPlace(null)}
      />
    </>
  );
}
