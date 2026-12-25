"use client";

import { useId } from "react";
import { PlayerCutout } from "@/components/ui/PlayerPhoto";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { faceOf } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** Pick one of the ten franchises. `taken` maps a team to the manager who already holds it. */
export function TeamPicker({ value, onChange, taken = {}, label = "Your franchise" }: { value: string | null; onChange: (teamId: string) => void; taken?: Record<string, string>; label?: string }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
        {IPL_TEAMS.map((team) => {
          const owner = taken[team.id], face = faceOf(team.id);
          return (
            <label key={team.id} data-team={team.id} className="relative" title={owner ? `${team.name}: taken by ${owner}` : team.name}>
              <input type="radio" name={name} value={team.id} className="peer sr-only" checked={value === team.id} disabled={Boolean(owner)} onChange={() => onChange(team.id)} aria-label={owner ? `${team.name}, taken by ${owner}` : team.name} />
              <span className={cn("poster group relative block aspect-[3/4] overflow-hidden rounded-sm outline-gold transition-[filter,outline-color] duration-200 peer-checked:outline-3 peer-checked:outline-offset-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 sm:aspect-[4/5] sm:rounded-md", owner ? "grayscale brightness-60" : "cursor-pointer", value && value !== team.id && !owner && "brightness-65 saturate-75 hover:brightness-100 hover:saturate-100")}>
                {face && <PlayerCutout player={face} className="absolute inset-x-0 bottom-[10%] h-[86%] w-full object-cover object-top transition-transform duration-300 ease-emphasized group-hover:scale-105" />}
                <span className="poster-shade absolute inset-x-0 bottom-0 h-1/2" />
                <span className="absolute inset-x-0 bottom-0 p-1.5 text-center font-display text-xl leading-none font-extrabold sm:p-3 sm:text-4xl">{team.short}{owner && <span className="mt-1 block truncate font-sans text-[11px] font-medium sm:text-xs">{owner}</span>}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
