"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { ActivePlayerCard } from "@/components/auction/ActivePlayerCard";
import { useAuction } from "@/components/auction/AuctionContext";
import { BidSlab } from "@/components/auction/BidControls";
import { SoloProvider } from "@/components/auction/SoloProvider";
import { TeamsScoreboard } from "@/components/auction/TeamsScoreboard";
import { Button } from "@/components/ui/button";
import { hasPhoto } from "@/lib/photos";
import { createSolo } from "@/lib/solo/engine";

function Stage() {
  const { status, setPaused } = useAuction(), paused = status === "paused";
  return (
    <section aria-label="Live demo auction" className="bg-arena">
      <div className="page flex h-14 items-center justify-between gap-3 text-sm text-white/85"><p className="flex items-center gap-2.5"><span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#ff5a62]" />A real auction, running in your browser right now</p><Button variant="stage" size="sm" onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}{paused ? "Resume" : "Pause"}</Button></div>
      <div inert><TeamsScoreboard onOpen={() => {}} /><ActivePlayerCard className="h-[380px] sm:h-[480px]" /><BidSlab /></div>
    </section>
  );
}

/** The real solo engine running a real auction, not a recording. */
export function HeroDemo() {
  const [initial] = useState(() => { const state = createSolo({ teamId: "CSK", name: "Demo", mode: "mega_auction", opponents: 9, purse: 120, timer: 5 }); return { ...state, queue: state.queue.filter((lot) => hasPhoto(lot.playerId)) }; });
  return <SoloProvider demo initial={initial} onRestart={() => {}}><Stage /></SoloProvider>;
}
