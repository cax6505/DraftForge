import { Plane } from "lucide-react";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { playerAge, ROLE_LABEL, type Player } from "@/lib/players";
import { cn } from "@/lib/utils";

const HAND = { RHB: "Right-hand bat", LHB: "Left-hand bat" };
const show = (value: number | null | undefined, digits = 0) => (value === null || value === undefined ? "–" : value.toFixed(digits));

/** Role, country, age and playing style on one wrapping line. */
export function PlayerFacts({ player, className }: { player: Player; className?: string }) {
  const age = playerAge(player);
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-sm", className)}>
      <li className="flex items-center gap-1.5 font-semibold"><RoleIcon role={player.role} />{ROLE_LABEL[player.role]}</li>
      <li className="flex items-center gap-1.5">{player.overseas && <Plane role="img" aria-label="Overseas player" className="size-3.5" />}{player.country}</li>
      {age !== null && !player.legend && <li>{age} years</li>}
      {player.bat && <li className="hidden sm:block">{HAND[player.bat]}</li>}
      {player.bowl && player.role !== "BAT" && player.role !== "WK" && <li>{player.bowl}</li>}
      {!player.capped && <li>Uncapped</li>}
    </ul>
  );
}

/** The IPL numbers that matter for this player's role. */
export function roleStats(player: Player): { label: string; value: string }[] {
  const stats = player.stats;
  if (!stats) return [];
  const matches = { label: "Matches", value: show(stats.matches) }, runs = { label: "Runs", value: stats.runs.toLocaleString("en-IN") }, strike = { label: "Strike rate", value: show(stats.sr, 1) };
  const wickets = { label: "Wickets", value: show(stats.wickets) }, economy = { label: "Economy", value: show(stats.econ, 2) };
  if (player.role === "BOWL") return [matches, wickets, economy, { label: "Bowling avg", value: show(stats.bowlAvg, 1) }];
  if (player.role === "AR") return [matches, runs, strike, wickets, economy];
  return [matches, runs, { label: "Average", value: show(stats.avg, 1) }, strike, { label: "50s / 100s", value: `${stats.fifties} / ${stats.hundreds}` }];
}
