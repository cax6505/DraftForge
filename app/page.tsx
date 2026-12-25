import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeClient } from "@/components/auction/HomeClient";
import { JoinByCode } from "@/components/auction/RoomsHub";
import { buttonVariants } from "@/components/ui/button";
import { PlayerCutout } from "@/components/ui/PlayerPhoto";
import { MODES } from "@/lib/auction-engine";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { faceOf, MODE_POSTER } from "@/lib/photos";
import { getPlayer, modePool, PLAYERS } from "@/lib/players";
import { cn } from "@/lib/utils";

const CAST = ["ravindra-jadeja", "virat-kohli", "rohit-sharma"].map((id) => getPlayer(id)).filter((player) => player !== null);

export default function Home() {
  return (
    <main>
      <section className="arena relative isolate overflow-hidden [--team:#a86f08]">
        <div aria-hidden="true" className="arena-dots absolute inset-0 -z-10" />
        <div className="page relative flex flex-col pt-10 lg:min-h-[min(820px,calc(100dvh-64px))] lg:justify-center lg:py-16">
          <div className="relative z-1 max-w-2xl">
            <h1 className="headline text-[clamp(4.2rem,11vw,10rem)] leading-[0.82] [text-shadow:0_4px_40px_rgba(0,0,0,.55)]">Every crore is your call</h1>
            <p className="mt-6 max-w-md text-lg text-white/85">Take over a franchise and build a squad under the hammer, against AI rivals or up to nine friends.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/solo" className={buttonVariants({ size: "lg" })}>Play solo now<ArrowRight /></Link><Link href="/rooms" className={buttonVariants({ size: "lg", variant: "stage" })}>Host for friends</Link></div>
          </div>
          <div aria-hidden="true" className="-z-10 mt-2 flex h-[300px] items-end justify-center sm:h-[420px] lg:absolute lg:right-[-4%] lg:bottom-0 lg:mt-0 lg:h-[90%] lg:w-[70%] lg:justify-end">
            {CAST.map((player, index) => <PlayerCutout key={player.id} player={player} className={cn("cutout w-auto max-w-none animate-enter", index === 1 ? "z-1 h-full" : "h-[84%]", index === 0 && "lg:hidden", index === 1 && "max-lg:-ml-[25%]", index === 2 && "-ml-[25%] lg:-ml-[24%]")} />)}
          </div>
        </div>
      </section>

      <HomeClient />

      <section className="page mt-20">
        <h2 className="headline text-4xl sm:text-6xl">Pick your auction</h2>
        <ul className="mt-7 grid gap-4 md:grid-cols-3">
          {Object.values(MODES).map((mode) => {
            const { player, team } = MODE_POSTER[mode.id];
            return (
              <li key={mode.id} data-team={team}>
                <Link href={`/solo?mode=${mode.id}`} className="poster group relative isolate flex h-88 flex-col justify-end overflow-hidden rounded-lg p-5 sm:h-108">
                  {player && <PlayerCutout player={player} className="cutout absolute inset-x-0 bottom-[22%] -z-10 h-[75%] w-full transition-transform duration-500 ease-emphasized group-hover:scale-105" />}
                  <span aria-hidden="true" className="poster-shade absolute inset-x-0 bottom-0 -z-10 h-3/5" />
                  <h3 className="headline text-5xl">{mode.label}</h3>
                  <p className="mt-2 text-white/85">{mode.description}</p>
                  <p className="mt-3 flex items-center justify-between font-semibold">{modePool(mode.id).length} players<ArrowRight aria-hidden="true" className="size-5 transition-transform group-hover:translate-x-1" /></p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-20">
        <div className="page flex flex-wrap items-end justify-between gap-x-8 gap-y-4"><div><h2 className="headline text-4xl sm:text-6xl">The real 2027 squads</h2><p className="mt-3 max-w-xl text-soft">All {PLAYERS.filter((player) => player.team).length} contracted players with their prices, IPL numbers and auction history.</p></div><Link href="/players" className={buttonVariants({ variant: "secondary" })}>Scout players<ArrowRight /></Link></div>
        <ul className="mt-7 flex overflow-x-auto [scrollbar-width:none]">
          {IPL_TEAMS.map((team) => {
            const face = faceOf(team.id);
            return <li key={team.id} data-team={team.id} className="min-w-36 flex-1"><Link href={`/players?squad=${team.id}`} aria-label={`${team.name} squad`} className="poster group relative block h-64 overflow-hidden focus-visible:-outline-offset-4 lg:h-80">{face && <PlayerCutout player={face} className="absolute bottom-[9%] left-1/2 h-[82%] w-auto max-w-none -translate-x-1/2 transition-transform duration-300 ease-emphasized group-hover:-translate-y-2" />}<span className="poster-shade absolute inset-x-0 bottom-0 h-1/2" /><span className="absolute inset-x-0 bottom-3 text-center font-display text-4xl leading-none font-extrabold">{team.id}</span></Link></li>;
          })}
        </ul>
      </section>

      <section className="page mt-20 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div><h2 className="headline text-4xl sm:text-6xl">Got a room code?</h2><p className="mt-3 text-soft">Paste the code or the whole invite link and take your seat.</p></div>
        <JoinByCode className="w-full max-w-sm" />
      </section>
    </main>
  );
}
