"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CAT_VISUAL } from "@/lib/bento-theme";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const DECK_CATEGORIES: Category[] = [
  "cafe",
  "nongkrong",
  "makan",
  "wisata",
  "rekreasi",
];
const N = DECK_CATEGORIES.length;

function wrapDist(i: number, pos: number): number {
  return ((((i - pos) % N) + N + 0.55) % N) - 0.55;
}

interface CategoryDeckProps {
  counts: Map<Category, number>;
  onSelectCategory: (cat: Category) => void;
}

/**
 * Fluid 60fps spring-physics stacked category deck.
 * Supports smooth hover wheel scrolling, vertical swipe/drag,
 * peel-and-rise wrap animation, and click-to-bring-front / open.
 */
export function CategoryDeck({ counts, onSelectCategory }: CategoryDeckProps) {
  const deckRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const posRef = useRef(0);
  const velRef = useRef(0);
  const targetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const wheelSnapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveredIdxRef = useRef<number | null>(null);
  const dragRef = useRef({
    active: false,
    startY: 0,
    startTarget: 0,
    lastY: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
  });

  const [activeIndex, setActiveIndex] = useState(0);

  const paint = useCallback((pos: number) => {
    const hovered = hoveredIdxRef.current;
    for (let i = 0; i < N; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;

      const d = wrapDist(i, pos);
      let y = 0;
      let scale = 1;
      let rot = 0;
      let opacity = 1;
      let zIndex = 10;

      if (d < 0) {
        // Peeling front card lifting smoothly up and fading out before wrapping to back
        const t = Math.min(1, -d / 0.55);
        y = -t * 104;
        scale = 1 + t * 0.035;
        rot = -t * 5.2;
        opacity = Math.max(0, 1 - t * 1.15);
        zIndex = 30;
      } else {
        const hoverLift = hovered === i && d > 0.35 ? -8 : 0;
        y = d * 26 + hoverLift;
        scale = 1 - d * 0.036;
        rot = 0;
        opacity = d > 3.6 ? Math.max(0, 1 - (d - 3.6) * 0.9) : 1;
        zIndex = Math.round(20 - d * 3);
      }

      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(zIndex);
      el.style.pointerEvents = opacity < 0.15 ? "none" : "auto";
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - last) / 1000));
      last = now;

      const force = (targetRef.current - posRef.current) * 195;
      const damp = velRef.current * 22;
      velRef.current += (force - damp) * dt;
      posRef.current += velRef.current * dt;

      paint(posRef.current);

      const nearest = ((Math.round(posRef.current) % N) + N) % N;
      setActiveIndex((prev) => (prev === nearest ? prev : nearest));

      const settled =
        Math.abs(targetRef.current - posRef.current) < 0.0012 &&
        Math.abs(velRef.current) < 0.002;

      if (settled) {
        posRef.current = targetRef.current;
        velRef.current = 0;
        paint(posRef.current);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [paint]);

  // Initial paint & cleanup
  useEffect(() => {
    paint(0);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (wheelSnapTimerRef.current) clearTimeout(wheelSnapTimerRef.current);
    };
  }, [paint]);

  // Native non-passive wheel listener for smooth hover-scroll
  useEffect(() => {
    const el = deckRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      targetRef.current += e.deltaY * 0.0036;
      ensureLoop();

      if (wheelSnapTimerRef.current) clearTimeout(wheelSnapTimerRef.current);
      wheelSnapTimerRef.current = setTimeout(() => {
        targetRef.current = Math.round(targetRef.current);
        ensureLoop();
      }, 135);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ensureLoop]);

  const scrollToIdx = (targetIdx: number) => {
    const curMod = ((Math.round(targetRef.current) % N) + N) % N;
    let delta = targetIdx - curMod;
    if (delta < 0) delta += N;
    targetRef.current = Math.round(targetRef.current) + delta;
    ensureLoop();
  };

  const handleCardClick = (cat: Category, i: number) => {
    const d = Math.abs(wrapDist(i, posRef.current));
    if (d < 0.28) {
      onSelectCategory(cat);
      return;
    }
    scrollToIdx(i);
  };

  return (
    <div>
      <div
        ref={deckRef}
        className="deck"
        onPointerDown={(e) => {
          if (wheelSnapTimerRef.current) clearTimeout(wheelSnapTimerRef.current);
          dragRef.current = {
            active: true,
            startY: e.clientY,
            startTarget: targetRef.current,
            lastY: e.clientY,
            lastTime: performance.now(),
            velocity: 0,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d.active) return;
          const dy = e.clientY - d.startY;
          if (Math.abs(dy) > 10) d.moved = true;
          const now = performance.now();
          const dt = Math.max(8, now - d.lastTime);
          d.velocity = ((d.lastY - e.clientY) / dt) * 16;
          d.lastY = e.clientY;
          d.lastTime = now;
          targetRef.current = d.startTarget - dy / 92;
          ensureLoop();
        }}
        onPointerUp={() => {
          const d = dragRef.current;
          if (!d.active) return;
          d.active = false;
          if (d.moved) {
            targetRef.current = Math.round(targetRef.current + d.velocity * 0.12);
            ensureLoop();
          }
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
          targetRef.current = Math.round(targetRef.current);
          ensureLoop();
        }}
        onClickCapture={(e) => {
          if (dragRef.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            dragRef.current.moved = false;
          }
        }}
      >
        {DECK_CATEGORIES.map((cat, i) => {
          const vis = CAT_VISUAL[cat];
          const count = counts.get(cat) ?? 0;
          const isLead = activeIndex === i;
          return (
            <button
              key={cat}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              type="button"
              onClick={() => handleCardClick(cat, i)}
              onMouseEnter={() => {
                hoveredIdxRef.current = i;
                paint(posRef.current);
              }}
              onMouseLeave={() => {
                if (hoveredIdxRef.current === i) {
                  hoveredIdxRef.current = null;
                  paint(posRef.current);
                }
              }}
              aria-label={`${vis.label} (${count} tempat)`}
              className="dk"
              style={{
                background: vis.bg,
                color: vis.fg,
                top: 0,
              }}
            >
              <h3 className="disp">{vis.label}</h3>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vis.icon} alt="" />
              <span className="ct">
                {count} tempat{isLead ? " · buka" : ""}
              </span>
            </button>
          );
        })}
      </div>

      <div className="deck-dots" aria-label="Navigasi kategori">
        {DECK_CATEGORIES.map((cat, i) => (
          <button
            key={cat}
            type="button"
            onClick={() => scrollToIdx(i)}
            aria-label={`Tampilkan kategori ${CAT_VISUAL[cat].label}`}
            className={cn("deck-dot p", activeIndex === i && "on")}
          />
        ))}
      </div>
    </div>
  );
}
