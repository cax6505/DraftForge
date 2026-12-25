import { getTeam } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

const SIZE = { sm: "size-8 text-sm", md: "size-11 text-lg", lg: "size-16 text-2xl", xl: "size-24 text-4xl" };
/** Rajasthan's crest is one flat pink, so on its own team colour it is drawn in white. */
const onColour = (teamId: string, onTeam?: boolean) => onTeam && teamId === "RR" && "brightness-0 invert";

interface Props { teamId: string; /** Set when the logo sits on its own franchise colour. */ onTeam?: boolean; className?: string }

/** A franchise logo in a square box, for lists and tiles. Older franchises without a logo show their initials. */
export function TeamLogo({ teamId, size = "md", onTeam, className }: Props & { size?: keyof typeof SIZE }) {
  const team = getTeam(teamId);
  if (!team) return <span className={cn("inline-flex shrink-0 items-center justify-center font-display leading-none font-bold text-faint", SIZE[size], className)}>{teamId}</span>;
  // Small local files at a fixed size: the image optimiser has nothing to add.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/logos/small/${teamId.toLowerCase()}.webp`} alt={team.name} width={96} height={96} decoding="async" fetchPriority="low" className={cn("shrink-0 object-contain", SIZE[size], onColour(teamId, onTeam), className)} />;
}

/** The same logo as a vector, sharp at any size. Decorative: the franchise is always named in text beside it. */
export function TeamCrest({ teamId, onTeam = true, className }: Props) {
  if (!getTeam(teamId)) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/logos/${teamId.toLowerCase()}.svg`} alt="" width={400} height={400} decoding="async" fetchPriority="low" className={cn("object-contain", onColour(teamId, onTeam), className)} />;
}
