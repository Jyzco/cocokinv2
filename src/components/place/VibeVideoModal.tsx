"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CROWD_BENTO } from "@/lib/bento-theme";
import { labelOf } from "@/lib/constants";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";

interface VibeVideoModalProps {
  place: Place;
  open: boolean;
  onClose: () => void;
}

const REEL_DURATION_SEC = 20;

function extractYouTubeEmbedUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    let videoId: string | null = null;
    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v");
      } else if (url.pathname.startsWith("/shorts/") || url.pathname.startsWith("/embed/")) {
        videoId = url.pathname.split("/")[2] ?? null;
      }
    }
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
  } catch {
    return null;
  }
}

function isDirectVideoUrl(raw?: string): boolean {
  if (!raw) return false;
  if (raw.startsWith("data:video/")) return true;
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(raw);
}

export function VibeVideoModal({ place, open, onClose }: VibeVideoModalProps) {
  if (!open) return null;
  return <VibeVideoModalPlayer key={place.id} place={place} onClose={onClose} />;
}

function VibeVideoModalPlayer({ place, onClose }: { place: Place; onClose: () => void }) {
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const youtubeEmbed = useMemo(() => extractYouTubeEmbedUrl(place.videoUrl), [place.videoUrl]);
  const directVideo = useMemo(
    () => !videoFailed && isDirectVideoUrl(place.videoUrl),
    [place.videoUrl, videoFailed]
  );

  const slides = useMemo(
    () => (place.images.length > 0 ? place.images : ["/icons/cafe.webp"]),
    [place.images]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!playing || youtubeEmbed || directVideo) return;
    const timer = setInterval(() => {
      setElapsed((prev) => (prev + 0.2 >= REEL_DURATION_SEC ? 0 : Number((prev + 0.2).toFixed(1))));
    }, 200);
    return () => clearInterval(timer);
  }, [playing, youtubeEmbed, directVideo]);

  const progressPct = Math.min(100, Math.round((elapsed / REEL_DURATION_SEC) * 100));
  const slideDuration = REEL_DURATION_SEC / slides.length;
  const activeSlideIdx = Math.min(slides.length - 1, Math.floor(elapsed / slideDuration));
  const crowd = CROWD_BENTO[place.crowdLevel];

  const toggleDirectVideo = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const formatSec = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Video Suasana ${place.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-[30px] bg-[#1A1A1D] border border-[#2E2E33] overflow-hidden shadow-2xl"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#2E2E33]">
          <div className="min-w-0">
            <div className="micro text-[#FFD154]">Video Suasana (0:20)</div>
            <h3 className="font-bold text-white text-sm truncate">{place.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="orb dark p shrink-0"
            style={{ width: 38, height: 38 }}
            aria-label="Tutup video suasana"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        {/* 9:16 Stage */}
        <div className="relative aspect-[9/14] max-h-[65vh] w-full bg-[#121214] overflow-hidden">
          {youtubeEmbed ? (
            <iframe
              title={`Video Suasana ${place.name}`}
              src={youtubeEmbed}
              className="w-full h-full border-0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : directVideo && place.videoUrl ? (
            <>
              <video
                ref={videoRef}
                src={place.videoUrl}
                autoPlay
                loop
                playsInline
                onError={() => setVideoFailed(true)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={toggleDirectVideo}
                aria-label={playing ? "Jeda video" : "Putar video"}
                className="orb p absolute bottom-4 right-4"
                style={{ width: 44, height: 44, background: "rgba(20,20,22,0.85)", color: "#FFFFFF" }}
              >
                <Icon name={playing ? "pause" : "play"} size={18} filled />
              </button>
            </>
          ) : (
            <>
              {slides.map((src, idx) => {
                const isActive = idx === activeSlideIdx;
                return (
                  <div
                    key={`${src}-${idx}`}
                    className={cn(
                      "absolute inset-0 transition-opacity duration-700",
                      isActive ? "opacity-100" : "opacity-0 pointer-events-none"
                    )}
                  >
                    <SmartImage
                      src={src}
                      alt={`${place.name} suasana ${idx + 1}`}
                      category={place.category}
                      className={cn(
                        "w-full h-full object-cover transition-transform duration-[4500ms] ease-out motion-reduce:transition-none",
                        isActive && playing ? "scale-105" : "scale-100"
                      )}
                    />
                  </div>
                );
              })}

              {/* Top Progress Segments & Live Crowd Pill */}
              <div className="absolute inset-x-0 top-0 p-3 bg-gradient-to-b from-black/70 to-transparent space-y-2.5">
                <div className="flex gap-1">
                  {slides.map((_, idx) => {
                    const segStart = idx * slideDuration;
                    const segPct =
                      elapsed >= segStart + slideDuration
                        ? 100
                        : elapsed <= segStart
                        ? 0
                        : Math.round(((elapsed - segStart) / slideDuration) * 100);
                    return (
                      <div key={idx} className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
                        <div className="h-full bg-[#FFD154] transition-all duration-200" style={{ width: `${segPct}%` }} />
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className="mpill"
                    style={{ background: crowd.bg, color: crowd.fg }}
                  >
                    {crowd.label} sekarang
                  </span>
                  <span className="mpill mono bg-black/70 text-white">
                    {formatSec(elapsed)} / 0:{REEL_DURATION_SEC}
                  </span>
                </div>
              </div>

              {/* Bottom Overlay Info & Explicit Play/Pause */}
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/55 to-transparent space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {place.atmospheres.slice(0, 4).map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-white/15 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      {labelOf.atmosphere(a)}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{place.area}</p>
                    <p className="text-[11px] text-[#D1D1D6] truncate">
                      {place.vibe || place.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setElapsed(0);
                        setPlaying(true);
                      }}
                      className="orb dark p"
                      style={{ width: 44, height: 44 }}
                      aria-label="Ulangi preview suasana"
                    >
                      <Icon name="reset" size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      className="orb p"
                      style={{ width: 44, height: 44, background: "#FFD154", color: "#141416" }}
                      aria-label={playing ? "Jeda preview suasana" : "Putar preview suasana"}
                    >
                      <Icon name={playing ? "pause" : "play"} size={17} filled />
                    </button>
                  </div>
                </div>

                <div className="h-1 w-full rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-[#FF6B57] transition-all duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
