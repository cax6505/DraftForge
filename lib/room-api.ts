/** Typed calls to the functions in supabase/schema.sql. Used by the browser and the API routes. */
import type { ModeId } from "@/lib/auction-engine";
import { formatPrice } from "@/lib/format-price";
import { getSupabase } from "@/lib/supabase";

export interface RoomRow {
  id: string; room_code: string; status: "waiting" | "active" | "paused" | "completed"; auction_mode: string; timer_duration: number; starting_purse_cr: number;
  is_private: boolean; auction_round: 1 | 2; current_player_id: string | null; current_bid_cr: number; current_highest_bidder_id: string | null;
  lot_starts_at: string | null; timer_ends_at: string | null; created_at: string;
}
export interface FranchiseRow { id: string; team_id: string; user_name: string; is_host: boolean; purse_remaining_cr: number; squad_count: number; overseas_count: number; last_seen_at: string }
export interface SaleRow { player_id: string; team_id: string; price: number; round: 1 | 2 }
export interface RoomSnapshot { now: string; room: RoomRow; franchises: FranchiseRow[]; sales: SaleRow[]; bids: { id: string; team_id: string; amount: number }[] }
export interface Seat { code: string; roomId: string; team: string; token: string }
export interface RoomSettings { mode: ModeId; timer: number; purse: number; isPrivate: boolean }
export interface OpenRoom { code: string; status: RoomRow["status"]; mode: string; timer: number; host: string; teams: string[] }

const MESSAGES: Record<string, string> = {
  unreachable: "The multiplayer server can't be reached right now. Solo auctions still work.",
  not_configured: "Multiplayer isn't set up on this server yet. Solo auctions still work.",
  room_not_found: "No room has that code. Check it and try again.",
  name_required: "Enter your name first.",
  unknown_team: "Pick a franchise first.",
  team_taken: "That franchise is taken. Pick another.",
  already_started: "This auction has already started. You can still watch.",
  auction_over: "This auction has finished.",
  not_your_team: "Your seat in this room has expired. Rejoin from the lobby.",
  not_live: "Bidding is paused.",
  lot_changed: "That lot has closed.",
  not_open_yet: "Bidding opens in a moment.",
  hammer_down: "The hammer has fallen on this lot.",
  already_leading: "You already hold the highest bid.",
  squad_full: "Your squad is full.",
  overseas_full: "You have no overseas places left.",
  insufficient_purse: "That is more than your purse.",
  reserve: "You need to keep enough purse to fill your minimum squad.",
  not_host: "Only the host can do that.",
};

export class RoomError extends Error {
  constructor(readonly reason: string, message?: string) { super(message ?? MESSAGES[reason] ?? "Something went wrong. Try again."); }
}

/** Runs a database function. Throws RoomError when it refuses or cannot be reached. */
export async function callRoom<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const supabase = getSupabase();
  if (!supabase) throw new RoomError("not_configured");
  const { data, error } = await supabase.rpc(name, args);
  // PGRST202: the project exists but supabase/schema.sql has not been run.
  if (error) throw new RoomError(error.code === "PGRST202" ? "not_configured" : "unreachable");
  if (data?.ok === false) {
    if (data.reason === "too_low") throw new RoomError("too_low", `Someone got there first. The next bid is ${formatPrice(data.minimum)}.`);
    if (data.reason === "team_taken" && data.by) throw new RoomError("team_taken", `${data.by} has that franchise. Pick another.`);
    throw new RoomError(data.reason);
  }
  return data as T;
}

export const createRoom = (name: string, team: string, settings: RoomSettings) =>
  callRoom<Seat>("create_room", { p_name: name, p_team: team, p_mode: settings.mode, p_timer: settings.timer, p_purse: settings.purse, p_private: settings.isPrivate });
export const joinRoom = (code: string, name: string, team: string) => callRoom<Seat>("join_room", { p_code: code, p_name: name, p_team: team });
export const fetchRoom = (code: string) => callRoom<RoomSnapshot | null>("room_state", { p_code: code });

/** Room state plus how far the server clock is ahead of this device's, assuming the reply took half the round trip. */
export async function fetchRoomTimed(code: string) {
  const sent = Date.now(), state = await fetchRoom(code), received = Date.now();
  return state && { state, clock: { offset: Date.parse(state.now) - (sent + received) / 2, roundTrip: received - sent } };
}

/** Public rooms from the last day with somebody still in them. */
export async function listRooms(): Promise<OpenRoom[]> {
  const supabase = getSupabase();
  if (!supabase) throw new RoomError("not_configured");
  const { data, error } = await supabase.from("rooms")
    .select("room_code, status, auction_mode, timer_duration, room_franchises(team_id, user_name, is_host, last_seen_at)")
    .in("status", ["waiting", "active", "paused"]).eq("is_private", false).gte("created_at", new Date(Date.now() - 864e5).toISOString()).order("created_at", { ascending: false }).limit(50).retry(false);
  if (error) throw new RoomError(["42703", "42P01", "PGRST200", "PGRST205"].includes(error.code) ? "not_configured" : "unreachable");
  return data.filter((room) => room.room_franchises.some((seat) => Date.now() - Date.parse(seat.last_seen_at) < 12e4)).map((room) => ({
    code: room.room_code, status: room.status, mode: room.auction_mode, timer: room.timer_duration,
    host: room.room_franchises.find((seat) => seat.is_host)?.user_name ?? "Host", teams: room.room_franchises.map((seat) => seat.team_id),
  }));
}

/** JSON request to this app's own API, with the same errors as callRoom. */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch { throw new RoomError("unreachable", "You appear to be offline. Check your connection and try again."); }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new RoomError(data?.reason ?? "unreachable", data?.error);
  return data as T;
}
