"use client";

import { useAuction } from "@/components/auction/AuctionContext";
import { ShortlistButton } from "@/components/auction/ActivePlayerCard";
import { PriceTag } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { countryCode, getPlayer, setLabel, type Lot } from "@/lib/players";
import { useShortlist } from "@/lib/shortlist";

function LotRow({ lot }: { lot: Lot }) {
  const player = getPlayer(lot.playerId);
  if (!player) return null;
  return <li className="flex items-center gap-2.5 border-b border-line py-1 pl-1 last:border-0"><RoleIcon role={player.role} labelled className="size-4 shrink-0 text-faint" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{player.name}</span><span className="text-[13px] text-faint">{countryCode(player.country)}{player.overseas && ", overseas"}</span></span><PriceTag amountCr={player.base} className="text-lg" /><ShortlistButton player={player} className="text-faint hover:text-ink" /></li>;
}

/** The next 24 lots grouped by set, with shortlisted players still to come listed first. */
export function UpcomingQueue() {
  const { upcoming } = useAuction(), ids = useShortlist();
  const starred = upcoming.filter((lot) => ids.includes(lot.playerId)), sets = new Map<string, Lot[]>();
  for (const lot of upcoming.slice(0, 24)) sets.set(lot.set, [...(sets.get(lot.set) ?? []), lot]);
  if (!upcoming.length) return <p className="py-8 text-center text-soft">This is the last lot.</p>;
  return (
    <div className="space-y-5">
      {starred.length > 0 && <section><h3 className="mb-1 font-semibold">Your shortlist <span className="font-normal text-faint">({starred.length} to come)</span></h3><ul>{starred.slice(0, 8).map((lot) => <LotRow key={lot.playerId} lot={lot} />)}</ul></section>}
      {[...sets].map(([set, lots]) => <section key={set}><h3 className="mb-1 font-semibold">{setLabel(set)}</h3><ul>{lots.map((lot) => <LotRow key={lot.playerId} lot={lot} />)}</ul></section>)}
      {upcoming.length > 24 && <p className="text-[13px] text-faint">And {upcoming.length - 24} more after these.</p>}
    </div>
  );
}
