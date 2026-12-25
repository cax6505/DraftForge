"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { MODES, PURSE_OPTIONS, TIMER_OPTIONS, type ModeId } from "@/lib/auction-engine";
import { MODE_TINT } from "@/lib/design-tokens";
import { modePool } from "@/lib/players";
import { cn } from "@/lib/utils";

export function ModePicker({ value, onChange }: { value: ModeId; onChange: (mode: ModeId) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Auction</legend>
      <div className="grid gap-2.5 sm:grid-cols-3">
        {Object.values(MODES).map((mode) => (
          <label key={mode.id} className="relative">
            <input type="radio" name="mode" className="peer sr-only" checked={value === mode.id} onChange={() => onChange(mode.id)} />
            <span data-team={MODE_TINT[mode.id]} className={cn("poster relative isolate flex h-full min-h-48 cursor-pointer flex-col overflow-hidden rounded-md p-4 outline-gold transition-[filter] duration-200 peer-checked:outline-3 peer-checked:outline-offset-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2", value !== mode.id && "brightness-65 saturate-75 hover:brightness-100 hover:saturate-100")}>
              <span className="font-display text-3xl leading-none font-extrabold uppercase">{mode.label}</span>
              <span className="mt-2 text-[13px] leading-snug text-white/85">{mode.description}</span>
              <span className="mt-auto flex items-end justify-between gap-3 pt-4 text-[13px] font-semibold"><span><span className="figure block text-6xl">{modePool(mode.id).length}</span>players</span><span>Squads of {mode.squadMin} to {mode.squadMax}</span></span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const PursePicker = ({ value, onChange }: { value: number; onChange: (value: number) => void }) => <SegmentedControl label="Purse per franchise (₹ Cr)" value={value} onChange={onChange} options={PURSE_OPTIONS.map((amount) => ({ value: amount, label: String(amount) }))} />;
export const TimerPicker = ({ value, onChange, disabled }: { value: number; onChange: (value: number) => void; disabled?: boolean }) => <SegmentedControl label="Bid timer (seconds)" disabled={disabled} value={value} onChange={onChange} options={TIMER_OPTIONS.map((seconds) => ({ value: seconds, label: String(seconds) }))} />;
