"use client";

import type { CSSProperties } from "react";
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

/**
 * The stage: the player on the left, whoever leads on a solid panel of their own colour on the right.
 * The surname is sized from its longest word and the width of the stage, so it always fills its side and never runs over.
 */
export function ActivePlayerCard({ className }: { className?: string }) {
  const { leader } = useAuction(), { lot, player, result } = useSpotlight();
  if (!lot || !player) return null;
  const parts = player.name.split(" "), surname = parts.length > 1 ? parts.slice(1).join(" ") : player.name;
  const longest = Math.max(5, ...surname.split(/[ -]/).map((word) => word.length)), wraps = surname.length > longest && surname.length > 8;
  const stats = roleStats(player), previous = player.history.find((entry) => getTeam(entry.team) && entry.price > 0), team = result ? result.teamId : leader;
  return (
    <section data-team={team ?? undefined} aria-label="Player under the hammer" className={cn("stage @container relative isolate overflow-hidden text-white", className)}>
      <div aria-hidden="true" className="stage-edge absolute inset-y-0 right-0 -z-10 hidden w-[calc(44%+26px)] sm:block" />
      <div className="stage-panel absolute inset-x-0 top-0 -z-10 h-[50%] sm:left-auto sm:h-full sm:w-[44%] compact:h-[60%]">
        <div key={`mark-${team ?? player.id}`} aria-hidden="true" className="flex size-full animate-enter items-center justify-center px-[8%] pt-11 pb-[17%] sm:py-[8%] sm:pr-[9%] sm:pl-[19%] short:py-8">
          {team ? <TeamCrest teamId={team} className="size-full max-h-[400px] drop-shadow-[0_10px_24px_rgba(0,0,0,.35)]" /> : <RoleIcon role={player.role} className="size-full max-h-[300px] text-white/35 [stroke-width:.8]" />}
        </div>
      </div>

      <div className="flex h-full flex-col p-4 sm:p-8 short:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="flex items-center gap-2.5 text-[13px] font-semibold text-team-on sm:text-sm sm:text-white/85"><span className="lean bg-white py-1 pr-5 pl-2.5 font-display text-base leading-none font-extrabold text-[#0a0f1c] uppercase [--lean:9px]">{result ? "Result" : lot.round === 2 ? "Second chance" : setLabel(lot.set).replace(/ \d+$/, "")}</span>Lot {result ? lot.number - 1 : lot.number} of {lot.total}</p>
          <ShortlistButton key={player.id} player={player} className="-mt-2 -mr-2 text-team-on hover:bg-black/15" />
        </div>
        <div className="mt-auto sm:w-[calc(55cqw-76px)]">
          <h1 key={player.id} style={{ "--letters": longest } as CSSProperties} className="animate-rise font-display uppercase">
            {parts.length > 1 && <span className="block text-2xl leading-none font-semibold text-white/85 sm:text-4xl short:text-3xl">{parts[0]}</span>}
            <span className={cn("mt-1 block font-extrabold tracking-[-0.015em]", wraps ? "text-[length:min(2.75rem,calc(170cqw/var(--letters)))] sm:text-[length:min(5.5rem,calc(84cqw/var(--letters)))] short:text-[length:min(3.75rem,calc(84cqw/var(--letters)))]" : "text-[length:min(4.5rem,calc(170cqw/var(--letters)))] sm:text-[length:min(10rem,calc(84cqw/var(--letters)))] short:text-[length:min(6.5rem,calc(84cqw/var(--letters)))] compact:text-[length:min(3rem,calc(170cqw/var(--letters)))]", "leading-[0.86] sm:leading-[0.86] short:leading-[0.86] compact:leading-[0.86]")}>{surname}</span>
          </h1>
          <PlayerFacts player={player} className="mt-3 text-white/85 sm:mt-4 sm:text-base short:mt-3 short:text-sm" />
          <div className="mt-3 border-white/16 sm:mt-6 sm:border-t sm:pt-5 short:mt-4 short:pt-4 compact:hidden">
            {stats.length ? <dl className="flex justify-between gap-4">{stats.map((stat, index) => <div key={stat.label} className={cn(index > 3 && "hidden @min-[900px]:block")}><dd className="figure text-2xl whitespace-nowrap sm:text-3xl @min-[900px]:text-4xl @min-[1200px]:text-5xl short:text-3xl">{stat.value}</dd><dt className="mt-1 text-xs whitespace-nowrap text-white/75 sm:text-[13px]">{stat.label}</dt></div>)}</dl> : <p className="text-white/80">Yet to play in the IPL</p>}
          </div>
          {previous && <p className="mt-5 hidden items-center gap-2 text-sm text-white/80 sm:flex short:hidden">Last sold in {previous.year} to<TeamLogo teamId={previous.team} size="sm" />for<PriceTag amountCr={previous.price} className="text-xl text-white" /></p>}
        </div>
      </div>
      {result && <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[48%] items-center justify-center sm:left-auto sm:h-full sm:w-[44%] sm:pl-[6%]"><p key={`stamp-${result.playerId}`} aria-live="assertive" className={cn("animate-stamp rounded-sm border-[6px] px-5 pt-1.5 font-display text-7xl leading-none font-extrabold uppercase shadow-floating sm:text-[length:min(8rem,11cqw)]", result.teamId ? "border-[#0a0f1c] bg-white text-[#0a0f1c]" : "border-white bg-arena text-white")}>{result.teamId ? "Sold" : "Unsold"}</p></div>}
    </section>
  );
}
