import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeClient } from "@/components/auction/HomeClient";
import { JoinByCode } from "@/components/auction/RoomsHub";
import { buttonVariants } from "@/components/ui/button";
import { TeamCrest } from "@/components/ui/TeamLogo";
import { MODES } from "@/lib/auction-engine";
import { IPL_TEAMS, MODE_TINT } from "@/lib/design-tokens";
import { modePool, PLAYERS } from "@/lib/players";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-arena text-white">
        <picture>
          <source media="(max-width: 767px)" srcSet="/hero/stadium-phone.webp" />
          <img src="/hero/stadium-1920.webp" srcSet="/hero/stadium-1920.webp 1920w, /hero/stadium-3840.webp 3840w" sizes="max(100vw, 232vh)" alt="A packed cricket stadium under floodlights during an IPL night match" width={3840} height={1658} fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover object-[72%_50%]" />
        </picture>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-arena via-arena/45 to-arena/65 md:bg-linear-to-r md:from-arena/90 md:via-arena/35 md:to-transparent" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-linear-to-t from-arena to-transparent" />
        <div className="page flex min-h-[calc(100dvh-64px)] flex-col justify-between gap-10 pt-12 pb-8 lg:pt-20">
          <div className="max-w-3xl">
            <h1 className="headline text-[clamp(4.2rem,11vw,10rem)] leading-[0.82] [text-shadow:0_4px_40px_rgba(0,0,0,.6)]">Every crore is your call</h1>
            <p className="mt-6 max-w-md text-lg [text-shadow:0_1px_12px_rgba(0,0,0,.8)]">Take over a franchise and build a squad under the hammer, against AI rivals or up to nine friends.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/solo" className={buttonVariants({ size: "lg" })}>Play solo now<ArrowRight /></Link><Link href="/rooms" className={cn(buttonVariants({ size: "lg", variant: "stage" }), "bg-black/45")}>Host for friends</Link></div>
          </div>
          <ul aria-label="Franchises" className="grid grid-cols-5 place-items-center gap-x-4 gap-y-5 lg:grid-cols-10 lg:gap-x-8">{IPL_TEAMS.map((team) => <li key={team.id} className="w-full"><Link href={`/players?squad=${team.id}`} aria-label={`${team.name} squad`} className="block rounded-md transition-transform duration-300 ease-emphasized hover:-translate-y-1.5"><TeamCrest teamId={team.id} className="mx-auto h-14 w-full drop-shadow-[0_6px_16px_rgba(0,0,0,.6)] sm:h-20 xl:h-24" /></Link></li>)}</ul>
        </div>
      </section>

      <HomeClient />

      <section className="page mt-20">
        <h2 className="headline text-4xl sm:text-6xl">Pick your auction</h2>
        <ul className="mt-7 grid gap-4 md:grid-cols-3">
          {Object.values(MODES).map((mode) => {
            return (
              <li key={mode.id} data-team={MODE_TINT[mode.id]}>
                <Link href={`/solo?mode=${mode.id}`} className="poster group relative isolate flex h-80 flex-col justify-end overflow-hidden rounded-lg p-5 sm:h-100">
                  <p className="figure mb-auto text-[8.5rem] leading-[0.8] font-extrabold tracking-tight sm:text-[11rem]">{modePool(mode.id).length}</p>
                  <h3 className="headline text-5xl">{mode.label}</h3>
                  <p className="mt-2 text-white/85">{mode.description}</p>
                  <p className="mt-3 flex items-center justify-between font-semibold">Squads of {mode.squadMin} to {mode.squadMax}<ArrowRight aria-hidden="true" className="size-5 transition-transform group-hover:translate-x-1" /></p>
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
            return <li key={team.id} data-team={team.id} className="min-w-36 flex-1"><Link href={`/players?squad=${team.id}`} aria-label={`${team.name} squad`} className="poster group relative block h-64 overflow-hidden focus-visible:-outline-offset-4 lg:h-72"><TeamCrest teamId={team.id} className="absolute inset-x-[14%] top-[12%] h-[56%] w-[72%] transition-transform duration-300 ease-emphasized group-hover:-translate-y-2" /><span className="absolute inset-x-0 bottom-3 text-center font-display text-4xl leading-none font-extrabold">{team.id}</span></Link></li>;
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
