"use client";

import { useEffect, useRef } from "react";
import { Play, WifiOff } from "lucide-react";
import { useAuction, useCountdown } from "@/components/auction/AuctionContext";
import { Button } from "@/components/ui/button";
import { playSound } from "@/lib/sound";

/** Sound cues for bids, sales and the last three seconds. Draws nothing. */
export function AuctionSounds() {
  const { bids, leader, me, last, startsAt, endsAt, status } = useAuction(), { phase, seconds } = useCountdown(startsAt, endsAt);
  const top = bids.at(-1)?.key, result = last && `${last.playerId}:${last.teamId}`;
  const heard = useRef({ top, result });
  useEffect(() => {
    if (result !== heard.current.result && last) playSound(last.teamId ? "sold" : "unsold");
    else if (top && top !== heard.current.top) playSound(leader === me ? "mine" : "bid");
    heard.current = { top, result };
  }, [top, result, last, leader, me]);
  useEffect(() => { if (status === "live" && phase === "open" && seconds <= 3) playSound("tick"); }, [status, phase, seconds]);
  return null;
}

export function StatusBanner() {
  const { status, connection, isHost, setPaused } = useAuction();
  if (connection === "offline") return <div role="alert" className="flex items-center justify-center gap-2 bg-signal-tint px-4 py-2 text-sm font-semibold text-signal"><WifiOff className="size-4" />Connection lost. Trying to reconnect.</div>;
  if (status !== "paused") return null;
  return <div role="status" className="flex items-center justify-center gap-4 bg-gold-tint px-4 py-2 text-sm font-semibold text-gold-ink">Auction paused{isHost ? <Button size="sm" onClick={() => setPaused(false)}><Play />Resume</Button> : " by the host"}</div>;
}
