"use client";

import { Star } from "lucide-react";
import { useAuction, useCountdown } from "@/components/auction/AuctionContext";
import { PlayerFacts, roleStats } from "@/components/auction/PlayerFacts";
import { PriceTag } from "@/components/ui/primitives";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { getTeam } from "@/lib/design-tokens";
import { getPlayer, setLabel, type Player } from "@/lib/players";
import { saveShortlist, useShortlist } from "@/lib/shortlist";
import { cn } from "@/lib/utils";

export function ShortlistButton({ player, className }: { player: Player; className?: string }) {
  const ids = useShortlist(), starred = ids.includes(player.id);
  return (
    <button type="button" aria-pressed={starred} aria-label={`${starred ? "Remove" : "Add"} ${player.name} ${starred ? "from" : "to"} your shortlist`} onClick={() => saveShortlist(starred ? ids.filter((id) => id !== player.id) : [...ids, player.id])} className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-md transition-colors", className)}>
      <Star aria-hidden="true" className={cn("size-5", starred && "fill-gold text-gold")} />
    </button>
  );
}

function PlayerName({ name }: { name: string }) {
  const parts = name.split(" "), surname = parts.length > 1 ? parts.slice(1).join(" ") : name;
  return (
    <h1 className="font-display uppercase">
      {parts.length > 1 && <span className="block text-2xl leading-none font-semibold text-on-stage-soft sm:text-3xl">{parts[0]}</span>}
      <span className={cn("block leading-[0.88] font-extrabold break-words", surname.length > 13 ? "text-5xl sm:text-6xl xl:text-7xl short:text-5xl compact:text-4xl" : "text-6xl sm:text-7xl xl:text-8xl short:text-6xl compact:text-5xl")}>{surname}</span>
    </h1>
  );
}

function SoldMoment({ playerId, teamId, price }: { playerId: string; teamId: string | null; price: number }) {
  const player = getPlayer(playerId);
  return (
    <section data-team={teamId ?? undefined} aria-live="assertive" className={cn("flex min-h-[290px] flex-col items-center justify-center rounded-lg p-6 text-center sm:min-h-[340px] short:min-h-[230px] compact:min-h-[230px]", teamId ? "bg-team text-team-on" : "bg-sunken text-ink")}>
      <p className="animate-stamp rounded-sm border-4 border-current px-4 pt-1 font-display text-6xl leading-none font-extrabold uppercase sm:text-7xl">{teamId ? "Sold" : "Unsold"}</p>
      <h1 className="headline mt-6 text-4xl">{player?.name}</h1>
      <p className="mt-2 text-lg">{teamId ? <>{getTeam(teamId)?.name} for <PriceTag amountCr={price} className="text-2xl" /></> : "No bids this time"}</p>
    </section>
  );
}

/** The player under the hammer, or the result of the previous lot while the next one is being brought up. */
export function ActivePlayerCard() {
  const { lot, last, startsAt, endsAt } = useAuction();
  const { phase } = useCountdown(startsAt, endsAt);
  if (phase === "intermission" && last) return <SoldMoment {...last} />;
  if (!lot) return null;
  const { player } = lot, stats = roleStats(player), previous = player.history[0];
  return (
    <section key={player.id} className="flex min-h-[270px] animate-rise flex-col rounded-lg bg-stage p-5 text-on-stage sm:min-h-[340px] sm:p-7 short:min-h-0 short:p-4 compact:min-h-0 compact:p-4">
      <div className="flex items-start justify-between gap-4">
        <p className="pt-1 text-sm font-semibold text-on-stage-soft"><span className="text-on-stage">{lot.round === 2 ? "Accelerated round" : setLabel(lot.set)}</span><span className="mx-2 opacity-50">/</span>Lot {lot.number} of {lot.total}</p>
        <ShortlistButton player={player} className="-mt-2 -mr-2 text-on-stage-soft hover:bg-white/10 hover:text-white" />
      </div>
      <div className="my-auto py-3 sm:py-4 short:py-1 compact:py-1"><PlayerName name={player.name} /><PlayerFacts player={player} className="mt-4 text-on-stage-soft short:mt-2 compact:mt-2" /></div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-white/15 pt-4 short:pt-3 compact:pt-3">
        {stats.length ? <dl className="flex flex-wrap gap-x-5 gap-y-3 sm:gap-x-7">{stats.map((stat, index) => <div key={stat.label} className={cn(index > 3 && "hidden sm:block lg:hidden xl:block short:hidden")}><dt className="text-[13px] text-on-stage-soft">{stat.label}</dt><dd className="figure mt-1 text-2xl">{stat.value}</dd></div>)}</dl> : <p className="text-sm text-on-stage-soft">Yet to play in the IPL</p>}
        {previous && <p className="flex items-center gap-2 text-sm text-on-stage-soft compact:hidden">{previous.year}<TeamLogo teamId={previous.team} size="sm" /><PriceTag amountCr={previous.price} className="text-xl text-on-stage" /></p>}
      </div>
    </section>
  );
}
