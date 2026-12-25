"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Search, Star } from "lucide-react";
import { PlayerCard, PlayerProfile } from "@/components/players/PlayerCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, EmptyState, PriceTag } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { PLAYERS, ROLE_PLURAL, ROLES, type Player, type Role } from "@/lib/players";
import { useShortlist } from "@/lib/shortlist";
import { cn } from "@/lib/utils";

const PAGE = 48;
const SORTS = { rating: "Highest rated", price: "Highest price", name: "Name", matches: "Most IPL matches" } as const;
/** So "Suryakumar", "nortje" and "de kock" all match however the name is accented. */
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const INDEX = PLAYERS.map((player) => ({ player, text: plain(`${player.name} ${player.country} ${player.team ?? ""}`) }));
const select = "field h-11 min-w-0 text-sm sm:w-auto";

function Directory({ onOpen }: { onOpen: (player: Player) => void }) {
  const [query, setQuery] = useState(""), [role, setRole] = useState<Role | "ALL">("ALL"), [team, setTeam] = useState("ALL"), [origin, setOrigin] = useState("ALL"), [sort, setSort] = useState<keyof typeof SORTS>("rating"), [starred, setStarred] = useState(false), [limit, setLimit] = useState(PAGE);
  const shortlist = useShortlist(), search = plain(useDeferredValue(query).trim());
  const found = useMemo(() => {
    const list = INDEX.filter(({ player, text }) => text.includes(search) && (role === "ALL" || player.role === role) && (!starred || shortlist.includes(player.id))
      && (team === "ALL" || (team === "RELEASED" ? player.status === "released" : team === "RETIRED" ? player.status === "retired" : player.team === team))
      && (origin === "ALL" || (origin === "INDIAN" ? !player.overseas : origin === "OVERSEAS" ? player.overseas : !player.capped))).map((entry) => entry.player);
    return list.sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "price" ? (b.price ?? 0) - (a.price ?? 0) : sort === "matches" ? (b.stats?.matches ?? 0) - (a.stats?.matches ?? 0) : Number(a.legend) - Number(b.legend) || b.rating - a.rating);
  }, [search, role, team, origin, sort, starred, shortlist]);
  const change = <T,>(set: (value: T) => void) => (value: T) => { set(value); setLimit(PAGE); };
  const reset = () => { setQuery(""); setRole("ALL"); setTeam("ALL"); setOrigin("ALL"); setStarred(false); setLimit(PAGE); };
  return (
    <>
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row">
          <label className="relative flex-1"><span className="sr-only">Search players</span><Search aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-faint" /><Input type="search" value={query} onChange={(event) => change(setQuery)(event.target.value)} placeholder="Search by name, country or team" className="pl-10" /></label>
          <SegmentedControl label="Role" hideLabel value={role} onChange={change(setRole)} className="lg:w-[520px]" options={[{ value: "ALL", label: "All" }, ...ROLES.map((value) => ({ value, label: value === "AR" ? "All-round" : ROLE_PLURAL[value] }))]} />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <select aria-label="Team" value={team} onChange={(event) => change(setTeam)(event.target.value)} className={select}><option value="ALL">All teams</option>{IPL_TEAMS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}<option value="RELEASED">Released</option><option value="RETIRED">Retired</option></select>
          <select aria-label="Origin" value={origin} onChange={(event) => change(setOrigin)(event.target.value)} className={select}><option value="ALL">Indian and overseas</option><option value="INDIAN">Indian</option><option value="OVERSEAS">Overseas</option><option value="UNCAPPED">Uncapped</option></select>
          <select aria-label="Sort by" value={sort} onChange={(event) => setSort(event.target.value as keyof typeof SORTS)} className={select}>{Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <Button variant="secondary" aria-pressed={starred} onClick={() => change(setStarred)(!starred)} className={cn(starred && "border-gold bg-gold-tint text-gold-ink hover:bg-gold-tint")}><Star className={cn(starred && "fill-current")} />Shortlist{shortlist.length > 0 && ` (${shortlist.length})`}</Button>
          <p role="status" className="col-span-2 self-center text-sm text-soft sm:ml-auto">{found.length} {found.length === 1 ? "player" : "players"}</p>
        </div>
      </div>
      {found.length > 0 && <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">{found.slice(0, limit).map((player) => <PlayerCard key={player.id} player={player} onOpen={() => onOpen(player)} />)}</ul>}
      {!found.length && <Card className="overflow-hidden">
        {starred && !shortlist.length ? <EmptyState title="Your shortlist is empty" detail="Star players here or during an auction. In solo auctions you can skip straight to them." action={<Button variant="secondary" onClick={() => setStarred(false)}>Show all players</Button>} />
            : <EmptyState title="No players match" detail="Try a different spelling, or clear the filters." action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />}
      </Card>}
      {found.length > limit && <div className="mt-5 text-center"><Button variant="secondary" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, found.length - limit)} more</Button></div>}
    </>
  );
}

function Squads({ onOpen, first }: { onOpen: (player: Player) => void; first: string }) {
  const [team, setTeam] = useState<string>(first), squad = PLAYERS.filter((player) => player.team === team), details = IPL_TEAMS.find((entry) => entry.id === team)!;
  return (
    <>
      <nav aria-label="Franchise" className="mb-4 flex gap-2 overflow-x-auto p-1">{IPL_TEAMS.map((entry) => <button key={entry.id} type="button" aria-pressed={team === entry.id} onClick={() => setTeam(entry.id)} data-team={entry.id} className={cn("poster shrink-0 rounded-md p-2 outline-gold transition-[filter] duration-200", team === entry.id ? "outline-3" : "brightness-65 hover:brightness-100")}><TeamLogo teamId={entry.id} size="lg" onTeam /></button>)}</nav>
      <section data-team={team} key={team} className="animate-rise">
        <header className="flex flex-wrap items-end justify-between gap-4 rounded-t-lg bg-team p-6 text-team-on"><div className="flex items-center gap-5"><TeamLogo teamId={team} size="xl" onTeam /><h2 className="headline text-4xl sm:text-5xl">{details.name}</h2></div><p className="font-semibold">{squad.length} players, {squad.filter((player) => player.overseas).length} overseas, <PriceTag amountCr={squad.reduce((sum, player) => sum + (player.price ?? 0), 0)} className="text-xl" /> in salaries</p></header>
        <div className="grid gap-x-8 gap-y-6 rounded-b-lg border border-t-0 border-line bg-surface p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
          {ROLES.map((role) => <section key={role}><h3 className="mb-1 flex items-center gap-2 font-semibold"><RoleIcon role={role} className="size-4 text-faint" />{ROLE_PLURAL[role]}</h3><ul>{squad.filter((player) => player.role === role).sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).map((player) => <li key={player.id} className="border-t border-line"><button type="button" onClick={() => onOpen(player)} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-sm px-2 py-1.5 text-left hover:bg-sunken"><span className="min-w-0 flex-1 truncate">{player.name}{player.overseas && <span className="ml-1.5 text-[13px] text-faint">Overseas</span>}</span><PriceTag amountCr={player.price} className="text-lg" /></button></li>)}</ul></section>)}
        </div>
      </section>
    </>
  );
}

export function ClientDashboard({ squad }: { squad: string | null }) {
  const [view, setView] = useState<"all" | "squads">(squad ? "squads" : "all"), [open, setOpen] = useState<Player | null>(null);
  return (
    <>
      <SegmentedControl label="View" hideLabel value={view} onChange={setView} className="mb-4 max-w-sm" options={[{ value: "all", label: "All players" }, { value: "squads", label: "2027 squads" }]} />
      {view === "all" ? <Directory onOpen={setOpen} /> : <Squads onOpen={setOpen} first={squad ?? "CSK"} />}
      <PlayerProfile player={open} onClose={() => setOpen(null)} />
    </>
  );
}
