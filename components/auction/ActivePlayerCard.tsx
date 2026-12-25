"use client";

import { Star } from "lucide-react";
import { useAuction, useCountdown } from "@/components/auction/AuctionContext";
import { PlayerFacts, roleStats } from "@/components/auction/PlayerFacts";
import { PriceTag } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { TeamCrest, TeamLogo } from "@/components/ui/TeamLogo";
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

/** What the room is looking at: the open lot, or the previous one while the result is being shown. */
export function useSpotlight() {
  const { lot, last, startsAt, endsAt } = useAuction(), countdown = useCountdown(startsAt, endsAt);
  const result = countdown.phase === "intermission" ? last : null;
  return { ...countdown, lot, result, player: result ? getPlayer(result.playerId) : lot?.player ?? null };
}

/** The arena. The logo and colour of whoever leads fill the stage, and change the moment the lead does. */
export function ActivePlayerCard({ className }: { className?: string }) {
  const { leader } = useAuction(), { lot, player, result } = useSpotlight();
  if (!lot || !player) return null;
  const parts = player.name.split(" "), surname = parts.length > 1 ? parts.slice(1).join(" ") : player.name;
  const stats = roleStats(player), previous = player.history.find((entry) => getTeam(entry.team) && entry.price > 0), team = result ? result.teamId : leader, long = surname.length > 12;
  return (
    <section data-team={team ?? undefined} aria-label="Player under the hammer" className={cn("arena relative isolate overflow-hidden", className)}>
      <div aria-hidden="true" className="arena-dots absolute inset-0 -z-10" />
      <div key={`mark-${team ?? player.id}`} aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 flex w-[72%] animate-enter items-center justify-center p-[7%] max-sm:pb-[38%] sm:w-[46%] sm:p-8 short:p-6">
        {team ? <TeamCrest teamId={team} className="size-full max-h-[440px] drop-shadow-[0_18px_40px_rgba(0,0,0,.45)]" /> : <RoleIcon role={player.role} className="size-full max-h-[340px] text-white/14 [stroke-width:.7]" />}
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[color-mix(in_oklab,var(--arena)_82%,transparent)] via-[color-mix(in_oklab,var(--arena)_30%,transparent)] to-transparent" />

      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-arena/85 to-transparent sm:hidden" />

      <div className="flex h-full flex-col p-4 sm:p-7 short:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="flex items-center gap-2.5 text-[13px] font-semibold text-white/80 sm:text-sm"><span className="lean bg-white py-1 pr-5 pl-2.5 font-display text-base leading-none font-extrabold text-[#0a0f1c] uppercase [--lean:9px]">{result ? "Result" : lot.round === 2 ? "Second chance" : setLabel(lot.set).replace(/ \d+$/, "")}</span>Lot {result ? lot.number - 1 : lot.number}<span className="-ml-1.5 text-white/60">/ {lot.total}</span></p>
          <ShortlistButton key={player.id} player={player} className="-mt-2 -mr-2 text-white/70 hover:bg-white/15 hover:text-white" />
        </div>
        <div className="mt-auto max-w-[92%] sm:max-w-[60%]">
          <h1 key={player.id} className="animate-rise font-display uppercase [text-shadow:0_2px_24px_rgba(0,0,0,.55)]">
            {parts.length > 1 && <span className="block text-2xl leading-none font-semibold text-white/85 sm:text-4xl short:text-2xl">{parts[0]}</span>}
            <span className={cn("block leading-[0.84] font-extrabold tracking-[-0.015em]", long ? "text-5xl sm:text-7xl xl:text-8xl short:text-6xl" : "text-6xl sm:text-8xl xl:text-[8.5rem] short:text-7xl", "compact:text-5xl")}>{surname}</span>
          </h1>
          <PlayerFacts player={player} className="mt-3 text-white/85 sm:mt-5 short:mt-3" />
          <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-3 sm:mt-6 sm:gap-x-9 short:mt-3 compact:hidden">
            {stats.length ? <dl className="contents">{stats.map((stat, index) => <div key={stat.label} className={cn(index > 3 && "hidden xl:block short:hidden")}><dd className="figure text-2xl sm:text-4xl short:text-2xl">{stat.value}</dd><dt className="mt-1 text-xs text-white/70 sm:text-[13px]">{stat.label}</dt></div>)}</dl> : <p className="text-white/80">Yet to play in the IPL</p>}
          </div>
          {previous && <p className="mt-4 hidden items-center gap-2 text-sm text-white/80 sm:flex short:hidden">Last sold {previous.year}<TeamLogo teamId={previous.team} size="sm" /><PriceTag amountCr={previous.price} className="text-xl text-white" /></p>}
        </div>
      </div>
      {result && <p key={`stamp-${result.playerId}`} aria-live="assertive" className={cn("absolute top-[30%] right-[5%] sm:top-[42%] animate-stamp rounded-sm border-[6px] px-5 pt-1.5 font-display text-7xl leading-none font-extrabold uppercase shadow-floating sm:right-[14%] sm:text-9xl short:text-8xl", result.teamId ? "border-white bg-team text-team-on" : "border-white/70 bg-arena/80 text-white/90")}>{result.teamId ? "Sold" : "Unsold"}</p>}
    </section>
  );
}
