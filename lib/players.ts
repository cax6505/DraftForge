import type { ModeId } from "@/lib/auction-engine";
import { getTeam } from "@/lib/design-tokens";
import data from "@/lib/data/players.json";

export type Role = "BAT" | "WK" | "AR" | "BOWL";

export interface CareerStats {
  seasons: number; from: number; to: number; matches: number; runs: number; avg: number | null; sr: number | null; hs: number;
  fifties: number; hundreds: number; wickets: number; econ: number | null; bowlAvg: number | null; catches: number;
}
export interface AuctionRecord { year: number; team: string; price: number; base?: number }

export interface Player {
  id: string;
  name: string;
  country: string;
  overseas: boolean;
  role: Role;
  bat: "RHB" | "LHB" | null;
  bowl: string | null;
  dob: string | null;
  capped: boolean;
  /** Base price in crore. */
  base: number;
  /** True when no official base price exists (retained and retired players). */
  baseEstimated: boolean;
  /** Franchise for IPL 2027, or null when released, unsold or retired. */
  team: string | null;
  prevTeam: string | null;
  status: "sold" | "retained" | "released" | "retired";
  /** Latest real price or salary in crore. */
  price: number | null;
  /** 0-100 auction rating derived from recent IPL impact and real prices. */
  rating: number;
  stats: CareerStats | null;
  history: AuctionRecord[];
  legend: boolean;
}

export const PLAYERS = data as Player[];
const BY_ID = new Map(PLAYERS.map((player) => [player.id, player]));
export const getPlayer = (id: string | null | undefined): Player | null => (id ? BY_ID.get(id) ?? null : null);

export const ROLES: Role[] = ["BAT", "WK", "AR", "BOWL"];
export const ROLE_LABEL: Record<Role, string> = { BAT: "Batter", WK: "Wicket-keeper", AR: "All-rounder", BOWL: "Bowler" };
export const ROLE_PLURAL: Record<Role, string> = { BAT: "Batters", WK: "Keepers", AR: "All-rounders", BOWL: "Bowlers" };

const COUNTRY_CODE: Record<string, string> = {
  India: "IND", Australia: "AUS", England: "ENG", "South Africa": "SA", "New Zealand": "NZ", Afghanistan: "AFG", "Sri Lanka": "SL",
  Bangladesh: "BAN", "West Indies": "WI", Zimbabwe: "ZIM", Ireland: "IRE",
};
export const countryCode = (country: string) => COUNTRY_CODE[country] ?? country.slice(0, 3).toUpperCase();
export const isMarquee = (player: Player) => player.base >= 2 && player.rating >= 74;
export const isSpinner = (player: Player) => /spin|orthodox|break/i.test(player.bowl ?? "");

export function playerAge(player: Player, on = new Date()): number | null {
  if (!player.dob) return null;
  const born = new Date(`${player.dob}T00:00:00Z`);
  const hadBirthday = on.getUTCMonth() > born.getUTCMonth() || (on.getUTCMonth() === born.getUTCMonth() && on.getUTCDate() >= born.getUTCDate());
  return on.getUTCFullYear() - born.getUTCFullYear() - (hadBirthday ? 0 : 1);
}

/** The franchise a player is best known by here: current, last, or most recent in their auction history. */
export const homeTeam = (player: Player) => player.team ?? player.prevTeam ?? player.history.find((entry) => getTeam(entry.team))?.team ?? null;

export interface Lot { playerId: string; set: string }

const SET_NAMES: Record<string, string> = { M: "Marquee", BA: "Batters", AL: "All-rounders", WK: "Wicket-keepers", FA: "Fast bowlers", SP: "Spin bowlers", BO: "Bowlers" };

/** "UBA2" → "Uncapped batters 2". */
export function setLabel(code: string): string {
  const match = code.match(/^(U?)(M|BA|AL|WK|FA|SP|BO)(\d+)$/);
  if (!match) return code;
  const name = SET_NAMES[match[2]];
  return match[1] ? `Uncapped ${name.toLowerCase()} ${match[3]}` : `${name} ${match[3]}`;
}

export function modePool(mode: ModeId): Player[] {
  const current = PLAYERS.filter((player) => !player.legend);
  if (mode === "legends") return PLAYERS.filter((player) => player.legend || (player.stats?.matches ?? 0) >= 70);
  if (mode === "mega_auction") return current;
  // Quick draft keeps the best players while guaranteeing enough of each role for ten squads.
  const quota: Record<Role, number> = { BAT: 40, WK: 24, AR: 42, BOWL: 54 };
  return ROLES.flatMap((role) => current.filter((player) => player.role === role).slice(0, quota[role]));
}

const SET_SIZE = 8;
/** Stable pseudo-random order inside a set, so lots are not simply best-to-worst. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Lot order modelled on the real auction: two marquee sets, then capped role sets, then
 * uncapped role sets, cycling through the second, third... set of each kind.
 */
export function buildLots(mode: ModeId): Lot[] {
  const pool = [...modePool(mode)].sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id));
  const marquee = pool.filter((player) => player.capped).slice(0, SET_SIZE * 2);
  const taken = new Set(marquee.map((player) => player.id));
  const groups = new Map<string, Player[]>();
  for (const player of pool) {
    if (taken.has(player.id)) continue;
    const kind = { BAT: "BA", WK: "WK", AR: "AL", BOWL: !player.bowl ? "BO" : isSpinner(player) ? "SP" : "FA" }[player.role];
    const code = player.capped ? kind : `U${kind}`;
    groups.set(code, [...(groups.get(code) ?? []), player]);
  }
  const lots: Lot[] = [];
  const push = (code: string, players: Player[]) =>
    lots.push(...[...players].sort((a, b) => hash(mode + a.id) - hash(mode + b.id)).map((player) => ({ playerId: player.id, set: code })));
  push("M1", marquee.slice(0, SET_SIZE));
  push("M2", marquee.slice(SET_SIZE));
  const order = ["BA", "AL", "WK", "FA", "SP", "BO", "UBA", "UAL", "UWK", "UFA", "USP", "UBO"];
  for (let round = 0; [...groups.values()].some((players) => players.length > round * SET_SIZE); round++) {
    for (const code of order) {
      const chunk = (groups.get(code) ?? []).slice(round * SET_SIZE, (round + 1) * SET_SIZE);
      if (chunk.length) push(`${code}${round + 1}`, chunk);
    }
  }
  return lots;
}
