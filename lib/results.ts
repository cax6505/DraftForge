import type { ModeRules } from "@/lib/auction-engine";
import { getPlayer, type Player, type Role } from "@/lib/players";

export interface Sale { playerId: string; teamId: string; price: number }
export interface SquadPlayer { player: Player; price: number }
export interface TeamReport {
  teamId: string; squad: SquadPlayer[]; xi: Player[]; spent: number; overseas: number; roles: Record<Role, number>;
  /** 0-100. Mostly the strength of the best XI, less penalties for an incomplete or unbalanced squad. */
  score: number; grade: string; complete: boolean; strengths: string[]; gaps: string[];
}

const XI_OVERSEAS = 4;

/** Strongest legal XI: at least one keeper, three batters, five bowling options, four overseas at most. */
export function bestXI(squad: Player[]): Player[] {
  const pool = [...squad].sort((a, b) => b.rating - a.rating);
  const xi: Player[] = [];
  const take = (count: number, fits: (player: Player) => boolean) => {
    for (const player of pool) {
      if (count <= 0 || xi.length >= 11) return;
      if (xi.includes(player) || !fits(player)) continue;
      if (player.overseas && xi.filter((entry) => entry.overseas).length >= XI_OVERSEAS) continue;
      xi.push(player); count--;
    }
  };
  take(1, (player) => player.role === "WK");
  take(3, (player) => player.role === "BAT");
  take(3, (player) => player.role === "BOWL");
  take(2, (player) => player.role === "AR" || player.role === "BOWL");
  take(11, (player) => player.role !== "BOWL" || xi.filter((entry) => entry.role === "BOWL").length < 6);
  take(11, () => true);
  const order: Role[] = ["BAT", "WK", "AR", "BOWL"];
  return xi.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || b.rating - a.rating);
}

export function teamReport(teamId: string, sales: Sale[], rules: ModeRules): TeamReport {
  const squad = sales.filter((sale) => sale.teamId === teamId).flatMap((sale) => { const player = getPlayer(sale.playerId); return player ? [{ player, price: sale.price }] : []; }).sort((a, b) => b.price - a.price);
  const players = squad.map((entry) => entry.player);
  const roles: Record<Role, number> = { BAT: 0, WK: 0, AR: 0, BOWL: 0 };
  for (const player of players) roles[player.role]++;
  const xi = bestXI(players);
  const complete = players.length >= rules.squadMin;
  const strength = xi.reduce((sum, player) => sum + player.rating, 0) / 11;
  const gaps: string[] = [], strengths: string[] = [];
  if (!complete) gaps.push(`${rules.squadMin - players.length} short of the ${rules.squadMin}-player minimum`);
  if (roles.WK === 0) gaps.push("No wicket-keeper");
  if (roles.BOWL + roles.AR < 6) gaps.push("Thin bowling attack");
  if (roles.BAT + roles.WK < 5) gaps.push("Short on specialist batting");
  const average = (role: Role[]) => { const list = xi.filter((player) => role.includes(player.role)); return list.length ? list.reduce((sum, player) => sum + player.rating, 0) / list.length : 0; };
  if (average(["BAT", "WK"]) >= 74) strengths.push("Heavyweight top order");
  if (average(["BOWL"]) >= 72) strengths.push("Elite bowling attack");
  if (average(["AR"]) >= 72) strengths.push("Match-winning all-rounders");
  if (players.length >= rules.squadMax - 2) strengths.push("Deep bench");
  const score = Math.max(0, Math.round(strength * 1.12 - gaps.length * 4 - (complete ? 0 : 6)));
  const grade = score >= 86 ? "A+" : score >= 80 ? "A" : score >= 74 ? "B+" : score >= 67 ? "B" : score >= 58 ? "C" : score >= 45 ? "D" : "E";
  return { teamId, squad, xi, spent: Math.round(squad.reduce((sum, entry) => sum + entry.price, 0) * 100) / 100, overseas: players.filter((player) => player.overseas).length, roles, score: Math.min(99, score), grade, complete, strengths, gaps };
}

export const rankTeams = (teamIds: string[], sales: Sale[], rules: ModeRules) => teamIds.map((id) => teamReport(id, sales, rules)).sort((a, b) => b.score - a.score || b.spent - a.spent);
