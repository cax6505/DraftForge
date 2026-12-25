import { cn } from "@/lib/utils";

const SIZE = { sm: "size-9 text-base", md: "size-11 text-xl", lg: "size-16 text-3xl", xl: "size-24 text-5xl" };
const initials = (name: string) => { const parts = name.trim().split(/\s+/); return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase(); };

/** Initials on the franchise colour, or neutral for a player without one. We hold no photo rights. */
export function PlayerAvatar({ name, team, size = "md", className }: { name: string; team?: string | null; size?: keyof typeof SIZE; className?: string }) {
  return <span data-team={team ?? undefined} aria-hidden="true" className={cn("inline-flex shrink-0 items-center justify-center rounded-md font-display leading-none font-bold", team ? "bg-team text-team-on" : "bg-sunken text-soft", SIZE[size], className)}>{initials(name)}</span>;
}
