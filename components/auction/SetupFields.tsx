"use client";

import { PlayerCutout } from "@/components/ui/PlayerPhoto";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { MODES, PURSE_OPTIONS, TIMER_OPTIONS, type ModeId } from "@/lib/auction-engine";
import { MODE_POSTER } from "@/lib/photos";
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
            <span data-team={MODE_POSTER[mode.id].team} className={cn("poster relative isolate flex h-full min-h-48 cursor-pointer flex-col overflow-hidden rounded-md p-4 outline-gold transition-[filter] duration-200 peer-checked:outline-3 peer-checked:outline-offset-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2", value !== mode.id && "brightness-65 saturate-75 hover:brightness-100 hover:saturate-100")}>
              {MODE_POSTER[mode.id].player && <PlayerCutout player={MODE_POSTER[mode.id].player!} className="absolute -right-8 bottom-0 -z-10 h-[94%] w-auto max-w-none opacity-70" />}
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-arena/85 via-arena/55 to-transparent" />
              <span className="font-display text-3xl leading-none font-extrabold uppercase">{mode.label}</span>
              <span className="mt-2 max-w-[62%] text-[13px] leading-snug text-white/85">{mode.description}</span>
              <span className="mt-auto max-w-[62%] pt-3 text-[13px] font-semibold">{modePool(mode.id).length} players, squads of {mode.squadMin} to {mode.squadMax}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const PursePicker = ({ value, onChange }: { value: number; onChange: (value: number) => void }) => <SegmentedControl label="Purse per franchise (₹ Cr)" value={value} onChange={onChange} options={PURSE_OPTIONS.map((amount) => ({ value: amount, label: String(amount) }))} />;
export const TimerPicker = ({ value, onChange, disabled }: { value: number; onChange: (value: number) => void; disabled?: boolean }) => <SegmentedControl label="Bid timer (seconds)" disabled={disabled} value={value} onChange={onChange} options={TIMER_OPTIONS.map((seconds) => ({ value: seconds, label: String(seconds) }))} />;
