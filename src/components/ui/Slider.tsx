"use client";

import * as RadixSlider from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  ariaLabel: string;
  className?: string;
}

export function Slider({ value, min, max, step, onChange, ariaLabel, className }: SliderProps) {
  return (
    <RadixSlider.Root
      className={cn("relative flex h-7 w-full touch-none items-center select-none", className)}
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={([v]) => onChange(v)}
      aria-label={ariaLabel}
    >
      <RadixSlider.Track className="relative h-2 grow overflow-hidden rounded-full bg-[#2E2E33]">
        <RadixSlider.Range className="absolute h-full rounded-full bg-[#FF6B57]" />
      </RadixSlider.Track>
      <RadixSlider.Thumb
        data-slot="slider-thumb"
        className="block h-[26px] w-[26px] rounded-full border-[5px] border-[#FF6B57] bg-[#FFFFFF] shadow-sm transition-transform active:scale-115 cursor-grab"
        aria-label={ariaLabel}
      />
    </RadixSlider.Root>
  );
}
