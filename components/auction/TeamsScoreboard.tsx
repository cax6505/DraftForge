"use client";

import { useAuction } from "@/components/auction/AuctionContext";
import { PriceTag } from "@/components/ui/primitives";
import { TeamLogo } from "@/components/ui/TeamLogo";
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
          <button key={team.id} type="button" data-team={team.id} onClick={() => onOpen(team.id)} aria-label={`${team.id}, ${team.isBot ? "AI" : team.manager}${team.id === me ? ", your franchise" : ""}: ${team.squadCount} players. Open squad`} className={cn("relative flex min-w-[140px] flex-1 items-stretch text-left transition-colors duration-300 focus-visible:-outline-offset-2 lg:min-w-0", leading ? "bg-team text-team-on" : "bg-stage text-white hover:bg-[color-mix(in_oklab,var(--stage),white_8%)]")}>
            {team.id === me && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-gold" />}
            <span className="flex w-12 shrink-0 items-center justify-center bg-team lg:w-10 xl:w-12 2xl:w-14"><TeamLogo teamId={team.id} size="sm" onTeam className="size-10 lg:size-8 xl:size-10 2xl:size-11" /></span>
            <span className="min-w-0 flex-1 px-2 py-2 xl:px-2.5 xl:py-3">
              <span className="flex items-baseline justify-between gap-1"><span className={cn("font-display text-xl leading-none font-extrabold", !team.online && "line-through decoration-1")}>{team.id}</span><span className={cn("text-xs tabular-nums", !leading && "text-on-stage-soft")}>{team.squadCount}<span className="lg:max-2xl:hidden">/{mode.squadMax}</span></span></span>
              <span className="mt-1 flex items-center justify-between gap-1"><PriceTag amountCr={team.purse} className="text-base" />{team.id === me && <span className="rounded-[4px] bg-gold px-1 text-[11px] leading-4 font-bold text-on-gold lg:max-2xl:hidden">You</span>}</span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
