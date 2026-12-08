"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icons";
import { useToast } from "@/store/app-store";

export function Toaster() {
  const toasts = useToast((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed top-4 left-1/2 z-[80] flex w-full max-w-[420px] -translate-x-1/2 flex-col items-center gap-2 px-4"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => {
          const isError = t.tone === "error";
          const isSuccess = t.tone === "success";
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -28, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 460, damping: 28 }}
              style={{
                background: isError ? "var(--coral)" : "var(--yellow)",
                color: "var(--ink)",
              }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full px-5 py-2.5 text-[13px] font-bold shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
              role="status"
            >
              <Icon
                name={isError ? "info" : isSuccess ? "check" : "spark"}
                size={16}
                className="shrink-0"
              />
              <span className="leading-tight whitespace-nowrap max-w-[320px] truncate">
                {t.message}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
