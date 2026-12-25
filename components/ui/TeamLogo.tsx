import { getTeam } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

const SIZE = { sm: "h-6 min-w-9 px-1.5 text-[13px]", md: "h-9 min-w-12 px-2 text-lg", lg: "h-12 min-w-16 px-2.5 text-2xl", xl: "h-16 min-w-22 px-3 text-4xl" };

/** Franchise monogram. Official crests are trademarked, so colour and initials carry the identity. */
export function TeamLogo({ teamId, size = "md", className }: { teamId: string; size?: keyof typeof SIZE; className?: string }) {
  return (
    <span data-team={teamId} role="img" aria-label={getTeam(teamId)?.name ?? teamId} className={cn("inline-flex shrink-0 items-center justify-center rounded-sm bg-team font-display leading-none font-extrabold text-team-on", SIZE[size], className)}>{teamId}</span>
  );
}
