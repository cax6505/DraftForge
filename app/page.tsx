import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeClient } from "@/components/auction/HomeClient";
import { JoinByCode } from "@/components/auction/RoomsHub";
import { buttonVariants } from "@/components/ui/button";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { MODES } from "@/lib/auction-engine";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { modePool, PLAYERS } from "@/lib/players";

export default function Home() {
  return (
    <main className="page">
      <section className="grid items-center gap-x-14 gap-y-10 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-14">
        <div>
          <h1 className="headline text-[clamp(3.6rem,9vw,7.5rem)]">Every crore is your call</h1>
          <p className="mt-6 max-w-lg text-lg text-soft">Take over a franchise and build a squad under the hammer. Bid against AI rivals on your own, or live with up to nine friends.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/solo" className={buttonVariants({ size: "lg" })}>Play solo now<ArrowRight /></Link><Link href="/rooms" className={buttonVariants({ size: "lg", variant: "secondary" })}>Host for friends</Link></div>
          <JoinByCode className="mt-8 max-w-xs" />
        </div>
        <HomeClient />
      </section>

      <section className="mt-24">
        <h2 className="headline text-4xl sm:text-5xl">Three ways to run the room</h2>
        <ul className="mt-8 grid border-t-2 border-ink md:grid-cols-3">
          {Object.values(MODES).map((mode) => <li key={mode.id} className="border-b border-line py-6 md:border-b-0 md:border-l md:px-7 md:first:border-l-0 md:first:pl-0"><p className="figure text-7xl">{modePool(mode.id).length}</p><h3 className="mt-3 font-display text-3xl font-bold">{mode.label}</h3><p className="mt-2 text-soft">{mode.description}</p></li>)}
        </ul>
      </section>

      <section className="mt-24 grid items-center gap-x-14 gap-y-8 rounded-lg bg-stage p-7 text-on-stage sm:p-12 lg:grid-cols-[1fr_1.1fr]">
        <div><h2 className="headline text-4xl sm:text-5xl">The real 2027 squads</h2><p className="mt-4 max-w-md text-on-stage-soft">All {PLAYERS.filter((player) => player.team).length} contracted players with their prices, IPL numbers and auction history. Scout them first, star your targets, then go and overpay.</p><Link href="/players" className={buttonVariants({ variant: "stage", className: "mt-7" })}>Scout players<ArrowRight /></Link></div>
        <ul className="grid grid-cols-5 gap-2.5">{IPL_TEAMS.map((team) => <li key={team.id}><TeamLogo teamId={team.id} size="xl" className="w-full min-w-0 px-0 max-sm:h-12 max-sm:text-2xl" /></li>)}</ul>
      </section>
    </main>
  );
}
