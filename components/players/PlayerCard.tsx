"use client";

import { PlayerFacts, roleStats } from "@/components/auction/PlayerFacts";
import { ShortlistButton } from "@/components/auction/ActivePlayerCard";
import { Dialog } from "@/components/ui/dialog";
import { PriceTag, Stat } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { TeamCrest, TeamLogo } from "@/components/ui/TeamLogo";
import { getTeam } from "@/lib/design-tokens";
import { countryCode, homeTeam, type Player } from "@/lib/players";
import { cn } from "@/lib/utils";

export function statusText(player: Player): string {
  if (player.status === "retired") return "Retired";
  if (player.status === "released") return player.prevTeam ? `Released by ${player.prevTeam}` : "Released";
  return `${player.status === "sold" ? "Bought by" : "Retained by"} ${player.team}`;
}

/** Collector-card view of a player. The whole card opens the profile; the star is its own button. */
export function PlayerCard({ player, onOpen }: { player: Player; onOpen: () => void }) {
  const team = homeTeam(player);
  return (
    <li data-team={team ?? undefined} className="poster group relative isolate flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-gold">
      <span aria-hidden="true" className="absolute inset-x-[14%] top-[15%] -z-10 flex h-[44%] items-center justify-center transition-transform duration-300 ease-emphasized group-hover:scale-105">{team ? <TeamCrest teamId={team} className={cn("size-full", !player.team && "opacity-55")} /> : <RoleIcon role={player.role} className="h-4/5 w-full text-white/35 [stroke-width:1]" />}</span>
      <span aria-hidden="true" className="poster-shade absolute inset-x-0 bottom-0 -z-10 h-[56%]" />
      <div className="flex items-start justify-between"><span className="lean mt-3 bg-team py-1 pr-4 pl-3 font-display text-lg leading-none font-extrabold text-team-on [--lean:7px]">{player.legend ? "Legend" : player.team ?? "Released"}</span><ShortlistButton player={player} className="relative z-1 text-white/80 hover:bg-white/15 hover:text-white" /></div>
      <div className="p-3">
        <button type="button" onClick={onOpen} className="block w-full text-left outline-none after:absolute after:inset-0"><span className="line-clamp-2 font-display text-2xl leading-[0.98] font-extrabold uppercase">{player.name}</span></button>
        <p className="mt-1.5 flex items-center justify-between gap-2 text-[13px] text-white/85"><span className="flex min-w-0 items-center gap-1.5"><RoleIcon role={player.role} labelled className="size-3.5 shrink-0" />{countryCode(player.country)}</span><PriceTag amountCr={player.price ?? player.base} className="text-lg text-white" /></p>
      </div>
    </li>
  );
}

export function PlayerProfile({ player, onClose }: { player: Player | null; onClose: () => void }) {
  const stats = player ? roleStats(player) : [];
  return (
    <Dialog variant="drawer" open={player !== null} onClose={onClose} title={player?.name ?? "Player"} header={player && <div className="flex min-w-0 items-center gap-3"><div className="min-w-0"><h2 className="font-display text-3xl leading-none font-extrabold">{player.name}</h2><p className="mt-1.5 text-[13px] text-soft">{statusText(player)}{player.team && ` for IPL 2027`}</p></div></div>}>
      {player && (
        <div className="space-y-7">
          <div data-team={homeTeam(player) ?? undefined} className="arena relative -mx-5 -mt-5 h-52 overflow-hidden">{homeTeam(player) ? <TeamCrest teamId={homeTeam(player)!} className="absolute inset-0 m-auto h-[74%] w-2/3" /> : <RoleIcon role={player.role} className="absolute inset-0 m-auto h-3/5 text-white/30" />}</div>
          <div className="flex items-center justify-between gap-3"><PlayerFacts player={player} /><ShortlistButton player={player} className="text-faint hover:bg-sunken hover:text-ink" /></div>
          <dl className="grid grid-cols-2 gap-4 rounded-md bg-sunken p-4"><Stat label={player.price ? "Last real price" : "Real price"} value={player.price ? <PriceTag amountCr={player.price} /> : "None"} /><Stat label={player.baseEstimated ? "Base price here (estimated)" : "Base price"} value={<PriceTag amountCr={player.base} />} /></dl>
          <section>
            <h3 className="headline mb-3 text-2xl">IPL career</h3>
            {player.stats ? <><dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">{stats.map((stat) => <Stat key={stat.label} {...stat} />)}<Stat label="Highest score" value={player.stats.hs} /><Stat label="Catches" value={player.stats.catches} /></dl><p className="mt-4 text-[13px] text-faint">{player.stats.seasons} {player.stats.seasons === 1 ? "season" : "seasons"}, {player.stats.from} to {player.stats.to}. Career numbers run to the end of IPL 2026.</p></> : <p className="text-soft">No IPL matches up to the end of 2026.</p>}
          </section>
          {player.history.length > 0 && <section><h3 className="headline mb-2 text-2xl">Auction history</h3><ul>{player.history.map((entry) => <li key={`${entry.year}-${entry.team}`} className="flex items-center gap-4 border-t border-line py-2.5 first:border-0"><span className="figure w-10 text-lg text-faint">{entry.year}</span><TeamLogo teamId={entry.team} size="sm" /><span className="min-w-0 flex-1 truncate">{getTeam(entry.team)?.name ?? entry.team}</span><PriceTag amountCr={entry.price} className="text-xl" /></li>)}</ul></section>}
        </div>
      )}
    </Dialog>
  );
}
