import { hasPhoto } from "@/lib/photos";
import type { Player } from "@/lib/players";
import { cn } from "@/lib/utils";

const surname = (name: string) => name.split(" ").at(-1) ?? name;
const initials = (name: string) => { const parts = name.split(" "); return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts.at(-1)![0] : "")).toUpperCase(); };

/** The back of a team shirt with the player's name on it. Used when no freely licensed photo exists. */
function Shirt({ name, className }: { name: string; className?: string }) {
  const last = surname(name).toUpperCase();
  return (
    <svg viewBox="0 0 640 640" aria-hidden="true" className={className}>
      <path d="M232 150c22 26 52 38 88 38s66-12 88-38l104 38c40 15 66 42 80 84l44 142-104 44-28-68v250H136V390l-28 68L4 414l44-142c14-42 40-69 80-84Z" fill="var(--team)" />
      <path d="M232 150c22 26 52 38 88 38s66-12 88-38l22 8c-24 40-62 60-110 60s-86-20-110-60Z" fill="#fff" fillOpacity=".85" />
      <path d="M48 272 4 414l104 44 18-44-92-40ZM592 272l44 142-104 44-18-44 92-40Z" fill="#fff" fillOpacity=".28" />
      <path d="M136 390c12-60 10-110-2-160M504 390c-12-60-10-110 2-160" stroke="#000" strokeOpacity=".22" strokeWidth="6" fill="none" />
      <text x="320" y="292" textAnchor="middle" fill="var(--team-on)" fontFamily="var(--font-barlow)" fontWeight="700" fontSize={Math.min(58, 460 / Math.max(6, last.length))} letterSpacing="3">{last}</text>
      <text x="320" y="520" textAnchor="middle" fill="var(--team-on)" fontFamily="var(--font-barlow)" fontWeight="800" fontSize="238">{initials(name)}</text>
    </svg>
  );
}

/** Cut-out portrait on a transparent background. Put it on a dark or team-coloured surface. */
export function PlayerCutout({ player, className, priority }: { player: Player; className?: string; priority?: boolean }) {
  // Small transparent images that are already sized for this, so the image optimiser has nothing to add.
  // eslint-disable-next-line @next/next/no-img-element
  if (hasPhoto(player.id)) return <img src={`/players/${player.id}.webp`} alt="" width={640} height={640} loading={priority ? "eager" : "lazy"} decoding="async" className={cn("object-contain object-bottom", className)} />;
  return <Shirt name={player.name} className={className} />;
}

const SIZE = { sm: "size-9", md: "size-12", lg: "size-18" };
/** Head-and-shoulders thumbnail on the franchise colour. */
export function PlayerFace({ player, team, size = "md", className }: { player: Player; team?: string | null; size?: keyof typeof SIZE; className?: string }) {
  return (
    <span data-team={team ?? undefined} aria-hidden="true" className={cn("relative inline-flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-team", SIZE[size], className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {hasPhoto(player.id) ? <img src={`/players/${player.id}-s.webp`} alt="" width={128} height={128} loading="lazy" decoding="async" className="size-full object-cover" /> : <span className={cn("m-auto font-display leading-none font-bold text-team-on", size === "lg" ? "text-3xl" : size === "md" ? "text-xl" : "text-base")}>{initials(player.name)}</span>}
    </span>
  );
}
