"use client";

import { useState } from "react";
import { CAT_VISUAL } from "@/lib/bento-theme";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SmartImageProps {
  src?: string;
  alt: string;
  category?: Category;
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
  imgClassName?: string;
}

/** <img> with graceful Tactile Dark Bento 3D clay fallback. */
export function SmartImage({
  src,
  alt,
  category,
  fetchPriority,
  className,
  imgClassName,
}: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src;
  const vis = category ? CAT_VISUAL[category] : null;
  const isHero = fetchPriority === "high";

  return (
    <div className={cn("relative overflow-hidden bg-[#2E2E33]", className)}>
      {failed ? (
        <div
          className="flex h-full w-full items-center justify-center p-3"
          style={{ background: vis?.bg ?? "var(--elev)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={vis?.icon ?? "/icons/logo.webp"}
            alt={alt}
            className="h-3/4 w-3/4 max-h-20 max-w-20 object-contain"
          />
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          width={640}
          height={400}
          loading={isHero ? "eager" : "lazy"}
          fetchPriority={fetchPriority}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className={cn("h-full w-full object-cover", imgClassName)}
        />
      )}
    </div>
  );
}
