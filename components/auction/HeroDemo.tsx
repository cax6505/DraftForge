"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { ActivePlayerCard } from "@/components/auction/ActivePlayerCard";
import { useAuction } from "@/components/auction/AuctionContext";
import { BidSlab } from "@/components/auction/BidControls";
import { SoloProvider } from "@/components/auction/SoloProvider";
import { Button } from "@/components/ui/button";
import { createSolo } from "@/lib/solo/engine";

function Stage() {
  const { status, setPaused } = useAuction(), paused = status === "paused";
  return (
    <figure>
      <div inert className="space-y-3"><ActivePlayerCard /><BidSlab /></div>
      <figcaption className="mt-2 flex items-center justify-between gap-3 text-[13px] text-soft">Nine AI franchises, bidding right now in your browser.<Button variant="ghost" size="sm" onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}{paused ? "Resume" : "Pause"}</Button></figcaption>
    </figure>
  );
}

/** The real solo engine running a real auction, not a recording. */
export function HeroDemo() {
  const [initial] = useState(() => createSolo({ teamId: "CSK", name: "Demo", mode: "mega_auction", opponents: 9, purse: 120, timer: 5 }));
  return <SoloProvider demo initial={initial} onRestart={() => {}}><Stage /></SoloProvider>;
}
