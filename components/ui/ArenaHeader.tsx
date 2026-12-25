import type { ReactNode } from "react";
import { TeamCrest } from "@/components/ui/TeamLogo";
import { IPL_TEAMS } from "@/lib/design-tokens";

/** Full-width page opener: the arena in a franchise's colour with its logo, or all ten logos when no franchise is involved. */
export function ArenaHeader({ title, description, team, action }: { title: string; description?: ReactNode; team?: string | null; action?: ReactNode }) {
  return (
    <header data-team={team ?? undefined} className="arena relative isolate overflow-hidden">
      <div aria-hidden="true" className="arena-dots absolute inset-0 -z-10" />
      <div className="page relative flex min-h-60 flex-col justify-end py-8 sm:min-h-76 sm:py-10">
        {team
          ? <TeamCrest key={team} teamId={team} className="absolute top-6 right-0 -z-10 h-24 w-32 animate-enter sm:top-8 sm:h-[calc(100%-4rem)] sm:w-[36%]" />
          : <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[46%] grid-cols-5 place-items-center content-center gap-x-6 gap-y-8 lg:grid">{IPL_TEAMS.map((entry) => <TeamCrest key={entry.id} teamId={entry.id} onTeam={false} className="h-24 w-full" />)}</div>}
        <div className="max-w-2xl sm:max-w-[58%] lg:max-w-[50%]">
          <h1 className="headline text-5xl [text-shadow:0_2px_24px_rgba(0,0,0,.5)] sm:text-7xl">{title}</h1>
          {description && <p className="mt-3 max-w-xl text-white/85 sm:text-lg">{description}</p>}
          {action && <div className="mt-5">{action}</div>}
        </div>
      </div>
    </header>
  );
}
