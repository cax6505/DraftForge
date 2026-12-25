/**
 * Solo auction engine. Pure functions over a serialisable state: no timers, no React and
 * no I/O, so whole auctions can be simulated in tests and saved to localStorage.
 */
import { bidBlock, getMode, maxBid, nextBid, roundCr, type ModeId, type ModeRules } from "@/lib/auction-engine";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { buildLots, getPlayer, modePool, type Lot, type Player, type Role } from "@/lib/players";

export interface SoloSale { playerId: string; teamId: string; price: number }
export interface SoloBid { teamId: string; amount: number }
export interface SoloTeam { id: string; manager: string; isUser: boolean; purse: number; players: SoloSale[]; overseas: number; style: BotStyle }
type BotStyle = "stars" | "balanced" | "bargain" | "youth";

export interface SoloState {
  version: 2;
  seed: number;
  mode: ModeId;
  timer: number;
  startingPurse: number;
  teams: SoloTeam[];
  /** Lots still to come, current one first. */
  queue: Lot[];
  totalLots: number;
  unsold: Lot[];
  round: 1 | 2;
  bid: number;
  leader: string | null;
  bids: SoloBid[];
  /** The most each AI franchise will pay for the current player. */
  limits: Record<string, number>;
  marketScale: number;
  sales: SoloSale[];
  lotNumber: number;
  finished: boolean;
  /** What happened to the previous lot; drives the SOLD / UNSOLD moment. */
  last: { playerId: string; teamId: string | null; price: number } | null;
}

export interface SoloSetup { teamId: string; name: string; mode: ModeId; opponents: number; purse: number; timer: number; seed?: number }

const STYLES: BotStyle[] = ["balanced", "stars", "bargain", "balanced", "youth", "stars", "balanced", "bargain", "youth"];
const TARGET: Record<Role, number> = { BAT: 0.25, WK: 0.12, AR: 0.25, BOWL: 0.38 };

function random(state: SoloState): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(state.seed ^ (state.seed >>> 15), 1 | state.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Sets come up in order, but the players inside each one are drawn at random, so nobody knows who is next. */
export function drawOrder(lots: Lot[], chance: () => number): Lot[] {
  const sets = [...new Set(lots.map((lot) => lot.set))];
  return lots.map((lot) => ({ lot, set: sets.indexOf(lot.set), order: chance() })).sort((a, b) => a.set - b.set || a.order - b.order).map(({ lot }) => lot);
}

const worth = (rating: number) => 0.3 + 20 * Math.max(0, (rating - 34) / 60) ** 2.7;

/** Expected price for a player in this auction, given how much money is in the room. */
export function marketValue(player: Player, state: Pick<SoloState, "marketScale">): number {
  return Math.max(player.base, roundCr(worth(player.rating) * state.marketScale));
}

export const limitsOf = (team: SoloTeam) => ({ purse: team.purse, squadCount: team.players.length, overseasCount: team.overseas });
export const currentPlayer = (state: SoloState) => getPlayer(state.queue[0]?.playerId);
const clone = (state: SoloState): SoloState => ({ ...state, teams: state.teams.map((team) => ({ ...team, players: [...team.players] })), queue: [...state.queue], unsold: [...state.unsold], bids: [...state.bids], sales: [...state.sales], limits: { ...state.limits } });

export function createSolo(setup: SoloSetup): SoloState {
  const rules = getMode(setup.mode);
  const state: SoloState = {
    version: 2, seed: setup.seed ?? Math.floor(Math.random() * 2 ** 31), mode: rules.id, timer: setup.timer, startingPurse: setup.purse, teams: [],
    queue: buildLots(rules.id), totalLots: 0, unsold: [], round: 1, bid: 0, leader: null, bids: [], limits: {}, marketScale: 1, sales: [], lotNumber: 1, finished: false, last: null,
  };
  state.queue = drawOrder(state.queue, () => random(state));
  state.totalLots = state.queue.length;
  const rivals = IPL_TEAMS.filter((team) => team.id !== setup.teamId).map((team) => ({ team, order: random(state) })).sort((a, b) => a.order - b.order).slice(0, setup.opponents);
  const styleOffset = Math.floor(random(state) * STYLES.length);
  const make = (id: string, manager: string, isUser: boolean, style: BotStyle): SoloTeam => ({ id, manager, isUser, purse: setup.purse, players: [], overseas: 0, style });
  state.teams = [make(setup.teamId, setup.name, true, "balanced"), ...rivals.map(({ team }, index) => make(team.id, `${team.short} AI`, false, STYLES[(index + styleOffset) % STYLES.length]))];
  // Scale prices so the players who will actually be bought cost roughly what the room can spend.
  const wanted = Math.round(((rules.squadMin + rules.squadMax) / 2) * state.teams.length);
  const buyable = modePool(rules.id).map((player) => worth(player.rating)).sort((a, b) => b - a).slice(0, wanted);
  state.marketScale = Math.min(2.2, Math.max(0.35, (setup.purse * state.teams.length * 0.92) / buyable.reduce((sum, value) => sum + value, 0)));
  openLot(state, rules);
  return state;
}

/** Each AI franchise privately decides its ceiling for the player now on the block. */
function openLot(state: SoloState, rules: ModeRules) {
  state.bid = 0; state.leader = null; state.bids = []; state.limits = {};
  const player = currentPlayer(state);
  if (!player) return;
  const value = marketValue(player, state);
  // Squad size each AI franchise plans for: the usual middle, or a fair share when the pool is tight.
  const goal = Math.max(rules.squadMin, Math.min(Math.round((rules.squadMin + rules.squadMax) / 2), Math.floor(modePool(state.mode).length / state.teams.length) - 1));
  const supply = state.queue.length + (state.round === 1 ? state.unsold.length : 0);
  // Places AI franchises still have to fill to reach a legal squad.
  const missing = state.teams.reduce((sum, team) => sum + (team.isUser ? 0 : Math.max(0, rules.squadMin - team.players.length)), 0), scarce = supply <= missing * 2.5;
  for (const team of state.teams) {
    if (team.isUser) continue;
    const roster = team.players.length;
    const sameRole = team.players.filter((sale) => getPlayer(sale.playerId)?.role === player.role).length;
    const want = Math.max(1, Math.round(TARGET[player.role] * goal));
    const need = sameRole >= want + 2 ? 0.25 : sameRole >= want ? 0.6 : sameRole === 0 ? 1.18 : 1;
    // Money per open place against the room's starting average: rich teams push, poor teams wait.
    const pressure = Math.min(1.7, Math.max(0.45, (team.purse / Math.max(1, goal - roster)) / (state.startingPurse / goal)));
    const style = team.style === "stars" ? (player.rating >= 76 ? 1.2 : 0.85) : team.style === "bargain" ? (player.rating >= 76 ? 0.85 : 1.12)
      : team.style === "youth" ? ((player.dob ?? "") >= "2001" ? 1.25 : 0.92) : 1;
    const overseas = player.overseas && team.overseas >= rules.overseasMax - 2 ? 0.7 : 1;
    let limit = value * need * pressure ** 0.8 * style * overseas * (0.72 + random(state) * 0.56);
    // Below the minimum squad with few lots left, a base-price player is always worth having.
    const urgent = roster < rules.squadMin && supply <= (rules.squadMin - roster) * state.teams.length * 1.6;
    if (urgent || (roster < rules.squadMin && (scarce || state.round === 2))) limit = Math.max(limit, player.base * 1.2);
    // The last few players go to whoever still needs them.
    else if (scarce && missing > 0) limit = 0;
    else if (roster >= goal && (player.rating < 60 || supply < state.teams.length * 6)) limit *= 0.3;
    // Keep enough for real base prices on the places still to fill, not just the legal reserve.
    const budget = team.purse - 1.5 * Math.max(0, rules.squadMin - roster - 1);
    state.limits[team.id] = roundCr(Math.min(limit, Math.max(budget, player.base), maxBid(limitsOf(team), rules)));
  }
}

/** AI franchises still willing to make the next bid. */
export function willingBots(state: SoloState): string[] {
  const player = currentPlayer(state);
  if (!player || state.finished) return [];
  const rules = getMode(state.mode), amount = nextBid(state.bid, player.base);
  return state.teams.filter((team) => !team.isUser && team.id !== state.leader && (state.limits[team.id] ?? 0) >= amount && !bidBlock(limitsOf(team), amount, player.overseas, rules)).map((team) => team.id);
}

export function placeBid(input: SoloState, teamId: string, amount?: number): SoloState {
  const player = currentPlayer(input), team = input.teams.find((entry) => entry.id === teamId);
  if (!player || !team || input.finished || input.leader === teamId) return input;
  const minimum = nextBid(input.bid, player.base), value = roundCr(amount ?? minimum);
  if (value < minimum || bidBlock(limitsOf(team), value, player.overseas, getMode(input.mode))) return input;
  return { ...input, bid: value, leader: teamId, bids: [...input.bids, { teamId, amount: value }] };
}

/** One AI bid, or the same state when nobody wants to go higher. */
export function botBid(input: SoloState): SoloState {
  const willing = willingBots(input);
  if (!willing.length) return input;
  const state = { ...input };
  const pick = willing[Math.floor(random(state) * willing.length)];
  return placeBid(state, pick);
}

/** Brings down the hammer and opens the next lot. */
export function hammer(input: SoloState): SoloState {
  if (input.finished) return input;
  const state = clone(input), rules = getMode(state.mode), lot = state.queue.shift();
  if (!lot) return { ...state, finished: true };
  const player = getPlayer(lot.playerId);
  const winner = state.teams.find((team) => team.id === state.leader);
  if (winner && player) {
    const sale = { playerId: lot.playerId, teamId: winner.id, price: state.bid };
    winner.purse = roundCr(winner.purse - state.bid); winner.players.push(sale); winner.overseas += player.overseas ? 1 : 0;
    state.sales.push(sale);
  } else if (state.round === 1) state.unsold.push(lot);
  state.last = { playerId: lot.playerId, teamId: winner?.id ?? null, price: winner ? state.bid : 0 };
  state.lotNumber += 1;
  // Unsold players return once, for the accelerated round.
  if (!state.queue.length && state.round === 1 && state.unsold.length) { state.queue = drawOrder(state.unsold, () => random(state)); state.unsold = []; state.round = 2; state.totalLots += state.queue.length; }
  if (!state.queue.length || state.teams.every((team) => team.players.length >= rules.squadMax)) return { ...state, queue: [], bid: 0, leader: null, bids: [], finished: true };
  openLot(state, rules);
  return state;
}

/** Lets the AI franchises finish the current lot among themselves. */
export function resolveLot(input: SoloState): SoloState {
  let state = input;
  for (;;) { const next = botBid(state); if (next === state) return hammer(state); state = next; }
}

export function simulateToEnd(input: SoloState): SoloState {
  let state = input;
  while (!state.finished) state = resolveLot(state);
  return state;
}

export const endSolo = (state: SoloState): SoloState => ({ ...clone(state), queue: [], bid: 0, leader: null, bids: [], finished: true });
