import type { ReactNode } from "react";
import { PlayerCutout } from "@/components/ui/PlayerPhoto";
import type { Player } from "@/lib/players";
import { cn } from "@/lib/utils";

/** Full-width page opener: the arena in the franchise's colour, with up to three players standing in it. */
export function ArenaHeader({ title, description, team, players = [], action }: { title: string; description?: ReactNode; team?: string | null; players?: (Player | null)[]; action?: ReactNode }) {
  const cast = players.filter((player): player is Player => player !== null).slice(0, 3);
  return (
    <header data-team={team ?? undefined} className="arena relative isolate overflow-hidden">
      <div aria-hidden="true" className="arena-dots absolute inset-0 -z-10" />
      <div className="page relative flex min-h-60 flex-col justify-end py-8 sm:min-h-76 sm:py-10">
        {cast.length > 0 && (
          <div aria-hidden="true" className={cn("absolute right-0 bottom-0 -z-10 flex h-full items-end max-sm:opacity-45", cast.length > 1 ? "w-full justify-end sm:w-[56%]" : "w-3/4 justify-end sm:w-[44%] sm:justify-center")}>
            {cast.map((player, index) => <PlayerCutout key={player.id} player={player} className={cn("cutout h-[96%] w-auto max-w-none animate-enter", index > 0 && "-ml-[18%] max-sm:hidden", cast.length === 3 && index === 1 && "z-1 h-full")} />)}
          </div>
        )}
        <div className="max-w-2xl sm:max-w-[58%]">
          <h1 className="headline text-5xl [text-shadow:0_2px_24px_rgba(0,0,0,.5)] sm:text-7xl">{title}</h1>
          {description && <p className="mt-3 max-w-xl text-white/85 sm:text-lg">{description}</p>}
          {action && <div className="mt-5">{action}</div>}
        </div>
      </div>
    </header>
  );
}
