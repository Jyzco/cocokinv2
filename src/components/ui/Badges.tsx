"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import { CROWD_BENTO } from "@/lib/bento-theme";
import type { CrowdLevel } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  return (
    <span className={cn("mpill mono", className)}>
      {score}% cocok
    </span>
  );
}

export function VerifiedBadge({ compact }: { compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-[#A8ECFF] text-[#141416] px-2.5 py-0.5 text-[11px] font-bold"
      title="Terverifikasi CocokIn"
    >
      <Icon name="shield" size={13} />
      {!compact && <span>Terverifikasi</span>}
    </span>
  );
}

function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function CrowdPill({ level, className }: { level: CrowdLevel; className?: string }) {
  const meta = CROWD_BENTO[level];
  return (
    <span
      style={{ background: meta.bg, color: meta.fg }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#141416]" />
      {meta.short}
    </span>
  );
}

export function CrowdIndicator({ level, updatedAt }: { level: CrowdLevel; updatedAt: string }) {
  const now = useNow();
  const meta = CROWD_BENTO[level];
  return (
    <div className="flex items-center gap-3 rounded-[22px] bg-[#212124] p-3.5">
      <span
        className="orb"
        style={{ background: meta.bg, color: meta.fg, width: 38, height: 38 }}
      >
        <Icon name="users" size={18} />
      </span>
      <div className="flex-1 min-w-0">
        <div className="micro text-[#9A9AA2]">Kondisi saat ini</div>
        <div className="font-bold text-white text-sm">{meta.label}</div>
        <div className="text-[11px] text-[#9A9AA2]">Diperbarui {timeAgo(updatedAt, now)}</div>
      </div>
    </div>
  );
}
