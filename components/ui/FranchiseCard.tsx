"use client";

import { useId } from "react";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

/** Pick one of the ten franchises. `taken` maps a team to the manager who already holds it. */
export function TeamPicker({ value, onChange, taken = {}, label = "Your franchise" }: { value: string | null; onChange: (teamId: string) => void; taken?: Record<string, string>; label?: string }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-5 gap-2">
        {IPL_TEAMS.map((team) => {
          const owner = taken[team.id];
          return (
            <label key={team.id} data-team={team.id} className="relative" title={owner ? `${team.name}: taken by ${owner}` : team.name}>
              <input type="radio" name={name} value={team.id} className="peer sr-only" checked={value === team.id} disabled={Boolean(owner)} onChange={() => onChange(team.id)} aria-label={owner ? `${team.name}, taken by ${owner}` : team.name} />
              <span className={cn("flex h-14 flex-col items-center justify-center rounded-md border-2 border-transparent bg-team-soft font-display text-xl leading-none font-extrabold text-ink transition-[background-color,color,transform] duration-100 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold peer-checked:bg-team peer-checked:text-team-on", owner ? "opacity-45" : "cursor-pointer hover:border-team")}>
                {team.short}
                {owner && <span className="mt-1 max-w-full truncate px-1 font-sans text-[11px] font-medium">{owner}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
