"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

const emptySubscribe = () => () => {};

/** Responsive Tactile Dark Bento Drawer on mobile / centered spring modal on desktop. */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className,
}: BottomSheetProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const desktopEnabled = useAppStore((s) => (s.settings?.layoutMode ?? "auto") !== "mobile");
  const isDesktopViewport =
    isClient &&
    desktopEnabled &&
    window.matchMedia("(min-width: 1024px)").matches;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={cn(
            "fixed inset-0 z-[60] flex items-end justify-center",
            desktopEnabled && "lg:items-center lg:p-6"
          )}
        >
          <motion.div
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cn(
              "relative flex max-h-[92dvh] w-full flex-col rounded-t-[32px] bg-[#121214] text-white border-t border-[#2E2E33] shadow-2xl overflow-hidden",
              desktopEnabled ? "max-w-[560px] lg:max-h-[88dvh] lg:rounded-[32px] lg:border" : "max-w-[430px]",
              className
            )}
            initial={isDesktopViewport ? { opacity: 0, scale: 0.94, y: 16 } : { y: "100%" }}
            animate={isDesktopViewport ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={isDesktopViewport ? { opacity: 0, scale: 0.94, y: 16 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            drag={isDesktopViewport ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.55 }}
            onDragEnd={(_, info) => {
              if (!isDesktopViewport && (info.offset.y > 110 || info.velocity.y > 550)) onClose();
            }}
          >
            <div className={cn("flex justify-center pt-2.5 pb-1", desktopEnabled && "lg:hidden")}>
              <span className="h-[5px] w-11 rounded-full bg-[#2E2E33]" />
            </div>
            {(title || subtitle) && (
              <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-3 border-b border-[#2E2E33]">
                <div className="min-w-0">
                  {title && <h2 className="disp text-[26px] text-white leading-tight">{title}</h2>}
                  {subtitle && <p className="mt-1 text-xs text-[#9A9AA2] truncate">{subtitle}</p>}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="orb p shrink-0"
                  aria-label="Tutup"
                >
                  <Icon name="x" />
                </button>
              </div>
            )}
            <div
              className="no-scrollbar flex-1 overflow-y-auto px-5 pb-4"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {children}
            </div>
            {footer && (
              <div className="pb-safe border-t border-[#2E2E33] px-5 pt-3 pb-4 bg-[#121214]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
