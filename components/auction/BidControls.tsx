"use client";

import { useEffect, type ReactNode } from "react";
import { Pause } from "lucide-react";
import { useAuction, useCountdown } from "@/components/auction/AuctionContext";
import { Button } from "@/components/ui/button";
import { Kbd, PriceTag } from "@/components/ui/primitives";
import { bidBlock, bidOptions, maxBid, type BidBlock } from "@/lib/auction-engine";
import { getTeam } from "@/lib/design-tokens";
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";

function Countdown() {
  const { startsAt, endsAt, status } = useAuction();
  const { phase, seconds } = useCountdown(startsAt, endsAt);
  if (status === "paused") return <span className="flex items-center gap-2 text-lg font-semibold"><Pause className="size-5" />Paused</span>;
  return (
    <span role="timer" className={cn("text-right", phase === "open" && seconds <= 3 && "animate-pulse")}>
      <span className="block text-[13px] font-semibold opacity-80">{phase === "intermission" ? "Opens in" : phase === "closed" ? "Hammer" : seconds <= 3 ? "Going, going" : "Time left"}</span>
      <span className="figure block text-5xl sm:text-7xl short:text-5xl">{phase === "closed" ? "–" : seconds}</span>
    </span>
  );
}

/** Drains over the life of the current deadline. Pure CSS, so it stays smooth while the room updates. */
function DrainBar() {
  const { startsAt, endsAt } = useAuction();
  if (startsAt === null || endsAt === null) return null;
  return <span key={endsAt} aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-current opacity-60" style={{ animation: `drain ${endsAt - startsAt}ms linear both`, }} />;
}

/** The raised paddle: takes the colours of whoever holds the bid. */
export function BidSlab() {
  const { lot, bid, leader, me, startsAt, endsAt } = useAuction();
  const { phase } = useCountdown(startsAt, endsAt);
  if (!lot) return null;
  const waiting = phase === "intermission";
  return (
    <section aria-label="Current bid" data-team={leader ?? undefined} className={cn("relative overflow-hidden rounded-lg px-5 pt-4 pb-6 short:pt-3 short:pb-4 compact:pt-3 compact:pb-4 transition-colors duration-200 sm:px-7", leader ? "bg-team text-team-on" : "border border-line bg-surface text-ink")}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0" aria-live="polite">
          <p className="text-[13px] font-semibold opacity-80">{waiting ? `Next: ${lot.player.name}` : leader ? "Highest bid" : "Base price"}</p>
          <p key={bid} className="figure animate-rise text-6xl whitespace-nowrap sm:text-8xl short:text-6xl compact:text-5xl">{formatPrice(bid || lot.player.base)}</p>
          <p className="mt-1.5 flex h-6 items-center truncate text-sm font-semibold sm:text-base">{leader ? (leader === me ? "Your bid leads" : getTeam(leader)?.name) : "No bids yet"}</p>
        </div>
        <Countdown />
      </div>
      <DrainBar />
    </section>
  );
}

const BLOCKED: Record<BidBlock, (max: number) => string> = {
  squad_full: () => "Your squad is full.",
  overseas_full: () => "You have no overseas places left.",
  insufficient_purse: (max) => `Out of reach. The most you can bid is ${formatPrice(max)}.`,
  reserve: (max) => `The most you can bid is ${formatPrice(max)}. The rest is held to fill your minimum squad.`,
};

export function BidControls() {
  const { lot, bid, leader, me, mode, teams, status, startsAt, endsAt, pending, passed, pass, placeBid } = useAuction();
  const { phase } = useCountdown(startsAt, endsAt);
  const team = teams.find((entry) => entry.id === me);
  const limits = team && { purse: team.purse, squadCount: team.squadCount, overseasCount: team.overseasCount };
  const options = lot ? bidOptions(bid, lot.player.base, 3) : [];
  const legal = (amount: number) => Boolean(limits && lot && !bidBlock(limits, amount, lot.player.overseas, mode));
  const blocked = lot && limits ? bidBlock(limits, options[0], lot.player.overseas, mode) : null;
  const leading = leader !== null && leader === me;
  const ready = status === "live" && phase === "open" && !leading && !pending;
  const canPass = Boolean(pass) && status === "live" && !passed && !leading && phase !== "closed";

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || (event.target as HTMLElement).closest("input, textarea, select, dialog, [role=menu]")) return;
      const key = event.key.toLowerCase();
      if (key === "b" && ready && !blocked && options.length) placeBid(options[0]);
      if (key === "p" && canPass) pass?.();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });

  if (!lot) return null;
  if (!team || !limits) return <Bar><p className="py-3 text-center font-semibold text-soft">You&apos;re watching this auction.</p></Bar>;
  const note = blocked ? BLOCKED[blocked](maxBid(limits, mode)) : leading ? "You hold the highest bid." : passed ? "You passed. You can still bid until the hammer falls." : null;
  return (
    <Bar>
      <dl className="flex justify-between gap-4 text-[13px] text-faint sm:justify-start sm:gap-8">
        {[["Purse", formatPrice(team.purse)], ["Max bid", formatPrice(maxBid(limits, mode))], ["Squad", `${team.squadCount}/${mode.squadMax}`], ["Overseas", `${team.overseasCount}/${mode.overseasMax}`]].map(([label, value]) => <div key={label} className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5"><dt>{label}</dt><dd className="figure text-lg text-ink">{value}</dd></div>)}
      </dl>
      <div className="mt-2.5 flex gap-2">
        <Button size="lg" className="h-14 min-w-0 flex-1 text-lg lg:h-16 lg:text-xl short:h-13" disabled={!ready || Boolean(blocked)} loading={pending} onClick={() => placeBid(options[0])}>{leading ? "Leading" : <>Bid <PriceTag amountCr={options[0]} className="text-2xl lg:text-3xl" /></>}<Kbd>B</Kbd></Button>
        {options.slice(1).map((amount, index) => <Button key={index} variant="secondary" className={cn("figure h-14 px-3 text-xl lg:h-16 lg:px-5 lg:text-2xl short:h-13 short:px-3", index === 1 && "hidden sm:inline-flex")} aria-label={`Jump bid to ${formatPrice(amount)}`} disabled={!ready || !legal(amount)} onClick={() => placeBid(amount)}>{formatPrice(amount)}</Button>)}
        {pass && <Button variant="secondary" className="h-14 lg:h-16 lg:px-6 short:h-13" disabled={!canPass} onClick={pass}>{passed ? "Passed" : "Pass"}<Kbd>P</Kbd></Button>}
      </div>
      <p role="status" className={cn("mt-2 min-h-5 text-[13px]", blocked ? "text-signal" : "text-soft", !note && "hidden lg:block short:hidden")}>{note}</p>
    </Bar>
  );
}

/** Pinned to the bottom of the screen on phones, in the normal flow on wider screens. */
function Bar({ children }: { children: ReactNode }) {
  return <section aria-label="Your bid" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-floating lg:sticky lg:rounded-lg lg:border lg:p-5 lg:shadow-rest short:p-3">{children}</section>;
}
