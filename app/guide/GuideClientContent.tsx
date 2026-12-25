"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, Kbd, PriceTag } from "@/components/ui/primitives";
import { BID_LADDER, INTERMISSION_SECONDS, MODES, nextBid, RESERVE_PER_SLOT_CR } from "@/lib/auction-engine";
import { formatPrice } from "@/lib/format-price";
import { modePool, PLAYERS } from "@/lib/players";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} className="space-y-4 [&_p]:text-soft"><h2 className="headline text-4xl">{title}</h2>{children}</section>;
}
const cell = "border-t border-line py-2.5 pr-4 text-left";

function TryLadder() {
  const [bids, setBids] = useState<number[]>([]), last = bids.at(-1) ?? 0, next = nextBid(last, 0.3);
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div><p className="text-[13px]">{last ? `After ${bids.length} ${bids.length === 1 ? "bid" : "bids"}` : "Uncapped player, base price"}</p><p className="figure mt-1 text-5xl !text-ink" aria-live="polite">{formatPrice(last || 0.3)}</p></div>
      <div className="flex gap-2">{last > 0 && <Button variant="ghost" onClick={() => setBids([])}>Reset</Button>}<Button size="lg" onClick={() => setBids([...bids, next])}>Bid <PriceTag amountCr={next} className="text-xl" /></Button></div>
    </Card>
  );
}

export function GuideClientContent() {
  return (
    <div className="min-w-0 space-y-14">
      <Section id="bidding" title="Bidding">
        <p>Players come up one at a time. The first bid is the base price, and every bid restarts the timer. When it runs out, the highest bidder gets the player. There is a {INTERMISSION_SECONDS}-second pause between lots. The order inside each set is drawn at random, so nobody knows who comes next.</p>
        <table className="w-full"><thead><tr className="text-[13px] text-faint"><th className="pb-2 text-left font-semibold">Current bid</th><th className="pb-2 text-left font-semibold">Goes up by</th></tr></thead><tbody>{BID_LADDER.map((step, index) => { const from = BID_LADDER[index - 1]?.below; return <tr key={step.increment}><td className={cell}>{!from ? `Below ${formatPrice(step.below)}` : step.below === Infinity ? `${formatPrice(from)} and above` : `${formatPrice(from)} up to ${formatPrice(step.below)}`}</td><td className={cell}><PriceTag amountCr={step.increment} className="text-xl" /></td></tr>; })}</tbody></table>
        <TryLadder />
        <p>The two buttons beside the main one jump ahead on the ladder, which is useful for shaking off a rival early. You can&apos;t outbid yourself. On a keyboard, press <Kbd className="inline-block">B</Kbd> to bid and <Kbd className="inline-block">P</Kbd> to pass in a solo auction.</p>
      </Section>
      <Section id="squad" title="Squad rules">
        <div className="overflow-x-auto"><table className="w-full min-w-[480px]"><thead><tr className="text-[13px] text-faint">{["Auction", "Players", "Squad", "Overseas limit"].map((label) => <th key={label} className="pb-2 text-left font-semibold">{label}</th>)}</tr></thead><tbody>{Object.values(MODES).map((mode) => <tr key={mode.id}><td className={`${cell} font-semibold`}>{mode.label}</td><td className={cell}>{modePool(mode.id).length}</td><td className={cell}>{mode.squadMin} to {mode.squadMax}</td><td className={cell}>{mode.overseasMax}</td></tr>)}</tbody></table></div>
        <p>Your largest possible bid is a little less than your purse. {formatPrice(RESERVE_PER_SLOT_CR)} is held back for every place you still need to fill, so you can always afford to reach the minimum squad.</p>
      </Section>
      <Section id="unsold" title="Unsold players"><p>A player nobody bids for goes unsold, then comes back once in an accelerated round after every set has been called. The auction ends when that round is over, when every squad is full, or when the host ends it.</p></Section>
      <Section id="solo" title="Solo auctions">
        <p>Each AI franchise values players from their IPL record and real prices, then adjusts for the gaps in its squad and the money it has left. Some chase stars, some hunt bargains and some prefer youth. They never see your purse plan, and you never see theirs.</p>
        <p>Pass on a player and the AI teams settle it quickly. You can also skip a set, jump to your next shortlisted player or simulate the rest. The auction pauses if you leave the tab, and you can resume it later in the same browser.</p>
      </Section>
      <Section id="scoring" title="Scoring">
        <p>After the auction we pick each squad&apos;s strongest legal XI: a keeper, at least three batters, five or more bowling options and no more than four overseas players. The score is the strength of that XI. Squads lose points for missing the minimum size, having no keeper, or being thin in batting or bowling.</p>
      </Section>
      <Section id="data" title="Player data">
        <p>The pool has {PLAYERS.length} players: the {PLAYERS.filter((player) => player.team).length} in the IPL 2027 squads, {PLAYERS.filter((player) => player.status === "released").length} recent releases and {PLAYERS.filter((player) => player.legend).length} retired greats. Squads and prices come from Wikipedia. Career numbers are counted ball by ball from Cricsheet&apos;s record of every IPL match, 2008 to 2026. Where no official base price exists, ours is an estimate and the profile says so.</p>
        <Link href="/players" className={buttonVariants({ variant: "secondary" })}>Browse players</Link>
      </Section>
    </div>
  );
}
