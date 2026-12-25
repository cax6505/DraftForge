"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ModeRules } from "@/lib/auction-engine";
import type { Lot, Player } from "@/lib/players";
import type { Sale } from "@/lib/results";

export interface AuctionTeam { id: string; manager: string; isHost: boolean; isBot: boolean; online: boolean; purse: number; squadCount: number; overseasCount: number }
export interface ChatMessage { id: string; teamId: string | null; name: string; text: string }

/** Everything the auction screens draw. RoomProvider and SoloProvider both produce this shape. */
export interface AuctionView {
  kind: "room" | "solo";
  status: "waiting" | "live" | "paused" | "completed";
  /** "live" has realtime, "polling" refreshes on a timer, "offline" cannot reach the server. */
  connection: "live" | "polling" | "offline" | "local";
  code: string | null;
  mode: ModeRules;
  timer: number;
  startingPurse: number;
  isPrivate: boolean;
  /** The franchise this browser controls; null for a spectator. */
  me: string | null;
  isHost: boolean;
  teams: AuctionTeam[];
  lot: { player: Player; set: string; number: number; total: number; round: 1 | 2 } | null;
  bid: number;
  leader: string | null;
  bids: { key: string; teamId: string; amount: number }[];
  /** Milliseconds on this device's clock. Bidding opens at startsAt and the hammer falls at endsAt. */
  startsAt: number | null;
  endsAt: number | null;
  sales: Sale[];
  /** Result of the previous lot; `teamId` is null when unsold. */
  last: { playerId: string; teamId: string | null; price: number } | null;
  upcoming: Lot[];
  passed: boolean;
  pending: boolean;
  speed: 1 | 2;
  chat: ChatMessage[];
}

export interface AuctionActions {
  placeBid: (amount: number) => void;
  setPaused: (paused: boolean) => void;
  end: () => void;
  start?: () => Promise<void>;
  updateRoom?: (settings: { timer?: number; isPrivate?: boolean }) => Promise<void>;
  sendChat?: (text: string) => void;
  pass?: () => void;
  skip?: (to: "lot" | "set" | "shortlist" | "end") => void;
  setSpeed?: (speed: 1 | 2) => void;
  restart?: () => void;
}

const AuctionContext = createContext<(AuctionView & AuctionActions) | null>(null);
export const AuctionContextProvider = AuctionContext.Provider;

export function useAuction() {
  const value = useContext(AuctionContext);
  if (!value) throw new Error("useAuction must be used inside RoomProvider or SoloProvider");
  return value;
}

/**
 * Ticks only the component that calls it, so the rest of the room does not re-render.
 * The deadline is the authority; the interval just decides when to look at it again.
 */
export function useCountdown(startsAt: number | null, endsAt: number | null): { phase: "idle" | "intermission" | "open" | "closed"; seconds: number } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endsAt === null) return;
    const update = () => setNow(Date.now());
    const first = window.setTimeout(update, 0), timer = window.setInterval(update, 100);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [startsAt, endsAt]);
  if (startsAt === null || endsAt === null) return { phase: "idle", seconds: 0 };
  if (now < startsAt) return { phase: "intermission", seconds: Math.ceil((startsAt - now) / 1000) };
  if (now >= endsAt) return { phase: "closed", seconds: 0 };
  return { phase: "open", seconds: Math.ceil((endsAt - now) / 1000) };
}
