"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { AuctionContextProvider, type AuctionActions, type AuctionView, type ChatMessage } from "@/components/auction/AuctionContext";
import { toast } from "@/components/ui/toast";
import { getMode } from "@/lib/auction-engine";
import { buildLots, getPlayer } from "@/lib/players";
import { callRoom, fetchRoomTimed, RoomError, type RoomSnapshot } from "@/lib/room-api";
import { clearSeat, parseSeat, useSeatJson } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import type { RealtimeChannel } from "@supabase/supabase-js";

type Phase = "loading" | "ready" | "missing" | "unreachable";
export interface RoomFallbackProps { code: string; phase: Exclude<Phase, "ready">; retry: () => void }
interface Props { code: string; children: ReactNode; fallback: ComponentType<RoomFallbackProps> }

const UNSOLD = "UNSOLD";
const explain = (error: unknown) => toast(error instanceof RoomError ? error.message : "Something went wrong. Try again.", "error");

/** Calls that arrive while one is running are answered by exactly one more run, so the last read is never stale. */
function oneAtATime(run: () => Promise<void>): () => Promise<void> {
  let current: Promise<void> | null = null, again = false;
  return () => {
    if (current) { again = true; return current; }
    current = (async () => { do { again = false; await run(); } while (again); current = null; })();
    return current;
  };
}

/**
 * Live room state. The database owns the auction: this component only mirrors `room_state`,
 * re-reading it on realtime events, on a slow timer, and faster when realtime is unavailable.
 */
export function RoomProvider({ code, children, fallback: Fallback }: Props) {
  const seatJson = useSeatJson(code);
  const seat = useMemo(() => parseSeat(seatJson), [seatJson]);
  const [phase, setPhase] = useState<Phase>("loading");
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  /** Server clock minus this device's clock, taken from the quickest round trip so far. */
  const [clock, setClock] = useState({ offset: 0, roundTrip: Infinity });
  /** Set only while the realtime connection is up. */
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const realtime = channel !== null;
  const [failing, setFailing] = useState(false);
  const [pending, setPending] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>([]);

  const sync = useMemo(() => oneAtATime(async () => {
    try {
      const next = await fetchRoomTimed(code);
      if (!next) { setPhase("missing"); return; }
      setClock((current) => (next.clock.roundTrip <= current.roundTrip ? next.clock : current));
      setSnapshot(next.state); setPhase("ready"); setFailing(false);
    } catch { setFailing(true); setPhase((current) => (current === "ready" ? current : "unreachable")); }
  }), [code]);

  const room = snapshot?.room, roomId = room?.id, status = room?.status;

  useEffect(() => {
    const first = window.setTimeout(sync, 0);
    const wake = () => { if (document.visibilityState === "visible") void sync(); };
    window.addEventListener("online", wake); document.addEventListener("visibilitychange", wake);
    return () => { window.clearTimeout(first); window.removeEventListener("online", wake); document.removeEventListener("visibilitychange", wake); };
  }, [sync]);

  useEffect(() => {
    if (status === "completed") return;
    const timer = window.setInterval(sync, realtime ? 15000 : status === "active" ? 1200 : 3000);
    return () => window.clearInterval(timer);
  }, [sync, realtime, status]);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !roomId) return;
    const joined = supabase.channel(`room:${roomId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` }, () => void sync())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_franchises", filter: `room_id=eq.${roomId}` }, () => void sync())
      .on("broadcast", { event: "chat" }, ({ payload }) => setChat((messages) => [...messages.slice(-99), payload as ChatMessage]))
      .subscribe((state) => { setChannel(state === "SUBSCRIBED" ? joined : null); if (state === "SUBSCRIBED") void sync(); });
    return () => { void supabase.removeChannel(joined); };
  }, [roomId, sync]);

  const token = seat?.token;
  useEffect(() => {
    if (!roomId || !token || status === "completed") return;
    const beat = () => void callRoom("heartbeat", { p_room_id: roomId, p_token: token }).catch(() => {});
    beat();
    const timer = window.setInterval(beat, 20000);
    return () => window.clearInterval(timer);
  }, [roomId, token, status]);

  const mySeat = snapshot?.franchises.find((entry) => entry.team_id === seat?.team);
  const isHost = Boolean(mySeat?.is_host);
  const rank = isHost ? 0 : mySeat ? 1 + (snapshot?.franchises.indexOf(mySeat) ?? 0) : 12;
  const playerId = room?.current_player_id ?? null;
  const startsAt = room?.lot_starts_at ? Date.parse(room.lot_starts_at) - clock.offset : null;
  const endsAt = room?.timer_ends_at ? Date.parse(room.timer_ends_at) - clock.offset : null;

  // Somebody has to tell the database to look at its clock. The host goes first, then the others in turn.
  useEffect(() => {
    if (!roomId || status !== "active" || !playerId || endsAt === null) return;
    let cancelled = false, timer = 0;
    const attempt = async () => {
      const done = await callRoom("advance_auction", { p_room_id: roomId, p_player_id: playerId }).then(() => true, (error) => error instanceof RoomError && ["already_advanced", "not_live"].includes(error.reason));
      if (cancelled) return;
      void sync();
      if (!done) timer = window.setTimeout(attempt, 700);
    };
    timer = window.setTimeout(attempt, Math.max(0, endsAt - Date.now()) + 120 + rank * 350);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [roomId, status, playerId, endsAt, rank, sync]);

  const act = useCallback(async (name: string, args: Record<string, unknown>) => {
    try { await callRoom(name, { p_room_id: roomId, p_token: token, ...args }); }
    catch (error) { if (error instanceof RoomError && error.reason === "not_your_team") clearSeat(code); explain(error); }
    await sync();
  }, [roomId, token, code, sync]);

  const actions = useMemo<AuctionActions>(() => ({
    placeBid: async (amount) => { setPending(true); await act("place_bid", { p_player_id: playerId, p_amount: amount }); setPending(false); },
    setPaused: (paused) => void act("set_paused", { p_paused: paused }),
    end: () => void act("end_auction", {}),
    start: () => act("start_auction", {}),
    updateRoom: ({ timer, isPrivate }) => act("update_room", { p_timer: timer ?? null, p_private: isPrivate ?? null }),
    sendChat: (text) => {
      const message: ChatMessage = { id: crypto.randomUUID(), teamId: mySeat?.team_id ?? null, name: mySeat?.user_name ?? "Spectator", text: text.slice(0, 240) };
      setChat((messages) => [...messages.slice(-99), message]);
      void channel?.send({ type: "broadcast", event: "chat", payload: message });
    },
  }), [act, channel, playerId, mySeat?.team_id, mySeat?.user_name]);

  const view = useMemo<AuctionView | null>(() => {
    if (!snapshot) return null;
    const { room, franchises, sales, bids, now } = snapshot, mode = getMode(room.auction_mode), lots = buildLots(mode.id);
    const player = getPlayer(room.current_player_id), done = new Map(sales.map((sale) => [sale.player_id, sale]));
    const index = lots.findIndex((lot) => lot.playerId === player?.id), last = sales.at(-1);
    const upcoming = lots.filter((lot) => lot.playerId !== player?.id && (room.auction_round === 1 ? !done.has(lot.playerId) : done.get(lot.playerId)?.team_id === UNSOLD && done.get(lot.playerId)?.round === 1));
    const firstRound = room.auction_round === 1 ? lots.length : upcoming.length + sales.filter((sale) => sale.round === 2).length + 1;
    return {
      kind: "room", status: room.status === "active" ? "live" : room.status, connection: failing ? "offline" : realtime ? "live" : "polling", code: room.room_code, mode,
      timer: room.timer_duration, startingPurse: room.starting_purse_cr, isPrivate: room.is_private, me: mySeat?.team_id ?? null, isHost,
      teams: franchises.map((entry) => ({ id: entry.team_id, manager: entry.user_name, isHost: entry.is_host, isBot: false, online: Date.parse(now) - Date.parse(entry.last_seen_at) < 45000, purse: entry.purse_remaining_cr, squadCount: entry.squad_count, overseasCount: entry.overseas_count })),
      lot: player && { player, set: lots[index]?.set ?? "", number: room.auction_round === 1 ? index + 1 : firstRound - upcoming.length, total: firstRound, round: room.auction_round },
      bid: room.current_bid_cr, leader: room.current_highest_bidder_id, bids: bids.map((bid) => ({ key: bid.id, teamId: bid.team_id, amount: bid.amount })), startsAt, endsAt,
      sales: sales.filter((sale) => sale.team_id !== UNSOLD).map((sale) => ({ playerId: sale.player_id, teamId: sale.team_id, price: sale.price })),
      last: last ? { playerId: last.player_id, teamId: last.team_id === UNSOLD ? null : last.team_id, price: last.price } : null,
      upcoming, passed: false, pending, speed: 1, chat,
    };
  }, [snapshot, failing, realtime, mySeat, isHost, startsAt, endsAt, pending, chat]);

  const value = useMemo(() => view && { ...view, ...actions }, [view, actions]);
  const retry = useCallback(() => { setPhase("loading"); void sync(); }, [sync]);
  if (phase !== "ready" || !value) return <Fallback code={code} phase={phase === "ready" ? "loading" : phase} retry={retry} />;
  return <AuctionContextProvider value={value}>{children}</AuctionContextProvider>;
}
