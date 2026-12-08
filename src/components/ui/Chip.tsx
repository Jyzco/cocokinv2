"use client";

import { Icon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

interface ChipProps {
  selected?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
  size?: "sm" | "md";
  tone?: "white" | "ice";
  className?: string;
  showCheck?: boolean;
}

export function Chip({
  selected,
  onClick,
  children,
  icon,
  size = "md",
  tone = "ice",
  className,
  showCheck,
}: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "chip p",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-[12.5px]",
        selected && (tone === "ice" ? "on c" : "on"),
        className
      )}
    >
      {showCheck && selected ? <Icon name="check" size={14} /> : icon}
      {children}
    </button>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("tag", className)}>{children}</span>;
}
