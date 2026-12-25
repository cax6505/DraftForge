/**
 * Auction rules: the single source of truth for the UI, the solo engine and the
 * database. `scripts/data/generate-seed.ts` writes the same numbers into Postgres and
 * `tests/` checks that both sides agree. Money is in crore; arithmetic runs in whole
 * lakh so 0.1 + 0.2 style rounding never decides a bid.
 */

export type ModeId = "mega_auction" | "quick_draft" | "legends";

export interface ModeRules {
  id: ModeId;
  label: string;
  tagline: string;
  description: string;
  squadMin: number;
  squadMax: number;
  overseasMax: number;
}

export const MODES: Record<ModeId, ModeRules> = {
  mega_auction: {
    id: "mega_auction", label: "Mega auction", tagline: "The full pool",
    description: "Every current and recently released player goes under the hammer, set by set. Build a complete squad.",
    squadMin: 18, squadMax: 25, overseasMax: 8,
  },
  quick_draft: {
    id: "quick_draft", label: "Quick draft", tagline: "160 best players",
    description: "The 160 highest-rated current players and smaller squads. A full auction in one sitting.",
    squadMin: 11, squadMax: 15, overseasMax: 6,
  },
  legends: {
    id: "legends", label: "All-time greats", tagline: "Icons and centurions",
    description: "Retired icons alongside today's most experienced names. Settle the all-time XI argument.",
    squadMin: 11, squadMax: 15, overseasMax: 6,
  },
};

export const DEFAULT_MODE: ModeId = "mega_auction";
export const isModeId = (value: unknown): value is ModeId => typeof value === "string" && value in MODES;
export const getMode = (value: unknown): ModeRules => MODES[isModeId(value) ? value : DEFAULT_MODE];

export const PURSE_OPTIONS = [80, 100, 120, 130, 150] as const;
export const DEFAULT_PURSE = 120;
export const TIMER_OPTIONS = [5, 10, 15, 20, 30] as const;
export const DEFAULT_TIMER = 10;
/** Lowest base price in the pool. One of these is held back for every squad place still to fill. */
export const RESERVE_PER_SLOT_CR = 0.3;
/** Pause between lots, so everyone sees the hammer fall. */
export const INTERMISSION_SECONDS = 3;

/** `below` is the current bid (in crore) under which the increment applies. */
export const BID_LADDER = [
  { below: 1, increment: 0.05 },
  { below: 2, increment: 0.1 },
  { below: 5, increment: 0.25 },
  { below: 10, increment: 0.5 },
  { below: Infinity, increment: 1 },
] as const;

const lakh = (cr: number) => Math.round(cr * 100);
const crore = (l: number) => l / 100;
export const roundCr = (cr: number) => crore(lakh(cr));

export function bidIncrement(currentCr: number): number {
  return BID_LADDER.find((step) => lakh(currentCr) < lakh(step.below))!.increment;
}

/** Lowest legal bid. The opening bid is the base price itself. */
export function nextBid(currentCr: number, basePriceCr: number): number {
  if (!(currentCr > 0)) return roundCr(basePriceCr);
  return crore(lakh(currentCr) + lakh(bidIncrement(currentCr)));
}

/** The next legal bid plus jumps further up the ladder. */
export function bidOptions(currentCr: number, basePriceCr: number, count = 3): number[] {
  const out = [nextBid(currentCr, basePriceCr)];
  while (out.length < count) out.push(nextBid(out[out.length - 1], basePriceCr));
  return out;
}

export interface FranchiseLimits { purse: number; squadCount: number; overseasCount: number }

/** Purse that must be left after buying one more player, so the minimum squad stays reachable. */
export function reserveAfterPurchase(squadCount: number, rules: ModeRules): number {
  return roundCr(Math.max(0, rules.squadMin - (squadCount + 1)) * RESERVE_PER_SLOT_CR);
}

/** Most a franchise may bid on a single player right now. */
export function maxBid(team: FranchiseLimits, rules: ModeRules): number {
  return Math.max(0, crore(lakh(team.purse) - lakh(reserveAfterPurchase(team.squadCount, rules))));
}

export type BidBlock = "squad_full" | "overseas_full" | "insufficient_purse" | "reserve";

/** Why this franchise cannot bid `amount`, or null when the bid is legal. */
export function bidBlock(team: FranchiseLimits, amount: number, overseas: boolean, rules: ModeRules): BidBlock | null {
  if (team.squadCount >= rules.squadMax) return "squad_full";
  if (overseas && team.overseasCount >= rules.overseasMax) return "overseas_full";
  if (lakh(team.purse) < lakh(amount)) return "insufficient_purse";
  if (lakh(maxBid(team, rules)) < lakh(amount)) return "reserve";
  return null;
}
