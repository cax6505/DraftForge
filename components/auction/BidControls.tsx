"use client";

import { useEffect, type ReactNode } from "react";
import { Gavel, Pause } from "lucide-react";
import { useSpotlight } from "@/components/auction/ActivePlayerCard";
import { useAuction, useCountdown } from "@/components/auction/AuctionContext";
import { Button } from "@/components/ui/button";
import { Kbd, PriceTag } from "@/components/ui/primitives";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { bidBlock, bidOptions, maxBid, type BidBlock } from "@/lib/auction-engine";
import { getTeam } from "@/lib/design-tokens";
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";

function Countdown() {
  const { startsAt, endsAt, status, leader } = useAuction(), { phase, seconds } = useCountdown(startsAt, endsAt);
  const last = phase === "open" && seconds <= 3;
  if (status === "paused") return <span className="flex items-center gap-2 text-lg font-semibold"><Pause className="size-5" />Paused</span>;
  return (
    <span role="timer" className={cn("flex h-full min-w-20 flex-col items-center justify-center px-3 transition-colors sm:min-w-32", last && "bg-[#d3222f]")}>
      <span className="text-xs font-semibold whitespace-nowrap text-white/80 sm:text-[13px]">{phase === "intermission" ? "Next player" : phase === "closed" ? "Hammer" : last ? (leader ? "Going, going" : "Last call") : "Time left"}</span>
      <span key={last ? seconds : "steady"} className={cn("figure text-5xl sm:text-6xl short:text-5xl", last && "animate-rise")}>{phase === "closed" ? "–" : seconds}</span>
    </span>
  );
}

/** Drains over the life of the current deadline. Pure CSS, so it stays smooth while the room updates. */
function DrainBar() {
  const { startsAt, endsAt } = useAuction();
  if (startsAt === null || endsAt === null) return null;
  return <span key={endsAt} aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 origin-left bg-gold" style={{ animation: `drain ${endsAt - startsAt}ms linear both` }} />;
}

/** The broadcast lower third: who holds the bid, how much, how long. */
export function BidSlab({ trail = false }: { /** Show the bids it took to get here, for screens without a bid list. */ trail?: boolean }) {
  const { lot, bid, bids, leader, me, teams } = useAuction(), { result } = useSpotlight();
  if (!lot) return null;
  // Between lots this shows the last result. The next player stays a secret until bidding opens.
  const team = result ? result.teamId : leader, amount = result ? result.price : bid || lot.player.base;
  const label = result ? (result.teamId ? "Sold for" : "Unsold") : leader ? "Current bid" : "Base price";
  const line = result ? (result.teamId ? (result.teamId === me ? "Welcome to your squad" : getTeam(result.teamId)?.name) : "Back in round two if there is room") : leader ? (leader === me ? "Your bid leads" : getTeam(leader)?.name) : "Waiting for the first bid";
  const purse = teams.find((entry) => entry.id === team)?.purse, left = purse === undefined ? null : result ? purse : purse - amount;
  const beaten = trail && !result ? bids.slice(-4, -1).reverse() : [];
  return (
    <section aria-label="Current bid" data-team={team ?? undefined} className="relative z-10 flex h-24 shrink-0 items-stretch overflow-hidden bg-[#0a101e] text-white sm:h-28 short:h-24 compact:h-20">
      <div key={team ?? "none"} className="lean flex w-28 shrink-0 animate-rise flex-col items-center justify-center bg-team pr-4 text-team-on [--lean:22px] sm:w-48 sm:pr-5">
        {team ? <span className="font-display text-5xl leading-none font-extrabold sm:text-7xl short:text-6xl compact:text-4xl">{team}</span> : <Gavel aria-hidden="true" className="size-9 opacity-80 sm:size-12" />}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-6 pl-1 sm:pl-3" aria-live="polite">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white/75 sm:text-sm">{label}</p>
          <p key={amount} className="figure animate-rise text-5xl whitespace-nowrap sm:text-7xl short:text-6xl compact:text-4xl">{result && !result.teamId ? "–" : formatPrice(amount)}</p>
          <p className="truncate text-xs text-white/75 sm:hidden">{line}</p>
        </div>
        <div className="hidden min-w-0 sm:block"><p className="truncate text-lg leading-tight font-semibold">{line}</p>{left !== null && <p className="mt-0.5 text-sm text-white/75"><PriceTag amountCr={left} className="text-base text-white" /> left {result ? "in the purse" : team === me ? "if you win" : "if they win"}</p>}</div>
        {beaten.length > 0 && <ol aria-label="Earlier bids" className="ml-auto hidden items-center gap-7 pr-8 xl:flex">{beaten.map((entry) => <li key={entry.key} className="flex items-center gap-2.5"><TeamLogo teamId={entry.teamId} size="sm" className="size-10" /><PriceTag amountCr={entry.amount} className="text-2xl text-white/75" /></li>)}</ol>}
      </div>
      <div className="flex shrink-0 items-center border-l border-white/12"><Countdown /></div>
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
  const { lot, bid, leader, me, mode, teams, status, startsAt, endsAt, pending, passed, pass, placeBid, last } = useAuction();
  const { phase } = useCountdown(startsAt, endsAt), hidden = phase === "intermission" && last !== null;
  const team = teams.find((entry) => entry.id === me);
  const limits = team && { purse: team.purse, squadCount: team.squadCount, overseasCount: team.overseasCount };
  const options = lot ? bidOptions(bid, lot.player.base, 3) : [];
  const legal = (amount: number) => Boolean(limits && lot && !bidBlock(limits, amount, lot.player.overseas, mode));
  const blocked = lot && limits && !hidden ? bidBlock(limits, options[0], lot.player.overseas, mode) : null;
  const leading = leader !== null && leader === me;
  const ready = status === "live" && phase === "open" && !leading && !pending;
  const canPass = Boolean(pass) && status === "live" && !passed && !leading && phase === "open";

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
  const note = blocked ? BLOCKED[blocked](maxBid(limits, mode)) : hidden ? null : leading ? "You hold the highest bid." : passed ? "You passed. You can still bid until the hammer falls." : null;
  const facts = [["Purse", formatPrice(team.purse)], ["Max bid", formatPrice(maxBid(limits, mode))], ["Squad", `${team.squadCount}/${mode.squadMax}`], ["Overseas", `${team.overseasCount}/${mode.overseasMax}`]];
  return (
    <Bar>
      <div className="flex min-h-10 items-center justify-between gap-6 lg:min-h-7">
        <dl className={cn("flex w-full justify-between gap-4 text-[13px] text-faint sm:w-auto sm:justify-start sm:gap-8", note && "max-lg:hidden")}>
          {facts.map(([label, value]) => <div key={label} className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5"><dt>{label}</dt><dd className="figure text-lg text-ink">{value}</dd></div>)}
        </dl>
        <p role="status" className={cn("text-[13px] font-medium", blocked ? "text-signal" : "text-soft", !note && "hidden")}>{note}</p>
      </div>
      <div className="mt-2 flex gap-2">
        <Button size="lg" className="h-14 min-w-0 flex-1 text-lg lg:h-16 lg:text-xl short:h-14" disabled={!ready || Boolean(blocked)} loading={pending} onClick={() => placeBid(options[0])}>{hidden ? "Next player coming up" : leading ? "Leading" : <>Bid <PriceTag amountCr={options[0]} className="text-2xl lg:text-3xl" /></>}<Kbd>B</Kbd></Button>
        {!hidden && options.slice(1).map((amount, index) => <Button key={index} variant="secondary" className={cn("figure h-14 px-3 text-xl lg:h-16 lg:px-5 lg:text-2xl short:h-14 short:px-4", index === 1 && "hidden sm:inline-flex")} aria-label={`Jump bid to ${formatPrice(amount)}`} disabled={!ready || !legal(amount)} onClick={() => placeBid(amount)}>{formatPrice(amount)}</Button>)}
        {pass && <Button variant="secondary" className="h-14 lg:h-16 lg:px-6 short:h-14" disabled={!canPass} onClick={pass}>{passed && !hidden ? "Passed" : "Pass"}<Kbd>P</Kbd></Button>}
      </div>
    </Bar>
  );
}

/** Pinned to the bottom of the screen on phones, docked under the lower third on wider screens. */
function Bar({ children }: { children: ReactNode }) {
  return <section aria-label="Your bid" className="fixed inset-x-0 bottom-0 z-20 shrink-0 bg-surface px-4 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] lg:static lg:px-6 lg:pt-3 lg:pb-4 short:py-2.5">{children}</section>;
}
