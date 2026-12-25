"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

interface Option<T extends string | number> { value: T; label: string }
interface Props<T extends string | number> { label: string; options: readonly Option<T>[]; value: T; onChange: (value: T) => void; hideLabel?: boolean; className?: string; disabled?: boolean }

/** A row of radio buttons drawn as one control. Arrow keys work because they are real radios. */
export function SegmentedControl<T extends string | number>({ label, options, value, onChange, hideLabel, className, disabled }: Props<T>) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)} disabled={disabled}>
      <legend className={hideLabel ? "sr-only" : "mb-1.5 text-sm font-semibold"}>{label}</legend>
      <div className="flex rounded-md bg-sunken p-1">
        {options.map((option) => (
          <label key={option.value} className="relative min-w-0 flex-1">
            <input type="radio" name={name} className="peer sr-only" checked={option.value === value} onChange={() => onChange(option.value)} />
            <span className="flex h-9 cursor-pointer items-center justify-center truncate rounded-sm px-2.5 text-sm font-semibold whitespace-nowrap text-soft transition-colors peer-checked:bg-ink peer-checked:text-canvas peer-focus-visible:outline-2 peer-focus-visible:outline-gold peer-disabled:cursor-default hover:text-ink peer-checked:hover:text-canvas">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
