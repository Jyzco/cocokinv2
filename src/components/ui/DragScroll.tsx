"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

interface DragScrollProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * Enables smooth mouse click-and-drag horizontal scrolling on desktop
 * while preserving native touch scrolling and normal clicks.
 */
export function DragScroll({ children, className, ...rest }: DragScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef({ active: false, startX: 0, scrollLeft: 0, dragged: false });

  return (
    <div
      ref={ref}
      className={cn("cursor-grab active:cursor-grabbing", className)}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
        state.current = {
          active: true,
          startX: e.clientX,
          scrollLeft: ref.current.scrollLeft,
          dragged: false,
        };
      }}
      onPointerMove={(e) => {
        if (!state.current.active || !ref.current) return;
        const dx = e.clientX - state.current.startX;
        if (Math.abs(dx) > 6) {
          state.current.dragged = true;
        }
        if (state.current.dragged) {
          ref.current.scrollLeft = state.current.scrollLeft - dx;
        }
      }}
      onPointerUp={() => {
        state.current.active = false;
      }}
      onPointerCancel={() => {
        state.current.active = false;
      }}
      onClickCapture={(e) => {
        if (state.current.dragged) {
          e.preventDefault();
          e.stopPropagation();
          state.current.dragged = false;
        }
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
