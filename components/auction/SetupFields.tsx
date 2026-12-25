"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { MODES, PURSE_OPTIONS, TIMER_OPTIONS, type ModeId } from "@/lib/auction-engine";
import { modePool } from "@/lib/players";

export function ModePicker({ value, onChange }: { value: ModeId; onChange: (mode: ModeId) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">Auction</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {Object.values(MODES).map((mode) => (
          <label key={mode.id} className="relative">
            <input type="radio" name="mode" className="peer sr-only" checked={value === mode.id} onChange={() => onChange(mode.id)} />
            <span className="flex h-full cursor-pointer flex-col rounded-md border-2 border-line bg-surface p-3.5 transition-colors peer-checked:border-gold peer-checked:bg-gold-tint peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold hover:border-line-strong">
              <span className="font-display text-2xl leading-none font-bold">{mode.label}</span>
              <span className="mt-2 text-[13px] leading-snug text-soft">{mode.description}</span>
              <span className="mt-auto pt-3 text-[13px] font-semibold">{modePool(mode.id).length} players, squads of {mode.squadMin} to {mode.squadMax}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const PursePicker = ({ value, onChange }: { value: number; onChange: (value: number) => void }) => <SegmentedControl label="Purse per franchise (₹ Cr)" value={value} onChange={onChange} options={PURSE_OPTIONS.map((amount) => ({ value: amount, label: String(amount) }))} />;
export const TimerPicker = ({ value, onChange, disabled }: { value: number; onChange: (value: number) => void; disabled?: boolean }) => <SegmentedControl label="Bid timer (seconds)" disabled={disabled} value={value} onChange={onChange} options={TIMER_OPTIONS.map((seconds) => ({ value: seconds, label: String(seconds) }))} />;
