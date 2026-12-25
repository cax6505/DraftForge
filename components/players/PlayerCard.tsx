"use client";

import { PlayerFacts, roleStats } from "@/components/auction/PlayerFacts";
import { ShortlistButton } from "@/components/auction/ActivePlayerCard";
import { Dialog } from "@/components/ui/dialog";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { PriceTag, Stat } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { getTeam } from "@/lib/design-tokens";
import { countryCode, ROLE_LABEL, type Player } from "@/lib/players";

const headline = (player: Player) => roleStats(player).filter((stat) => !["Matches", "Average", "50s / 100s", "Bowling avg"].includes(stat.label)).slice(0, 2);
export function statusText(player: Player): string {
  if (player.status === "retired") return "Retired";
  if (player.status === "released") return player.prevTeam ? `Released by ${player.prevTeam}` : "Released";
  return `${player.status === "sold" ? "Bought by" : "Retained by"} ${player.team}`;
}

/** One line of the directory. The whole row opens the profile; the star is its own button. */
export function PlayerRow({ player, onOpen }: { player: Player; onOpen: () => void }) {
  return (
    <li className="relative flex items-center gap-3 border-b border-line px-3 py-2.5 transition-colors last:border-0 hover:bg-sunken/60 sm:gap-4 sm:px-4">
      <PlayerAvatar name={player.name} team={player.team} />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left after:absolute after:inset-0">
        <span className="block truncate font-semibold">{player.name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-faint"><RoleIcon role={player.role} className="size-3.5 shrink-0" />{player.role === "WK" ? "Keeper" : ROLE_LABEL[player.role]}, {countryCode(player.country)}</span>
      </button>
      <dl className="hidden w-64 grid-cols-2 gap-4 lg:grid">{headline(player).map((stat) => <div key={stat.label}><dt className="text-[13px] text-faint">{stat.label}</dt><dd className="figure text-xl">{stat.value}</dd></div>)}</dl>
      <span className="hidden w-40 text-sm text-soft md:block">{statusText(player)}</span>
      <span className="w-20 text-right sm:w-24"><PriceTag amountCr={player.price ?? player.base} className="text-xl" /><span className="block text-[13px] text-faint">{player.price ? "Last price" : "Base price"}</span></span>
      <ShortlistButton player={player} className="relative z-1 text-faint hover:bg-sunken hover:text-ink" />
    </li>
  );
}

export function PlayerProfile({ player, onClose }: { player: Player | null; onClose: () => void }) {
  const stats = player ? roleStats(player) : [];
  return (
    <Dialog variant="drawer" open={player !== null} onClose={onClose} title={player?.name ?? "Player"} header={player && <div className="flex min-w-0 items-center gap-3"><PlayerAvatar name={player.name} team={player.team} size="lg" /><div className="min-w-0"><h2 className="font-display text-3xl leading-none font-extrabold">{player.name}</h2><p className="mt-1.5 text-[13px] text-soft">{statusText(player)}{player.team && ` for IPL 2027`}</p></div></div>}>
      {player && (
        <div className="space-y-7">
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
