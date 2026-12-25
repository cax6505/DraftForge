"use client";

import { useAuction } from "@/components/auction/AuctionContext";
import { PriceTag } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/** Every franchise with its purse and squad, across the top of the room. The leader lights up in full colour. */
export function TeamsScoreboard({ onOpen }: { onOpen: (teamId: string) => void }) {
  const { teams, me, leader, mode } = useAuction();
  const ordered = [...teams].sort((a, b) => Number(b.id === me) - Number(a.id === me));
  return (
    <nav aria-label="Franchises" className="flex gap-px overflow-x-auto bg-arena [scrollbar-width:none]">
      {ordered.map((team) => {
        const leading = leader === team.id;
        return (
          <button key={team.id} type="button" data-team={team.id} onClick={() => onOpen(team.id)} aria-label={`${team.id}, ${team.isBot ? "AI" : team.manager}${team.id === me ? ", your franchise" : ""}: ${team.squadCount} players. Open squad`} className={cn("relative min-w-[104px] flex-1 px-3 py-2 text-left text-white transition-colors duration-300 focus-visible:-outline-offset-2 lg:min-w-0 lg:py-2.5", leading ? "bg-team text-team-on" : "bg-[color-mix(in_oklab,var(--team)_26%,var(--arena))] hover:bg-[color-mix(in_oklab,var(--team)_44%,var(--arena))]")}>
            <span className="flex items-baseline justify-between gap-2"><span className={cn("font-display text-xl leading-none font-extrabold", !team.online && "line-through decoration-1")}>{team.id}</span><span className="text-xs tabular-nums opacity-85">{team.squadCount}/{mode.squadMax}</span></span>
            <span className="mt-1 flex items-center justify-between gap-1.5"><PriceTag amountCr={team.purse} className="text-base" />{team.id === me && <span className="rounded-[4px] bg-gold px-1.5 text-[11px] leading-4 font-bold text-on-gold">You</span>}</span>
          </button>
        );
      })}
    </nav>
  );
}
