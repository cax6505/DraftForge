"use client";

import { useAuction, type AuctionTeam } from "@/components/auction/AuctionContext";
import { Meter, PriceTag } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

function Row({ team, onOpen }: { team: AuctionTeam; onOpen: () => void }) {
  const { me, leader, mode, startingPurse } = useAuction(), leading = leader === team.id;
  return (
    <button type="button" data-team={team.id} onClick={onOpen} aria-label={`${team.id}, ${team.manager}: open squad`} className={cn("w-40 shrink-0 rounded-md border p-2.5 text-left transition-colors lg:flex lg:min-h-[62px] short:min-h-[50px] lg:w-full lg:flex-1 lg:flex-col lg:justify-center lg:px-3 lg:py-1 lg:max-h-24", leading ? "border-team bg-team-soft" : "border-line bg-surface hover:bg-sunken")}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5"><span className="size-2.5 shrink-0 rounded-[3px] bg-team" /><span className="font-display text-xl leading-none font-extrabold">{team.id}</span>{team.id === me && <span className="rounded-[5px] bg-gold px-1.5 text-[11px] leading-4 font-bold text-on-gold">You</span>}</span>
        <PriceTag amountCr={team.purse} className="text-lg" />
      </span>
      <Meter value={team.purse} max={startingPurse} label={`${team.id} purse left`} className="my-1.5 shrink-0 short:hidden" />
      <span className="flex justify-between gap-2 text-[13px] text-faint"><span className={cn("truncate", !team.online && "line-through decoration-1")}>{team.isBot ? "AI" : team.manager}</span><span className="tabular-nums">{team.squadCount}/{mode.squadMax}</span></span>
    </button>
  );
}

/** Every franchise with its purse and squad. A strip on phones, a rail on wide screens. */
export function TeamsScoreboard({ onOpen }: { onOpen: (teamId: string) => void }) {
  const { teams, me } = useAuction();
  const ordered = [...teams].sort((a, b) => Number(b.id === me) - Number(a.id === me));
  return <nav aria-label="Franchises" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-1.5 lg:overflow-y-auto lg:px-0">{ordered.map((team) => <Row key={team.id} team={team} onOpen={() => onOpen(team.id)} />)}</nav>;
}
